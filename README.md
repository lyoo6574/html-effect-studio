# HTML特效工作室（HTML Effect Studio）

一个**纯静态、零构建**的 HTML 特效可视化定制平台 MVP。

用户从模板库挑选特效模板 → 在浏览器里可视化调整参数、替换照片 → 一键导出**可直接双击运行的 HTML 文件**（或 ZIP 包）。所有操作在本地浏览器完成，**不存储任何用户修改**；基础模板代码永远保持原样，每个人都在同一份基础代码上加工并带走自己的版本。

内置 **24 个成品特效模板**（粒子 / 贺卡 / 节日 / 氛围 / 互动），移动端优先适配（预览置顶 + 横滑模板条）。

## 快速开始

```bash
# 方式一：任意静态服务器（推荐）
python3 -m http.server 4173
# 然后浏览器打开 http://localhost:4173

# 方式二：npx 临时服务器
npx serve .

# 注意：直接双击 index.html 无法运行——应用依赖 fetch 加载模板，
# Chrome / Edge 在 file:// 协议下会拦截 fetch 请求。请使用上述静态服务器。
```

## 部署（免费）

整个目录就是一个静态站点，拖到以下任一平台即可：

- **Netlify Drop**：https://app.netlify.com/drop ，拖入文件夹，几十秒拿线上地址
- **Vercel / Cloudflare Pages**：连接 Git 仓库或拖拽部署
- **GitHub Pages**：仓库 Settings → Pages → 选择分支即可

无任何构建步骤、无任何依赖安装。

## 使用流程

1. 左栏选择模板（支持分类筛选与搜索）
2. 中栏实时预览（iframe 沙箱隔离渲染）
3. 右栏调整参数：
   - **滑块** → 粒子数量、动画速度等
   - **颜色选择器** → 主题色
   - **文本框** → 祝福语、署名
   - **上传图片** → 替换模板中的照片/背景（自动压缩，最大边 1200px）
4. 顶部按钮：
   - **导出 HTML**：单文件，素材内联为 data URL，双击即开
   - **导出 ZIP**：index.html + assets/ 素材文件
   - **重置参数**：恢复模板默认值

## 目录结构

```
index.html                  入口页面（三栏布局）
src/
  app.js                    状态管理 + 模块串联
  config.js                 平台配置（广告代码等）
  styles.css                平台样式
  components/
    template-list.js        模板列表（分类 + 搜索）
    preview.js              iframe 预览
    param-panel.js          参数面板（自动生成控件）
    ad.js                   广告位挂载
  utils/
    params.js               参数绑定核心（CSS 变量 / data-text / data-image）
    image.js                图片读取与压缩
    zip.js                  零依赖 ZIP 写入器
    export.js               导出（单文件 / ZIP）
  templates/                特效模板库（每个文件自包含）
  templates/manifest.json   模板清单（文件名列表）
tests/smoke.mjs             冒烟测试（node tests/smoke.mjs）
tests/package.mjs           打包脚本（node tests/package.mjs）
```

## 如何新增模板（作者契约）

往 `src/templates/` 放一个**单文件自包含 HTML**（内联 CSS/JS、无外链资源），并在同目录 `manifest.json` 登记文件名。文件 `<head>` 之后放元数据块：

```html
<script type="application/json" class="effect-meta">
{
  "name": "手势圣诞树",
  "category": "互动",
  "description": "一句话描述",
  "previewSvg": "<svg xmlns='http://www.w3.org/2000/svg' width='120' height='68'>…</svg>",
  "params": [
    { "key": "particleCount", "label": "粒子数量", "type": "range", "min": 1000, "max": 10000, "step": 100, "default": 5000, "unit": "个" },
    { "key": "colorPrimary", "label": "粒子颜色", "type": "color", "default": "#ff0000" },
    { "key": "greeting", "label": "祝福语", "type": "text", "default": "生日快乐！" },
    { "key": "photo", "label": "照片", "type": "upload", "accept": "image/*", "maxSize": 5242880 }
  ]
}
</script>
```

绑定机制（平台靠它工作）：

| 参数类型 | 模板中的写法 | 平台如何应用 |
|---|---|---|
| range / color | `:root { --particle-count: 5000; }`（camelCase → kebab-case CSS 变量） | 注入覆盖样式 `:root{--particle-count:新值}`。range 的 `step` 可选，默认为 1 |
| text | `<span data-text="greeting">默认文字</span>`（纯文本） | 替换元素文本（自动 HTML 转义） |
| upload | `<img data-image="photo" src="占位图">` | 替换 src 为用户图片（data URL） |

JS 需要数值时读取变量：`getComputedStyle(document.documentElement).getPropertyValue('--particle-count')`。

## 测试

```bash
node tests/smoke.mjs
# 322 项检查：ZIP 结构 / CRC32 / 每个模板的元数据、参数契约、无外链资源
```

## 广告接入（可选）

平台页顶部预留了广告位（`src/config.js` 的 `adCode`）：

1. 注册广告平台并审核通过（AdSense 支持支付宝收款，个人可申请；百度联盟等国内平台需要已备案域名）
2. 把后台生成的广告代码粘进 `adCode`
3. 保存即生效；留空则广告位自动隐藏

**原则**：广告只出现在平台页面，**绝不进入导出的模板文件**——导出文件是用户的作品，带广告会被投诉。

## 转微信小程序（后续路线）

不需要重写。标准做法是"小程序壳 + web-view 加载现有网页"：

1. 注册微信小程序（个人可注册个人类型）
2. 平台部署在**已 ICP 备案的域名**上（web-view 业务域名要求）
3. 小程序里放一个 web-view 组件，加载平台网址即可

小程序内广告走"流量主"（有流量门槛）。若小程序是确定方向，建议尽早办域名+备案（约 ¥100/年），初期可先用 Netlify 免费域名快速上线。

## 后续迭代路线（MVP 之后）

1. **代码预览**：接入 Monaco Editor（现成的 npm 依赖，加载慢故未进 MVP）
2. **模板导入**：用户上传自己的 HTML，平台自动识别 `effect-meta` 块即可直接编辑
3. **AI 生成模板**：接入 LLM 接口生成新模板 HTML（生成后仍按本契约落地）
4. **缓存**：localStorage 记住最近使用的模板与参数
5. **素材扩展**：视频素材、音频参数类型
