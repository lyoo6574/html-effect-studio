/**
 * 右栏：参数面板。根据模板 meta.params 自动生成控件：
 * range → 滑块，color → 颜色选择器，text → 文本框，upload → 上传按钮（带缩略图）。
 * 控件变化通过 commit 回调通知 app.js 刷新预览。
 */
import { processImage } from '../utils/image.js';

export function renderParamPanel(state, { commit }) {
  const panel = document.getElementById('param-panel');
  panel.innerHTML = '';
  if (!state.meta) {
    panel.innerHTML = '<p class="hint">选择模板后可在此调整参数</p>';
    return;
  }
  for (const p of state.meta.params) {
    panel.appendChild(buildControl(p, state, commit));
  }
}

function buildControl(p, state, commit) {
  const group = document.createElement('div');
  group.className = 'param-group';

  const label = document.createElement('div');
  label.className = 'param-label';
  const name = document.createElement('span');
  name.textContent = p.label || p.key;
  label.appendChild(name);

  if (p.type === 'range') {
    const value = document.createElement('span');
    value.className = 'value';
    value.textContent = formatValue(state.params[p.key], p);
    label.appendChild(value);
    group.appendChild(label);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = p.min; input.max = p.max;
    input.step = p.step || 1;
    input.value = state.params[p.key];
    input.addEventListener('input', () => {
      value.textContent = formatValue(+input.value, p);
      commit(p.key, +input.value);
    });
    group.appendChild(input);
  } else if (p.type === 'color') {
    group.appendChild(label);
    const input = document.createElement('input');
    input.type = 'color';
    input.value = state.params[p.key];
    // input 事件实时响应，change 事件兜底（部分移动浏览器 input 不触发）
    input.addEventListener('input', () => commit(p.key, input.value));
    input.addEventListener('change', () => commit(p.key, input.value));
    group.appendChild(input);
  } else if (p.type === 'text') {
    group.appendChild(label);
    const input = document.createElement('input');
    input.type = 'text';
    input.value = state.params[p.key];
    input.maxLength = 120;
    input.addEventListener('input', () => commit(p.key, input.value));
    group.appendChild(input);
  } else if (p.type === 'upload') {
    group.appendChild(label);
    group.appendChild(buildUpload(p, state, commit));
  } else {
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = `暂不支持的参数类型：${p.type}`;
    group.appendChild(label);
    group.appendChild(hint);
  }
  return group;
}

function buildUpload(p, state, commit) {
  const box = document.createElement('div');
  box.className = 'upload-box';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = p.accept || 'image/*';
  if (p.maxSize) fileInput.dataset.maxSize = p.maxSize;

  const label = document.createElement('label');
  label.className = 'upload-label';
  label.textContent = state.images[p.key] ? '更换图片' : '上传图片';
  label.appendChild(fileInput);

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (p.maxSize && file.size > p.maxSize) {
      alert(`图片过大：${(file.size / 1048576).toFixed(1)}MB，上限 ${p.maxSize / 1048576}MB`);
      fileInput.value = '';
      return;
    }
    try {
      const dataUrl = await processImage(file);
      state.images[p.key] = dataUrl;
      commit(p.key, undefined);
      renderParamPanel(state, { commit }); // 刷新缩略图
    } catch (err) {
      alert('图片处理失败：' + err.message);
    }
    fileInput.value = '';
  });

  box.appendChild(label);
  if (state.images[p.key]) {
    const img = document.createElement('img');
    img.className = 'upload-thumb';
    img.src = state.images[p.key];
    img.alt = p.label || '';
    box.appendChild(img);
    const clear = document.createElement('button');
    clear.className = 'upload-clear';
    clear.textContent = '移除图片';
    clear.addEventListener('click', () => {
      delete state.images[p.key];
      renderParamPanel(state, { commit });
      commit(p.key, undefined);
    });
    box.appendChild(clear);
  }
  return box;
}

function formatValue(v, p) {
  if (v === undefined || v === null) return '';
  return p.unit ? `${v}${p.unit}` : String(v);
}
