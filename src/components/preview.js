/**
 * 中栏：预览区。用 iframe srcdoc 隔离渲染模板（sandbox=allow-scripts），
 * 参数变化后由 app.js 重新生成 srcdoc。
 * 切换模板 / 重新生成 srcdoc 时显示 loading，iframe load 事件触发后隐藏。
 */
const iframe = document.getElementById('preview-iframe');
const empty = document.getElementById('preview-empty');
const loading = document.getElementById('preview-loading');

let loadingTimer = null;

function showLoading() {
  // 短延迟：避免快速连续 commit 时 loading 闪烁
  clearTimeout(loadingTimer);
  loadingTimer = setTimeout(() => loading.classList.add('show'), 120);
}
function hideLoading() {
  clearTimeout(loadingTimer);
  loading.classList.remove('show');
}

// iframe 完成加载后隐藏 loading（srcdoc 重设会触发 load）
iframe.addEventListener('load', hideLoading);

export const initPreview = {
  setCode(code) {
    if (code == null || code === '') {
      empty.classList.remove('hidden');
      hideLoading();
      iframe.srcdoc = '';
    } else {
      empty.classList.add('hidden');
      showLoading();
      iframe.srcdoc = code;
    }
  },
};
