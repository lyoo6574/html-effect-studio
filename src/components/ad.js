/**
 * 广告挂载：把广告代码注入容器。
 * innerHTML 不会执行 <script>，需要重建 script 元素。
 */
export function mountAd(container, code) {
  if (!code || !container) return;
  container.innerHTML = code;
  container.querySelectorAll('script').forEach((old) => {
    const s = document.createElement('script');
    for (const a of old.attributes) s.setAttribute(a.name, a.value);
    s.textContent = old.textContent || '';
    old.replaceWith(s);
  });
}
