#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
submit-sitemap.py — 站长平台提交（GSC + 百度），挂在 daily.yml 构建后自动执行

功能：
  1. Google Search Console API：提交 sitemap-index.xml + 推送每日新增 daily 页（Indexing API）
  2. 百度站长平台：普通收录推送每日新增 URL（百度 sitemap 需在平台手动提交一次）

环境变量（缺失时对应平台自动跳过，不报错）：
  SITE_URL                  站点首页，如 https://qbadi.pages.dev（必填）
  GSC_SERVICE_ACCOUNT_JSON  Google 服务账号 JSON 文件路径（有则启用 GSC）
  BAIDU_TOKEN               百度站长平台推送 token（有则启用百度推送）
  BAIDU_SITE                百度平台登记的站点域名（默认取 SITE_URL 去协议）

退出码：0 = 全部执行（或跳过）；1 = 存在平台调用失败
"""
import os, sys, json, glob, urllib.request, urllib.parse, datetime

SITE_URL = os.environ.get("SITE_URL", "").rstrip("/")
if not SITE_URL:
    print("✗ 未设置 SITE_URL，跳过全部提交")
    sys.exit(0)

def http_post(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method="POST")
    return urllib.request.urlopen(req, timeout=15)

# ---------- 收集 URL ----------
root = os.path.join(os.path.dirname(__file__), "..")
dist = os.path.join(root, "dist")

def daily_urls(days=3):
    """最近 N 天的 daily 页 URL"""
    base = datetime.date.today()
    return [f"{SITE_URL}/daily/{(base - datetime.timedelta(days=i)).isoformat()}/"
            for i in range(days)]

sitemap_url = f"{SITE_URL}/sitemap-index.xml"

# ---------- Google Search Console ----------
gsc_fail = False
sa_path = os.environ.get("GSC_SERVICE_ACCOUNT_JSON", "")
if sa_path and os.path.exists(sa_path):
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request
        import urllib.parse as up
        creds = service_account.Credentials.from_service_account_file(
            sa_path, scopes=["https://www.googleapis.com/auth/webmasters",
                             "https://www.googleapis.com/auth/indexing"])
        creds.refresh(Request())
        token = creds.token
        site_escaped = up.quote(SITE_URL, safe="")
        # 1) 提交 sitemap（幂等，重复提交无害）
        try:
            http_post(f"https://www.googleapis.com/webmasters/v3/sites/{site_escaped}/sitemaps/{up.quote(sitemap_url, safe='')}",
                      b"", {"Authorization": f"Bearer {token}"})
            print(f"✓ GSC sitemap 已提交: {sitemap_url}")
        except Exception as e:
            gsc_fail = True
            print(f"✗ GSC sitemap 提交失败: {e}")
        # 2) Indexing API 推送 daily 页
        body = json.dumps({
            "url": u,
            "type": "URL_UPDATED",
        }).encode()
        for u in daily_urls(2):
            try:
                http_post("https://indexing.googleapis.com/v3/urlNotifications:publish",
                          body, {"Authorization": f"Bearer {token}",
                                 "Content-Type": "application/json"})
            except Exception as e:
                gsc_fail = True
                print(f"✗ GSC Indexing 推送 {u} 失败: {e}")
        print(f"✓ GSC daily 页推送完成（最近 2 天）")
    except Exception as e:
        gsc_fail = True
        print(f"✗ GSC 认证失败: {e}")
else:
    print("- GSC 跳过（未设置 GSC_SERVICE_ACCOUNT_JSON）")

# ---------- 百度站长平台 ----------
baidu_fail = False
bt = os.environ.get("BAIDU_TOKEN", "")
if bt:
    bsite = os.environ.get("BAIDU_SITE", SITE_URL.split("//")[-1])
    # 每日 10 条轮换池：daily 页优先 → 其余页按层级排序，按天轮转 10 条，74 天覆盖全站一遍
    def all_dist_urls():
        import glob as _g
        urls = []
        for f in sorted(_g.glob(os.path.join(dist, "**", "index.html"), recursive=True)):
            rel = os.path.relpath(os.path.dirname(f), dist)
            urls.append(f"{SITE_URL}/{'' if rel == '.' else rel.replace(os.sep, '/')}/")
        daily = [u for u in urls if "/daily/" in u]
        # daily 按日期倒序（今天的最新页最优先）
        daily.sort(reverse=True)
        rest = [u for u in urls if "/daily/" not in u]
        # 静态页层级：分类聚合 → 专题 → 详情 → 其他
        def rank(u):
            if "/cat/" in u: return 0
            if "/topic/" in u: return 1
            if "/name/" in u: return 2
            return 3
        rest.sort(key=lambda u: (rank(u), u))
        kw = [u for u in rest if "/kw/" in u]
        return kw + daily + [u for u in rest if "/kw/" not in u]
    pool = all_dist_urls()
    # 收录优先：未推送过的新 URL 先推（状态记在 reports/baidu-pushed.json，随 repo 提交）
    state_path = os.path.join(root, "reports", "baidu-pushed.json")
    pushed = []
    if os.path.exists(state_path):
        try:
            pushed = json.load(open(state_path))
        except Exception:
            pushed = []
    fresh = [u for u in pool if u not in pushed]
    today = datetime.date.today()
    day_no = (today - datetime.date(2026, 12, 30)).days  # 上线日为轮换起点
    n_per_day, cycle = 10, max(1, (len(pool) + 9) // 10)
    if fresh:
        batch = fresh[:n_per_day]
        mode = f"新页优先（未推 {len(fresh)} 条，本轮推前 {len(batch)} 条）"
    else:
        start = (day_no % cycle) * n_per_day
        batch = pool[start:start + n_per_day]
        mode = f"轮换（第 {day_no % cycle + 1}/{cycle} 天，{start + 1}-{min(start + n_per_day, len(pool))} 池位）"
    urls = "\n".join(batch)
    try:
        resp = http_post(
            f"http://data.zz.baidu.com/urls?site={urllib.parse.quote(bsite)}&token={urllib.parse.quote(bt)}",
            urls.encode(), {"Content-Type": "text/plain"})
        r = json.loads(resp.read())
        ok = int(r.get("success", 0))
        print(f"✓ 百度推送: 成功 {ok} 条 / 剩余额度 {r.get('remain', '?')} / {mode}")
        if ok >= 1:
            pushed += batch[:ok]
            os.makedirs(os.path.dirname(state_path), exist_ok=True)
            json.dump(pushed, open(state_path, "w"))
            print(f"✓ 已记录推送进度（累计 {len(pushed)}/{len(pool)}）")
        if ok < 1:
            baidu_fail = True
    except Exception as e:
        baidu_fail = True
        print(f"✗ 百度推送失败: {e}")
else:
    print("- 百度推送跳过（未设置 BAIDU_TOKEN）；sitemap 请在百度站长平台手动提交一次: " + sitemap_url)

sys.exit(1 if (gsc_fail or baidu_fail) else 0)
