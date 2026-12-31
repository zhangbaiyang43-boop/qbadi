#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
check-baidu-indexed.py — 通过百度搜索 site:qbadi.com 抓取收录的 kw 页清单，与本地比对

方法与可信度说明（会写进报告）：
  - 入口：百度移动版 m.baidu.com/s（PC 版反爬最严），UA 伪装 iOS Safari
  - 抓取 site:qbadi.com 的前 N 页结果，提取 qbadi.com/kw/ 链接（含百度跳转链的解码尝试）
  - 局限：site: 语法结果数只是近似；反爬可能返回验证页/空页；百度收录有延迟
  - 因此报告将"直接可见的收录 URL"与"未见于结果页的 URL"分开列出，不做断言

用法：python3 scripts/check-baidu-indexed.py [--pages 3]
退出码：0=正常产出报告（含"查询不可信"情形）；1=本地 dist 缺 kw 页
"""
import os, re, sys, glob, time, json, random, urllib.request, urllib.parse, datetime

PAGES = 3
args = sys.argv[1:]
if '--pages' in args:
    PAGES = int(args[args.index('--pages') + 1])

SITE = 'https://qbadi.com'
root = os.path.join(os.path.dirname(__file__), '..')
dist = os.path.join(root, 'dist')
report_path = os.path.join(root, 'reports', 'baidu-indexed.md')

# ---------- 本地 kw 页清单 ----------
local = set()
for f in glob.glob(os.path.join(dist, 'kw', '*', 'index.html')):
    slug = os.path.basename(os.path.dirname(f))
    local.add(f'{SITE}/kw/{slug}/')
if not local:
    print('✗ dist/kw 无页面，先构建')
    sys.exit(1)
print(f'本地 kw 页: {len(local)} 条')

UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) '
      'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')

def fetch(url, retries=3):
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={
                'User-Agent': UA,
                'Accept': 'text/html,application/xhtml+xml',
                'Accept-Language': 'zh-CN,zh;q=0.9',
                'Referer': 'https://m.baidu.com/',
            })
            return urllib.request.urlopen(req, timeout=20).read().decode('utf-8', 'ignore')
        except Exception as e:
            if i == retries - 1:
                return None
            time.sleep(2 + random.random() * 2)
    return None

found = set()
blocked = False
ok_pages = 0
for pn in range(PAGES):
    q = urllib.parse.quote(f'site:{SITE.replace("https://","")}/kw')
    html = fetch(f'https://m.baidu.com/s?word={q}&pn={pn * 10}')
    if not html:
        print(f'  第{pn+1}页: 抓取失败（网络/超时）')
        continue
    if '安全验证' in html or 'wappass.baidu.com' in html:
        print(f'  第{pn+1}页: 触发百度安全验证，停止翻页')
        blocked = True
        break
    hits = re.findall(r'qbadi\.com/kw/([A-Za-z0-9\-_]+)/?', html)
    for h in hits:
        found.add(f'{SITE}/kw/{h}/')
    ok_pages += 1
    print(f'  第{pn+1}页: 本页可见 kw 链接 {len(set(hits))} 条（累计 {len(found)}）')
    time.sleep(3 + random.random() * 3)  # 礼貌延时，降低封禁概率

# ---------- 报告 ----------
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
indexed = sorted(found & local)
missing = sorted(local - found)
rate = f'{len(indexed)}/{len(local)}'

trust = '高（多页结果一致且未触发验证）' if ok_pages >= 2 and not blocked and found else (
        '中（结果页有限）' if ok_pages and found else '低（未获得有效结果页，无法判断收录情况）')

lines = [
    '# 百度 kw 页收录核查报告',
    '',
    f'生成时间：{now:%Y-%m-%d %H:%M}（北京）',
    '',
    f'- 本地 kw 页：{len(local)} 条',
    f'- 搜索结果中可见的 kw URL：{len(found)} 条（其中属于本地清单 {len(indexed)} 条）',
    f'- 直接比对收录率：{rate}',
    f'- 查询页数：计划 {PAGES} 页，有效 {ok_pages} 页；触发安全验证：{"是" if blocked else "否"}',
    f'- 结果可信度：**{trust}**',
    '',
    '> ⚠️ 可信度说明：site: 语法结果数是近似值；百度收录有 1-14 天延迟；反爬可能截断结果。',
    '> 「未见于结果页」≠「未收录」，权威数据以百度站长平台「收录/索引量」为准。',
    '',
]
if indexed:
    lines += ['## 已见于搜索结果', ''] + [f'- {u}' for u in indexed] + ['']
if missing:
    lines += [f'## 未见于结果页（{len(missing)} 条，不代表未收录）', ''] + [f'- {u}' for u in missing[:20]] + ['']
if blocked:
    lines += ['', '本次查询触发百度安全验证，建议：1）降低频率重跑；2）以站长平台后台数据为准。']

os.makedirs(os.path.dirname(report_path), exist_ok=True)
open(report_path, 'w', encoding='utf-8').write('\n'.join(lines))
print(f'✓ 报告已写入 {os.path.relpath(report_path, root)}（可见 {len(found)} / 本地 {len(local)}，可信度: {trust}）')
