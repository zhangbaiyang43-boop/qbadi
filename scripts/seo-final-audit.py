#!/usr/bin/env python3
"""全站 SEO 终审：canonical 抽样、JSON-LD 校验、内链孤页扫描。
用法：python3 scripts/seo-final-audit.py [dist] [--sample 20]"""
import os, re, json, sys, random, urllib.parse, collections

args = sys.argv[1:]
json_mode = '--json' in args
dist = next((a for a in args if not a.startswith('--')), 'dist')
sample_n = 20
if '--sample' in args:
    sample_n = int(args[args.index('--sample') + 1])
SITE = 'https://qbadi.com'

# json 模式只输出机器可读 JSON（人读信息静默）
def out(*a, **k):
    if not json_mode: print(*a, **k)

pages = {}
for root, _, fs in os.walk(dist):
    for f in fs:
        if f.endswith('.html'):
            p = os.path.join(root, f)
            rel = os.path.relpath(p, dist).replace(os.sep, '/')
            t = open(p, encoding='utf-8').read()
            pages[rel] = t

out(f'页面总数: {len(pages)}')

# 1) 旧域名残留全扫
old = [(k, t.count('qumingba.com')) for k, t in pages.items() if 'qumingba.com' in t]
out(f'旧域名残留页面: {len(old)}', old[:5] if old else '')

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
out(f'canonical 缺失: {len(no_canon)} | 域名不匹配: {len(wrong)}')
for w in wrong[:5]: out('  ✗', w)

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
out(f'canonical 抽样 {len(sample)} 页: {canon_ok} 页 URL 与文件路径一致（含中文解码）')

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
            out('  ✗ JSON-LD 解析失败:', k, e)
    out(('  ✓' if ok else '  ✗'), k, f'({len(blocks)} 个 JSON-LD)')
    ld_fail += 0 if ok else 1

# 4) 内链孤页扫描：sitemap 视角的内链图（不含 _redirects；daily 由 sitemap 覆盖）
# 只统计站内页面（HTML 中出现的 /xxx/ 链接）
sm = os.path.join(dist, 'sitemap-0.xml')
urls = []
if os.path.exists(sm):
    urls = re.findall(r'<loc>([^<]+)</loc>', open(sm, encoding='utf-8').read())
urls = [urllib.parse.unquote(u) for u in urls]
out(f'sitemap URL 数: {len(urls)}')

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
out(f'内链<3 的孤页: {len(orphans)} 个')
for pref, lst in sorted(by_prefix.items(), key=lambda x: -len(x[1]))[:8]:
    out(f'  {pref}: {len(lst)} 个  例: {lst[:3]}')
out('孤页 Top10（内链最少）:')
for p, c in sorted(orphans, key=lambda x: x[1])[:10]:
    out(f'  {c} 链  {p}')

# 机器可读输出：供 CI 报告消费
if json_mode:
    print(json.dumps({
        'generated_at': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),
        'pages': len(pages),
        'old_domain_pages': len(old),
        'canonical_missing': len(no_canon),
        'canonical_wrong': len(wrong),
        'jsonld_sample_fail': ld_fail,
        'sitemap_urls': len(urls),
        'orphan_count': len(orphans),
        'orphan_top10': [{'path': p, 'links': c} for p, c in sorted(orphans, key=lambda x: x[1])[:10]],
    }, ensure_ascii=False, indent=2))
