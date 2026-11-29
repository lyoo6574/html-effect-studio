/**
 * 平台配置：广告代码等外部接入项。
 * 重要：广告只出现在平台页面，绝不会进入导出的模板文件——
 * 导出文件是用户的作品，带广告会被投诉。
 */
export const config = {
  // 广告代码：留空则广告位自动隐藏，界面完全不受影响。
  // 拿到广告账号后，把后台生成的代码（<script>…</script>）粘到这里即可。
  // AdSense 后台示例代码：
  // <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXX"></script>
  adCode: '',
};
