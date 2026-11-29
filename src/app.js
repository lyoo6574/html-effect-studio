/**
 * 应用入口：状态管理 + 各模块串联。
 * 平台不存储任何用户修改：调整只发生在内存与浏览器本地，导出即生成独立副本，
 * 基础模板代码始终保持原样 —— 每个用户都在同一份基础代码上加工并带走自己的版本。
 */
import { initTemplateList } from './components/template-list.js';
import { initPreview } from './components/preview.js';
import { renderParamPanel } from './components/param-panel.js';
import { mountAd } from './components/ad.js';
import { applyOverrides, extractMeta } from './utils/params.js';
import { exportHTML, exportZIP } from './utils/export.js';
import { config } from './config.js';

const state = {
  meta: null,     // 当前模板元数据
  code: '',       // 当前模板原始代码（只读，永不修改）
  params: {},     // 当前参数值
  images: {},     // upload 参数 key -> 图片 dataURL
};

const $ = (sel) => document.querySelector(sel);

async function loadTemplate(file) {
  const res = await fetch(`src/templates/${file}`);
  if (!res.ok) throw new Error(`模板加载失败: ${file}`);
  const code = await res.text();
  const meta = extractMeta(code);
  state.meta = meta;
  state.code = code;
  state.params = {};
  state.images = {};
  for (const p of meta.params) state.params[p.key] = p.default;
  renderParamPanel(state, { commit });
  updatePreview();
  $('#preview-title').textContent = meta.name;
  ['btn-export-html', 'btn-export-zip', 'btn-reset'].forEach((id) => {
    $('#' + id).disabled = false;
  });
}

let debounceTimer = null;
function commit(key, value) {
  if (value !== undefined) state.params[key] = value;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(updatePreview, 120);
}

function updatePreview() {
  if (!state.meta) return;
  initPreview.setCode(applyOverrides(state.code, state.meta, state.params, state.images));
}

$('#btn-export-html').addEventListener('click', () => {
  exportHTML(state.meta, state.code, state.params, state.images);
});

$('#btn-export-zip').addEventListener('click', () => {
  exportZIP(state.meta, state.code, state.params, state.images);
});

$('#btn-reset').addEventListener('click', () => {
  for (const p of state.meta.params) state.params[p.key] = p.default;
  state.images = {};
  renderParamPanel(state, { commit });
  updatePreview();
});

initTemplateList({ loadTemplate, state });
mountAd(document.getElementById('ad-slot'), config.adCode);
