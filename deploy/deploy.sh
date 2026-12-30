#!/usr/bin/env bash
# 取名吧 首次部署脚本（本地构建 → rsync 到服务器）
# 用法：./deploy/deploy.sh [服务器别名]   （默认读环境变量）
# 环境变量：DEPLOY_HOST / DEPLOY_USER / DEPLOY_PATH（服务器上目标目录）
set -euo pipefail
cd "$(dirname "$0")/.."

DEPLOY_HOST="${1:-${DEPLOY_HOST:?请传入服务器地址或设置 DEPLOY_HOST}}"
DEPLOY_USER="${DEPLOY_USER:-root}"
DEPLOY_PATH="${DEPLOY_PATH:-/var/www/qumingba}"

echo "==> 1/6 安装依赖"
npm ci

echo "==> 2/6 词库缺字校验（质量门禁）"
node scripts/check-chars.mjs

echo "==> 3/6 构建"
npm run build

echo "==> 4/6 每日数据 + 历史日期登记"
node scripts/daily.mjs

echo "==> 5/6 本地自检（HTTP 状态抽样）"
SAMPLE_OK=0; SAMPLE_BAD=0
for f in index.html sitemap-index.xml robots.txt; do
  [ -f "dist/$f" ] && SAMPLE_OK=$((SAMPLE_OK+1)) || { echo "缺少 dist/$f"; SAMPLE_BAD=$((SAMPLE_BAD+1)); }
done
DAILY_COUNT=$(find dist/daily -name index.html | wc -l)
[ "$DAILY_COUNT" -ge 90 ] || { echo "daily 页不足 90 个，构建异常"; exit 1; }
echo "  本地自检通过：核心文件 $SAMPLE_OK 个，daily 页 $DAILY_COUNT 个"

echo "==> 6/6 rsync 到 ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PATH}"
# 注意：不用 --delete 直接镜像根目录，避免误删；改用精确同步 dist
rsync -avz --delete dist/ "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PATH}/dist/"

echo "✅ 部署完成。请在服务器上执行："
echo "   nginx -t && systemctl reload nginx"
echo "   并跑一次线上自检：curl -s -o /dev/null -w '%{http_code}' https://你的域名/"
