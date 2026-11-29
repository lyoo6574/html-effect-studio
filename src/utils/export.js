/**
 * 导出功能：单文件 HTML（素材内联为 data URL，可直接双击运行）
 * 与 ZIP 包（index.html + assets/ 素材文件）。
 */
import { applyOverrides, setImageSrc } from './params.js';
import { zipStore } from './zip.js';

function safeName(name) {
  return String(name).replace(/[\\/:*?"<>|]/g, '').trim() || 'effect';
}

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** 导出单文件 HTML：用户上传的素材以 data URL 内联，零外部依赖 */
export function exportHTML(meta, code, params, images) {
  const finalCode = applyOverrides(code, meta, params, images);
  download(`${safeName(meta.name)}.html`, new Blob([finalCode], { type: 'text/html;charset=utf-8' }));
}

/** 导出 ZIP：index.html + assets/ 目录（素材单独存文件，HTML 引用相对路径） */
export async function exportZIP(meta, code, params, images) {
  const uploadParams = meta.params.filter((p) => p.type === 'upload' && images[p.key]);
  let html = applyOverrides(code, meta, params, {});
  const files = [{ name: 'index.html', data: html }];

  for (const p of uploadParams) {
    const dataUrl = images[p.key];
    const mime = dataUrl.slice(5, dataUrl.indexOf(';'));
    const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'bin';
    const filename = `assets/${p.key}.${ext}`;
    html = setImageSrc(html, p.key, filename);
    files.push({ name: filename, data: dataUrlToBytes(dataUrl) });
  }
  files[0] = { name: 'index.html', data: html };

  const zipBytes = zipStore(files);
  download(`${safeName(meta.name)}.zip`, new Blob([zipBytes], { type: 'application/zip' }));
}

function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
