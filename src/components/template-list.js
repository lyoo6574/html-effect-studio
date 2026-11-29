/**
 * 左栏：模板列表（分类筛选 + 搜索）。模板元数据从每个 HTML 文件内嵌的
 * effect-meta 块读取，新增模板只需往 src/templates/ 丢一个文件并登记到 manifest.json。
 */
import { extractMeta } from '../utils/params.js';

export function initTemplateList({ loadTemplate, state }) {
  const listEl = document.getElementById('template-list');
  const searchEl = document.getElementById('search-input');
  const searchBox = document.getElementById('search-box');
  const searchClear = document.getElementById('search-clear');
  const catBar = document.getElementById('category-bar');

  let entries = [];   // [{ file, meta }]
  let activeCat = '全部';
  let query = '';

  // 启动时先渲染骨架屏，待数据就绪后替换
  function renderSkeleton(n = 6) {
    listEl.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const sk = document.createElement('div');
      sk.className = 'skeleton-card';
      sk.innerHTML =
        '<div class="sk-thumb"></div>' +
        '<div class="sk-lines"><div class="sk-line"></div><div class="sk-line short"></div></div>';
      listEl.appendChild(sk);
    }
  }

  async function boot() {
    renderSkeleton();
    try {
      const res = await fetch('src/templates/manifest.json');
      const files = await res.json();
      entries = await Promise.all(files.map(async (f) => {
        const code = await (await fetch(`src/templates/${f}`)).text();
        return { file: f, meta: extractMeta(code) };
      }));
    } catch (err) {
      listEl.innerHTML = '<p class="hint">模板加载失败，请刷新重试。</p>';
      return;
    }
    const cats = ['全部', ...new Set(entries.map((e) => e.meta.category))];
    renderCats(cats);
    render();
  }

  // 分类计数：基于当前搜索关键字过滤后再统计，让计数与搜索结果保持一致
  function countByCat(cat) {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      const catOk = cat === '全部' || e.meta.category === cat;
      const qOk = !q ||
        e.meta.name.toLowerCase().includes(q) ||
        (e.meta.description || '').toLowerCase().includes(q);
      return catOk && qOk;
    }).length;
  }

  function renderCats(cats) {
    catBar.innerHTML = '';
    for (const c of cats) {
      const chip = document.createElement('span');
      chip.className = 'cat' + (c === activeCat ? ' active' : '');
      const label = document.createElement('span');
      label.textContent = c;
      chip.appendChild(label);
      const count = document.createElement('span');
      count.className = 'cat-count';
      count.textContent = countByCat(c);
      chip.appendChild(count);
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
    // 搜索变化后同步分类计数
    refreshCounts();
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

  // 仅刷新分类计数，避免重建整条分类栏导致点击丢失
  function refreshCounts() {
    const chips = catBar.querySelectorAll('.cat');
    chips.forEach((chip) => {
      const label = chip.firstChild.textContent;
      const countEl = chip.querySelector('.cat-count');
      if (countEl) countEl.textContent = countByCat(label);
    });
  }

  let currentFile = null;
  const origLoad = loadTemplate;
  loadTemplate = async (file) => {
    currentFile = file;
    await origLoad(file);
    render();
  };

  function syncSearchState() {
    query = searchEl.value;
    if (searchEl.value) searchBox.classList.add('has-value');
    else searchBox.classList.remove('has-value');
  }

  searchEl.addEventListener('input', () => {
    syncSearchState();
    render();
  });
  searchClear.addEventListener('click', () => {
    searchEl.value = '';
    syncSearchState();
    searchEl.focus();
    render();
  });

  boot();
}
