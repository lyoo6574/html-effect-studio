/**
 * Cloudflare Worker 入口
 *
 * 职责：
 *   1. /api/* 路径 → 走 Worker 后端逻辑（可自由扩展）
 *   2. 其余路径 → 自动返回静态文件（index.html / src/ 等）
 *
 * 部署后在 https://html-effect-studio.<你的子域>.workers.dev 运行
 * 绑定自定义域名后在你的域名运行
 */

/* ────────────────────────────────────────────────────────────
 *  API 路由表
 *  新增接口只需往 ROUTES 里加一行，格式：'METHOD /api/xxx': async (req, env, url) => Response
 * ──────────────────────────────────────────────────────────── */
const ROUTES = {

  /* 健康检查 —— 部署后用来验证 Worker 是否正常 */
  'GET /api/health': async (req, env) => {
    return json({ status: 'ok', service: 'html-effect-studio', time: new Date().toISOString() });
  },

  /* 模板列表 —— 读取 manifest.json 返回给客户端 */
  'GET /api/templates': async (req, env) => {
    const resp = await env.ASSETS.fetch(new URL('/src/templates/manifest.json', req.url));
    if (!resp.ok) return json({ error: 'manifest not found' }, 404);
    const list = await resp.json();
    return json({ count: list.length, templates: list });
  },

  /* 用户反馈收集 —— POST { message, contact }
     未来接入 KV 或 D1 后可持久化存储，目前只返回确认 */
  'POST /api/feedback': async (req, env) => {
    const body = await req.json().catch(() => ({}));
    if (!body.message) return json({ error: 'message 字段必填' }, 400);

    // TODO: 接入 KV 后取消注释
    // await env.KV.put(`feedback:${Date.now()}`, JSON.stringify(body));

    return json({ success: true, message: '反馈已收到，感谢！' });
  },

  /* 访问统计 —— 记录 PV，未来接入 KV 做计数器 */
  'POST /api/track': async (req, env) => {
    const body = await req.json().catch(() => ({}));
    const page = body.page || 'unknown';

    // TODO: 接入 KV 后实现真实计数
    // const key = `pv:${page}:${new Date().toISOString().slice(0,10)}`;
    // const current = parseInt(await env.KV.get(key) || '0', 10);
    // await env.KV.put(key, String(current + 1));

    return json({ success: true });
  },

  /* 广告配置接口 —— 未来可以从服务端动态下发广告位配置 */
  'GET /api/ad-config': async (req, env) => {
    // 目前返回静态配置，未来可从 KV/D1 读取
    return json({
      enabled: true,
      slots: [
        { id: 'sidebar', component: 'ad-sidebar' },
      ],
    });
  },
};

/* ────────────────────────────────────────────────────────────
 *  Worker 主入口
 * ──────────────────────────────────────────────────────────── */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS 预检
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // API 路由
    if (url.pathname.startsWith('/api/')) {
      const key = `${request.method} ${url.pathname}`;
      const handler = ROUTES[key];

      if (handler) {
        try {
          const resp = await handler(request, env, url);
          // 给所有 API 响应加 CORS 头
          resp.headers.set('Access-Control-Allow-Origin', '*');
          return resp;
        } catch (err) {
          return json({ error: err.message }, 500);
        }
      }

      // API 路径但没匹配到任何路由
      return json({ error: `未知接口: ${url.pathname}` }, 404);
    }

    // 静态资源 —— 交给 ASSETS 绑定处理
    return env.ASSETS.fetch(request);
  },
};

/* ────────────────────────────────────────────────────────────
 *  工具函数
 * ──────────────────────────────────────────────────────────── */
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
