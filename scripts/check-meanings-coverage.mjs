/* 字典/词源覆盖率门禁：中文首字全覆盖 + 英文词源 80/80，缺口即 exit 1（挂 prebuild） */
/* QUALITY_DATA_DIR：tmp e2e 注入隔离词库（覆盖率不足负向验证），缺省为仓库 src/data */
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
const DATA_DIR = process.env.QUALITY_DATA_DIR || join(dirname(new URL(import.meta.url).pathname), '..', 'src', 'data');
const imp = (f) => import(pathToFileURL(join(DATA_DIR, f)));
const CHAR_MEANINGS = (await imp('charMeanings.mjs')).default;
const ETYM = (await imp('etymologies.mjs')).default;
const { CATS } = await imp('index.mjs');

const enCat = CATS.find(c => c.id === 'en');
const missEtym = enCat.words.filter(w => !ETYM[w]);
if (missEtym.length) {
  console.error('✗ 词源池缺口:', missEtym.join(','));
  process.exit(1);
}
const cnMiss = new Set();
for (const c of CATS) {
  if (c.id === 'en') continue;
  for (const w of c.words) {
    const f = [...w][0];
    if (!CHAR_MEANINGS[f] && [...w].length > 1) cnMiss.add(f);
  }
}
if (cnMiss.size) {
  console.error('✗ 中文首字字典缺口:', [...cnMiss].join(','));
  process.exit(1);
}
console.log(`✅ 覆盖率门禁通过：中文首字全量覆盖（字典 ${Object.keys(CHAR_MEANINGS).length} 字），词源 ${Object.keys(ETYM).length}/${enCat.words.length}`);
