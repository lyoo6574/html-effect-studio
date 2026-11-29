/**
 * 中栏：预览区。用 iframe srcdoc 隔离渲染模板（sandbox=allow-scripts），
 * 参数变化后由 app.js 重新生成 srcdoc。
 */
const iframe = document.getElementById('preview-iframe');
const empty = document.getElementById('preview-empty');

export const initPreview = {
  setCode(code) {
    if (code == null || code === '') {
      empty.classList.remove('hidden');
      iframe.srcdoc = '';
    } else {
      empty.classList.add('hidden');
      iframe.srcdoc = code;
    }
  },
};
