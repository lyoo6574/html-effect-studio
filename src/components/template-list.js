/**
 * 左栏：模板列表（分类筛选 + 搜索）。模板元数据从每个 HTML 文件内嵌的
 * effect-meta 块读取，新增模板只需往 src/templates/ 丢一个文件并登记到 manifest.json。
 */
import { extractMeta } from '../utils/params.js';

export function initTemplateList({ loadTemplate, state }) {
  const listEl = document.getElementById('template-list');
  const searchEl = document.getElementById('search-input');
  const catBar = document.getElementById('category-bar');

  let entries = [];   // [{ file, meta }]
  let activeCat = '全部';
  let query = '';

  async function boot() {
    const res = await fetch('src/templates/manifest.json');
    const files = await res.json();
    entries = await Promise.all(files.map(async (f) => {
      const code = await (await fetch(`src/templates/${f}`)).text();
      return { file: f, meta: extractMeta(code) };
    }));
    const cats = ['全部', ...new Set(entries.map((e) => e.meta.category))];
    renderCats(cats);
    render();
  }

  function renderCats(cats) {
    catBar.innerHTML = '';
    for (const c of cats) {
      const chip = document.createElement('span');
      chip.className = 'cat' + (c === activeCat ? ' active' : '');
      chip.textContent = c;
      chip.addEventListener('click', () => {
        activeCat = c;
        renderCats(cats);
        render();
      });
      catBar.appendChild(chip);
    }
  }

  function render() {
    listEl.innerHTML = '';
    const shown = entries.filter((e) => {
      const catOk = activeCat === '全部' || e.meta.category === activeCat;
      const q = query.trim().toLowerCase();
      const qOk = !q ||
        e.meta.name.toLowerCase().includes(q) ||
        (e.meta.description || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
    if (!shown.length) {
      listEl.innerHTML = '<p class="hint">没有匹配的模板</p>';
      return;
    }
    for (const e of shown) {
      const card = document.createElement('div');
      card.className = 'template-card' + (state.meta && state.code && currentFile === e.file ? ' active' : '');
      const thumb = document.createElement('div');
      thumb.className = 'thumb';
      thumb.innerHTML = e.meta.previewSvg || '';
      const meta = document.createElement('div');
      meta.className = 'meta';
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = e.meta.name;
      const desc = document.createElement('div');
      desc.className = 'desc';
      desc.textContent = e.meta.description || '';
      meta.appendChild(name);
      meta.appendChild(desc);
      card.appendChild(thumb);
      card.appendChild(meta);
      card.addEventListener('click', () => loadTemplate(e.file));
      listEl.appendChild(card);
    }
  }

  let currentFile = null;
  const origLoad = loadTemplate;
  loadTemplate = async (file) => {
    currentFile = file;
    await origLoad(file);
    render();
  };

  searchEl.addEventListener('input', () => {
    query = searchEl.value;
    render();
  });

  boot();
}
