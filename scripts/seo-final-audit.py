#!/usr/bin/env python3
"""全站 SEO 终审：canonical 抽样、JSON-LD 校验、内链孤页扫描。
用法：python3 scripts/seo-final-audit.py [dist] [--sample 20]"""
import os, re, json, sys, random, urllib.parse, collections

dist = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'dist'
sample_n = 20
if '--sample' in sys.argv:
    sample_n = int(sys.argv[sys.argv.index('--sample') + 1])
SITE = 'https://qbadi.com'

pages = {}
for root, _, fs in os.walk(dist):
    for f in fs:
        if f.endswith('.html'):
            p = os.path.join(root, f)
            rel = os.path.relpath(p, dist).replace(os.sep, '/')
            t = open(p, encoding='utf-8').read()
            pages[rel] = t

print(f'页面总数: {len(pages)}')

# 1) 旧域名残留全扫
old = [(k, t.count('qumingba.com')) for k, t in pages.items() if 'qumingba.com' in t]
print(f'旧域名残留页面: {len(old)}', old[:5] if old else '')

# 2) canonical：全站统计 + 抽样核对
no_canon = [k for k, t in pages.items() if '<link rel="canonical"' not in t]
wrong = []
for k, t in pages.items():
    m = re.search(r'<link rel="canonical" href="([^"]+)"', t)
    if m:
        expect = SITE + ('/' + os.path.dirname(k) if os.path.dirname(k) else '/')
        got = m.group(1)
        # URL 解码 + 去尾斜杠后比较（中文路径；尾斜杠等价）
        if urllib.parse.unquote(got).rstrip('/') != expect.rstrip('/'):
            wrong.append((k, got, expect))
print(f'canonical 缺失: {len(no_canon)} | 域名不匹配: {len(wrong)}')
for w in wrong[:5]: print('  ✗', w)

# 抽样 20 页人工核对 URL 一致性
random.seed(42)
sample = random.sample(list(pages), min(sample_n, len(pages)))
canon_ok = 0
for k in sample:
    t = pages[k]
    m = re.search(r'<link rel="canonical" href="([^"]+)"', t)
    path = urllib.parse.quote('/' + os.path.dirname(k)) if os.path.dirname(k) else '/'
    if m and urllib.parse.unquote(m.group(1)).rstrip('/') == (SITE + ('/' + os.path.dirname(k) if os.path.dirname(k) else '/')).rstrip('/'):
        canon_ok += 1
print(f'canonical 抽样 {len(sample)} 页: {canon_ok} 页 URL 与文件路径一致（含中文解码）')

# 3) JSON-LD 抽 5 页校验解析
ld_fail = 0
ld_sample = random.Random(7).sample(list(pages), 5)
for k in ld_sample:
    t = pages[k]
    blocks = re.findall(r'<script type="application/ld\+json"[^>]*>([\s\S]*?)</script>', t)
    ok = bool(blocks)
    for b in blocks:
        try:
            json.loads(b)
        except Exception as e:
            ok = False
            print('  ✗ JSON-LD 解析失败:', k, e)
    print(('  ✓' if ok else '  ✗'), k, f'({len(blocks)} 个 JSON-LD)')
    ld_fail += 0 if ok else 1

# 4) 内链孤页扫描：sitemap 视角的内链图（不含 _redirects；daily 由 sitemap 覆盖）
# 只统计站内页面（HTML 中出现的 /xxx/ 链接）
sm = os.path.join(dist, 'sitemap-0.xml')
urls = []
if os.path.exists(sm):
    urls = re.findall(r'<loc>([^<]+)</loc>', open(sm, encoding='utf-8').read())
urls = [urllib.parse.unquote(u) for u in urls]
print(f'sitemap URL 数: {len(urls)}')

# 统计每个 URL 被其它页面链接的次数（排除自身）
link_count = collections.Counter()
self_ok = set()
allhrefs = collections.defaultdict(list)
for k, t in pages.items():
    for href in re.findall(r'href="(/[^"#?]*?/?)"', t):
        h = urllib.parse.unquote(href.rstrip('/'))
        if h: link_count[h] += 1
orphans = []
for u in urls:
    path = urllib.parse.urlparse(u).path.rstrip('/')
    if link_count.get(path, 0) < 3:
        orphans.append((path, link_count.get(path, 0)))
by_prefix = collections.defaultdict(list)
for p, c in orphans:
    pref = '/'.join(p.split('/')[:2]) or '/'
    by_prefix[pref].append((p, c))
print(f'内链<3 的孤页: {len(orphans)} 个')
for pref, lst in sorted(by_prefix.items(), key=lambda x: -len(x[1]))[:8]:
    print(f'  {pref}: {len(lst)} 个  例: {lst[:3]}')
print('孤页 Top10（内链最少）:')
for p, c in sorted(orphans, key=lambda x: x[1])[:10]:
    print(f'  {c} 链  {p}')
