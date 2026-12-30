#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
check-indexed.py — 收录状态监控（每周一跑）
  1. 从 dist/sitemap-0.xml 抽样 10%（最少 20 条）
  2. 逐条查收录：
     - 优先 GSC URL Inspection API（需 GSC_SERVICE_ACCOUNT_JSON，准确）
     - 否则 DuckDuckGo HTML 端点查 `site:qbadi.com/path`（免登录，近似值）
  3. 本地扫描 dist 全部 HTML 统计每个页面的内链数（孤页：内链 < 3）
  4. 输出 reports/not-indexed.md：按类型分组 + 孤页 + 补收录建议

环境变量：
  SITE_URL                  站点（默认 https://qbadi.com）
  SAMPLE_LIMIT              抽样上限（默认 全部×10%，最少 20，最大 120 控制时长）
  GSC_SERVICE_ACCOUNT_JSON  服务账号 JSON 路径（可选，启用 GSC 精确检查）
退出码：0 正常；1 = 抽样页全部无法检查（网络/引擎失效）
"""
import os, sys, json, re, time, glob, random, urllib.request, urllib.parse
from html.parser import HTMLParser
from collections import defaultdict
from datetime import date

SITE = os.environ.get("SITE_URL", "https://qbadi.com").rstrip("/")
ROOT = os.path.join(os.path.dirname(__file__), "..")
DIST = os.path.join(ROOT, "dist")
REPORT_DIR = os.path.join(ROOT, "reports")

# ---------- 1. sitemap 抽样 ----------
sm = open(os.path.join(DIST, "sitemap-0.xml"), encoding="utf-8").read()
urls = re.findall(r"<loc>(.*?)</loc>", sm)
sample_n = int(os.environ.get("SAMPLE_LIMIT", max(20, min(120, int(len(urls) * 0.1)))))
random.seed(date.today().isoformat())          # 同一天重跑结果一致
sample = random.sample(urls, min(sample_n, len(urls)))
print(f"sitemap 共 {len(urls)} 条，抽样 {len(sample)} 条检查收录")

def page_type(url):
    p = urllib.parse.urlparse(url).path.rstrip("/")
    if p.startswith("/daily"): return "daily 每日页"
    if p.startswith("/cat"):   return "分类页"
    if p.startswith("/topic"): return "专题页"
    if p.startswith("/name"):  return "名字详情页"
    if p in ("", "/cats", "/topics"): return "索引页"
    return "其他"

# ---------- 2. 本地内链统计（孤页检测） ----------
link_count = defaultdict(int)
for f in glob.glob(os.path.join(DIST, "**", "*.html"), recursive=True):
    txt = open(f, encoding="utf-8").read()
    this = "/" + os.path.relpath(f, DIST).replace("index.html", "").replace(os.sep, "/")
    for href in re.findall(r'href="(/[^"#?]*?)/?"', txt):
        t = urllib.parse.unquote(href.rstrip("/"))
        link_count[(t if t else "/") + ("/" if t else "")] += 1
def inlinks(url):
    p = urllib.parse.unquote(urllib.parse.urlparse(url).path)   # sitemap 中文路径是编码形式，需解码后再查
    return link_count.get(p if p.endswith("/") else p + "/", 0)

# ---------- 3. 收录检查 ----------
def check_gsc(urls_to_check):
    """GSC URL Inspection API（返回 dict: url -> 'INDEXED'|'NOT_INDEXED'|None）"""
    sa = os.environ.get("GSC_SERVICE_ACCOUNT_JSON", "")
    if not (sa and os.path.exists(sa)):
        return {}
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request
        creds = service_account.Credentials.from_service_account_file(
            sa, scopes=["https://www.googleapis.com/auth/webmasters"])
        creds.refresh(Request())
        token = creds.token
        out = {}
        for u in urls_to_check:
            body = json.dumps({"inspectionUrl": u, "siteUrl": SITE}).encode()
            req = urllib.request.Request(
                "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                data=body, headers={"Authorization": f"Bearer {token}",
                                    "Content-Type": "application/json"})
            try:
                r = json.loads(urllib.request.urlopen(req, timeout=15).read())
                idx = r.get("inspectionResult", {}).get("indexStatusResult", {}).get("verdict")
                out[u] = "INDEXED" if idx == "PASS" else "NOT_INDEXED"
            except Exception:
                out[u] = None
            time.sleep(0.5)   # API 配额 2000/天，留余量
        print("使用 GSC URL Inspection API")
        return out
    except Exception as e:
        print(f"GSC 检查不可用（{e}），回退 DuckDuckGo")
        return {}

def check_ddg(url):
    """DuckDuckGo HTML 端点：site:域名/路径 有结果视为已收录（近似）"""
    q = urllib.parse.quote(f"site:{urllib.parse.urlparse(url).netloc}{urllib.parse.urlparse(url).path}")
    req = urllib.request.Request(
        f"https://html.duckduckgo.com/html/?q={q}",
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/126"})
    try:
        html = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "ignore")
        return "INDEXED" if ("result__a" in html and "no results" not in html.lower()) else "NOT_INDEXED"
    except Exception:
        return None

gsc = check_gsc(sample)
results = {}
checked = 0
for u in sample:
    v = gsc.get(u)
    if v is None:
        v = check_ddg(u)
        time.sleep(1.2)   # DDG 频控，放慢
    if v:
        checked += 1
    results[u] = v
print(f"检查完成：有效 {checked}/{len(sample)}")
if checked == 0:
    print("✗ 全部无法检查——网络或搜索引擎端点失效")
    sys.exit(1)

# ---------- 4. 报告 ----------
by_type = defaultdict(lambda: {"indexed": [], "not": [], "unknown": []})
for u, v in results.items():
    t = page_type(u)
    by_type[t]["indexed" if v == "INDEXED" else ("not" if v == "NOT_INDEXED" else "unknown")].append(u)

orphans = []
for u in urls:
    n = inlinks(u)
    if n < 3:
        orphans.append((u, n))
orphans.sort(key=lambda x: x[1])

os.makedirs(REPORT_DIR, exist_ok=True)
today = date.today().isoformat()
lines = [f"# 收录监控报告 {today}", "",
         f"- sitemap 总 URL：{len(urls)}｜抽样：{len(sample)}｜有效检查：{checked}",
         f"- 抽样中已收录：{sum(1 for v in results.values() if v=='INDEXED')}｜未收录：{sum(1 for v in results.values() if v=='NOT_INDEXED')}｜未确认：{sum(1 for v in results.values() if v is None)}",
         "", "> DDG 结果为近似值；配置 GSC_SERVICE_ACCOUNT_JSON 可获得精确判定。", ""]
for t, d in by_type.items():
    lines.append(f"## {t}（未收录 {len(d['not'])} / 抽样 {len(d['indexed'])+len(d['not'])+len(d['unknown'])}）")
    for u in d["not"]:
        lines.append(f"- ❌ {u}（内链 {inlinks(u)}）")
    lines.append("")
lines.append("## 孤页（内链 < 3，收录困难重点对象）")
if orphans:
    for u, n in orphans[:40]:
        lines.append(f"- {u}（内链 {n}）")
else:
    lines.append("无 ✅")
lines += ["", "## 补收录建议",
          "1. 未收录的详情页：从对应分类页/专题页补充内链锚文本（用相关搜索词做锚文本，不要只用词本身）",
          "2. 孤页：加入相关页面的'推荐'区块，或进 daily 精选池轮换曝光",
          "3. daily 页超 90 天部分若被裁剪，确保 public/history/dates.json 已登记（构建会保留生成）",
          "4. 未收录页主动推送：百度站长 API / GSC Indexing API（submit-sitemap.py 已支持）",
          "5. 连续两周未收录比例 >30%：优先给详情页增加差异化正文长度，检查是否有重复内容嫌疑"]
report = "\n".join(lines)
out = os.path.join(REPORT_DIR, "not-indexed.md")
open(out, "w", encoding="utf-8").write(report)
json.dump({u: v for u, v in results.items()}, open(os.path.join(REPORT_DIR, f"raw-{today}.json"), "w"), ensure_ascii=False, indent=1)
print(f"✓ 报告已写入 {out}")
print(report[:1200])
