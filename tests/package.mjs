/**
 * 打包脚本：把整个项目打成 html-effect-studio.zip（复用项目自带 zipStore）
 * 用法：node tests/package.mjs
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { zipStore } from '../src/utils/zip.js';

const ROOT = new URL('../', import.meta.url).pathname;
const OUT = join(ROOT, 'html-effect-studio.zip');

function walk(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, base, out);
    else out.push({ full, rel: relative(base, full) });
  }
  return out;
}

const files = walk(ROOT)
  .filter((f) => !f.rel.startsWith('html-effect-studio.zip'))
  .map((f) => ({ name: f.rel.split(/\\/).join('/'), data: readFileSync(f.full) }));

const bytes = zipStore(files);
writeFileSync(OUT, bytes);
console.log(`打包完成：${files.length} 个文件，${(bytes.length / 1024).toFixed(1)} KB → ${OUT}`);
