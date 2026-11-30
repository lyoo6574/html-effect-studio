/**
 * 应用入口：状态管理 + 各模块串联。
 * 用户调整的记忆（当前模板、参数、上传图）会存入 localStorage，刷新不丢。
 * 导出即生成独立副本，基础模板代码始终保持原样。
 */
import { initTemplateList } from './components/template-list.js';
import { initPreview } from './components/preview.js';
import { renderParamPanel } from './components/param-panel.js';
import { mountAd } from './components/ad.js';
import { applyOverrides, extractMeta } from './utils/params.js';
import { exportHTML, exportZIP } from './utils/export.js';
import { config } from './config.js';

const STORAGE_KEY = 'html-effect-studio-state';

const state = {
  meta: null,     // 当前模板元数据
  code: '',       // 当前模板原始代码（只读，永不修改）
  params: {},     // 当前参数值
  images: {},     // upload 参数 key -> 图片 dataURL
  currentFile: null, // 当前模板文件名（用于 localStorage 记忆）
};

// 保存状态到 localStorage（防抖，避免频繁写入）
let saveTimer = null;
function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const data = {
        currentFile: state.currentFile,
        params: state.params,
        images: state.images,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // localStorage 满了或不可用，静默忽略
    }
  }, 300);
}

// 从 localStorage 恢复状态
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

// 桌面端与移动端镜像按钮：状态同步
const BTN_GROUPS = {
  exportHTML: ['#btn-export-html', '#m-btn-export-html'],
  exportZIP: ['#btn-export-zip', '#m-btn-export-zip'],
  reset: ['#btn-reset', '#m-btn-reset'],
};

function setActionsEnabled(enabled) {
  for (const sels of Object.values(BTN_GROUPS)) {
    for (const s of sels) {
      const el = $(s);
      if (el) el.disabled = !enabled;
    }
  }
}

// 导出 / 重置时给按钮加 loading 旋转，并防止重复点击
async function withLoading(group, action) {
  const els = BTN_GROUPS[group].map($).filter(Boolean);
  els.forEach((el) => { el.classList.add('loading'); el.disabled = true; });
  try {
    // 让浏览器先把 loading 态画出来再执行（同步导出也能看到反馈）
    await new Promise((r) => requestAnimationFrame(() => r()));
    await action();
  } finally {
    els.forEach((el) => { el.classList.remove('loading'); el.disabled = !state.meta; });
  }
}

async function loadTemplate(file, skipRestore) {
  const res = await fetch(`src/templates/${file}`);
  if (!res.ok) throw new Error(`模板加载失败: ${file}`);
  const code = await res.text();
  const meta = extractMeta(code);
  state.meta = meta;
  state.code = code;
  state.currentFile = file;
  state.params = {};
  state.images = {};

  // 从 localStorage 恢复上次调的参数和图片
  if (!skipRestore) {
    const saved = loadState();
    if (saved && saved.currentFile === file) {
      state.params = saved.params || {};
      state.images = saved.images || {};
      // 确保所有参数都有值（模板可能更新了新参数）
      for (const p of meta.params) {
        if (state.params[p.key] === undefined) state.params[p.key] = p.default;
      }
    }
  }
  // 没恢复到值的参数用默认值
  for (const p of meta.params) {
    if (state.params[p.key] === undefined) state.params[p.key] = p.default;
  }

  renderParamPanel(state, { commit });
  updatePreview();
  const titleEl = $('#preview-title');
  titleEl.classList.remove('empty');
  $('#preview-title-text').textContent = meta.name;
  setActionsEnabled(true);
}

let debounceTimer = null;
function commit(key, value) {
  if (value !== undefined) state.params[key] = value;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(updatePreview, 120);
  saveState(); // 记忆用户调整
}

function updatePreview() {
  if (!state.meta) return;
  initPreview.setCode(applyOverrides(state.code, state.meta, state.params, state.images));
}

// 导出 HTML（同步）：通过 withLoading 让按钮给出反馈
BTN_GROUPS.exportHTML.forEach((sel) => {
  const el = $(sel);
  if (el) el.addEventListener('click', () => {
    withLoading('exportHTML', () => exportHTML(state.meta, state.code, state.params, state.images));
  });
});

// 导出 ZIP（异步）
BTN_GROUPS.exportZIP.forEach((sel) => {
  const el = $(sel);
  if (el) el.addEventListener('click', () => {
    withLoading('exportZIP', () => exportZIP(state.meta, state.code, state.params, state.images));
  });
});

// 重置参数
BTN_GROUPS.reset.forEach((sel) => {
  const el = $(sel);
  if (el) el.addEventListener('click', () => {
    withLoading('reset', () => {
      for (const p of state.meta.params) state.params[p.key] = p.default;
      state.images = {};
      renderParamPanel(state, { commit });
      updatePreview();
      saveState(); // 重置后也保存
    });
  });
});

initTemplateList({ loadTemplate, state });
mountAd(document.getElementById('ad-slot'), config.adCode);

// 页面加载后恢复上次使用的模板
const saved = loadState();
if (saved && saved.currentFile) {
  loadTemplate(saved.currentFile).catch(() => {});
}
