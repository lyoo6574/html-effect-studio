/**
 * 冒烟测试（Node 环境，不需要浏览器）：
 *  - crc32 已知向量
 *  - ZIP 结构签名与文件名
 *  - 每个模板：meta 可解析、参数契约完整、无外链资源、参数应用后正确注入
 */
import { readFileSync } from 'node:fs';
import { applyOverrides, extractMeta, keyToVar } from '../src/utils/params.js';
import { crc32, zipStore } from '../src/utils/zip.js';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass++; }
  else { fail++; console.error('  FAIL:', name); }
}

// 1. CRC32 已知向量：crc32("123456789") === 0xCBF43926
check('crc32("123456789")', crc32(new TextEncoder().encode('123456789')) === 0xcbf43926);

// 2. ZIP 结构
const z = zipStore([
  { name: 'index.html', data: '<html>hello</html>' },
  { name: 'assets/photo.jpg', data: 'abc' },
]);
check('zip PK 签名', z[0] === 0x50 && z[1] === 0x4b && z[2] === 0x03 && z[3] === 0x04);
const zstr = new TextDecoder().decode(z);
check('zip 含 index.html', zstr.includes('index.html'));
check('zip 含 assets/photo.jpg', zstr.includes('assets/photo.jpg'));
const eocd = z.length - 22;
check('zip EOCD 签名', z[eocd] === 0x50 && z[eocd + 1] === 0x4b && z[eocd + 2] === 0x05 && z[eocd + 3] === 0x06);

// 3. 每个模板：契约检查
const files = JSON.parse(readFileSync('src/templates/manifest.json', 'utf8'));
for (const f of files) {
  const code = readFileSync(`src/templates/${f}`, 'utf8');
  let meta;
  try {
    meta = extractMeta(code);
  } catch (e) {
    check(`${f} meta 可解析`, false);
    continue;
  }
  check(`${f} meta.name`, typeof meta.name === 'string' && meta.name.length > 0);
  check(`${f} meta.category`, typeof meta.category === 'string' && meta.category.length > 0);
  check(`${f} previewSvg`, typeof meta.previewSvg === 'string' && meta.previewSvg.includes('<svg'));
  check(`${f} params 非空`, Array.isArray(meta.params) && meta.params.length > 0);

  const params = {};
  meta.params.forEach((p) => { params[p.key] = p.default; });
  const images = {};
  meta.params.filter((p) => p.type === 'upload').forEach((p) => {
    images[p.key] = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
  });

  const out = applyOverrides(code, meta, params, images);
  check(`${f} CSS 变量注入`, out.includes('id="effect-overrides"'));
  for (const p of meta.params) {
    if (['range', 'color'].includes(p.type)) {
      check(`${f} CSS 变量 ${keyToVar(p.key)}`, out.includes(`${keyToVar(p.key)}: ${p.default}`));
    }
    if (p.type === 'upload') {
      check(`${f} 图片替换 ${p.key}`, out.includes('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='));
    }
    if (p.type === 'text') {
      check(`${f} data-text 元素 ${p.key}`, out.includes(`data-text="${p.key}"`));
    }
  }

  // 模板必须引用自己声明的 CSS 变量（:root 默认值）
  for (const p of meta.params) {
    if (['range', 'color'].includes(p.type)) {
      const varName = keyToVar(p.key).slice(2);
      check(`${f} :root 声明 --${varName}`, new RegExp(`--${varName}\\s*:`).test(code));
    }
  }

  // 自包含：不允许外链资源
  const external = code.match(/(src|href)\s*=\s*["']https?:\/\//gi);
  check(`${f} 无外链资源`, !external);
  check(`${f} 文件名合法`, /^[\w.-]+\.html$/.test(f));
}

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
