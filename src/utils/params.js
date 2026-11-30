/**
 * 参数绑定核心：把模板代码 + 用户参数值 → 最终可运行的 HTML。
 * 绑定机制（模板作者契约）：
 *  - range / color 参数 → CSS 变量（:root { --key-kebab: value }）
 *  - text 参数 → 替换 <span data-text="key">默认文字</span> 的文本
 *  - upload 参数 → 替换 <img data-image="key"> 的 src
 */

export function extractMeta(code) {
  const m = code.match(/<script[^>]*class=["'][^"']*effect-meta[^"']*["'][^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/i)
    || code.match(/<script[^>]*type=["']application\/json["'][^>]*class=["'][^"']*effect-meta[^"']*["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m) throw new Error('模板缺少 effect-meta 元数据块（需 <script type="application/json" class="effect-meta">）');
  return JSON.parse(m[1]);
}

/** camelCase 参数名 → CSS 变量名：particleCount → --particle-count */
export function keyToVar(key) {
  return '--' + key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

function cssOverrides(meta, params) {
  // 合法 CSS 单位白名单：只有这些单位才追加到 CSS 变量值后面
  // "个"、"颗"、"级" 等中文单位只用于显示，不写入 CSS 变量
  const CSS_UNITS = new Set(['px', 's', 'ms', 'deg', 'rad', 'turn', '%', 'em', 'rem', 'vw', 'vh', 'vmin', 'vmax', 'ex', 'ch', 'cm', 'mm', 'in', 'pt', 'pc']);
  const decls = [];
  for (const p of meta.params) {
    if (!['range', 'color'].includes(p.type)) continue;
    const v = params[p.key];
    if (v === undefined || v === null || v === '') continue;
    // range 参数带合法 CSS 单位时补全，避免裸数字被浏览器丢弃
    if (p.type === 'range' && p.unit && CSS_UNITS.has(p.unit)) {
      decls.push(`${keyToVar(p.key)}: ${v}${p.unit};`);
    } else {
      decls.push(`${keyToVar(p.key)}: ${v};`);
    }
  }
  return decls.join(' ');
}

function textOverrides(meta, params, code) {
  let out = code;
  for (const p of meta.params) {
    if (p.type !== 'text') continue;
    const v = params[p.key];
    if (v === undefined || v === null || v === '') continue;
    const re = new RegExp(`<(\\w+)([^>]*?\\bdata-text="${p.key}"[^>]*?)>([\\s\\S]*?)</\\1>`, 'gi');
    out = out.replace(re, (m, tag, attrs) => `<${tag}${attrs}>${escapeHtml(v)}</${tag}>`);
  }
  return out;
}

/** 替换 <img data-image="key"> 的 src（平台预览与 ZIP 导出共用） */
export function setImageSrc(code, key, src) {
  const re = new RegExp(`<img\\b([^>]*\\bdata-image="${key}"[^>]*)>`, 'gi');
  return code.replace(re, (tag) => {
    // 注意：data URI 值内部可能含单引号，不能简单排除两种引号
    if (/\bsrc\s*=/i.test(tag)) {
      return tag.replace(/(\bsrc\s*=\s*)(["'])([\s\S]*?)\2/i, (m, pre, q) => `${pre}${q}${src}${q}`);
    }
    return tag.replace(/^<img\b/i, `<img src="${src}"`);
  });
}

function imageOverrides(meta, images, code) {
  let out = code;
  for (const p of meta.params) {
    if (p.type !== 'upload') continue;
    const dataUrl = images[p.key];
    if (!dataUrl) continue;
    out = setImageSrc(out, p.key, dataUrl);
  }
  return out;
}

/** 生成最终 HTML：注入 CSS 变量 + 替换文字 + 替换图片 */
export function applyOverrides(code, meta, params, images) {
  const css = cssOverrides(meta, params);
  let out = code;
  if (css) {
    const tag = `<style id="effect-overrides">:root{${css}}</style>`;
    // 关键：插到 </head> 之前（模板所有 <style> 之后），否则同优先级下模板默认值会覆盖用户调的值
    if (/<\/head>/i.test(out)) out = out.replace(/(<\/head>)/i, `${tag}$1`);
    else if (/<head[^>]*>/i.test(out)) out = out.replace(/(<head[^>]*>)/i, `$1${tag}`);
    else out = tag + out;
  }
  out = textOverrides(meta, params, out);
  out = imageOverrides(meta, images, out);
  return out;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
