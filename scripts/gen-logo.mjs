#!/usr/bin/env node
/* gen-logo.mjs — 由 public/logo.svg / og-image.svg 导出全站位图资产（sharp）。
   产物：favicon.ico(32) favicon-32/96.png apple-touch-icon.png(180) icon-192/512.png og-image.png(1200×630) */
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const logo = path.join(pub, 'logo.svg');
const og = path.join(pub, 'og-image.svg');

// 渲染 SVG 时内联系统 CJK 字体由 librsvg+pango 处理；sharp 密度调高保证文字清晰
async function fromSvg(file, size, out, opts = {}) {
  const buf = await sharp(file, { density: 300 }).resize(size, size, { fit: 'contain', background: opts.background || { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  fs.writeFileSync(out, buf);
  console.log('✓', path.basename(out), size);
}

await fromSvg(logo, 32, path.join(pub, 'favicon-32.png'));
await fromSvg(logo, 96, path.join(pub, 'favicon-96.png'));
await fromSvg(logo, 180, path.join(pub, 'apple-touch-icon.png'), { background: { r: 250, g: 249, b: 245, alpha: 1 } }); // iOS 不透明
await fromSvg(logo, 192, path.join(pub, 'icon-192.png'));
await fromSvg(logo, 512, path.join(pub, 'icon-512.png'));

// og-image 是 1200×630 非正方形（density 会放大 SVG 输出，显式 resize 到目标尺寸）
const ogBuf = await sharp(og, { density: 96 }).resize(1200, 630).png().toBuffer();
fs.writeFileSync(path.join(pub, 'og-image.png'), ogBuf);
console.log('✓ og-image.png 1200×630');

// 微信分享 300×300 正方形（Logo 全出血，正方形裁切安全）
const shareBuf = await sharp(logo, { density: 96 }).resize(300, 300).png().toBuffer();
fs.writeFileSync(path.join(pub, 'share-image.png'), shareBuf);
console.log('✓ share-image.png 300×300');

// favicon.ico：32px 单尺寸 ico（PNG 直改名即兼容，主流浏览器均支持 PNG ico）
fs.copyFileSync(path.join(pub, 'favicon-32.png'), path.join(pub, 'favicon.ico'));
console.log('✓ favicon.ico (32, PNG 容器)');
