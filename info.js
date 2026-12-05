import { ok, fail } from './_utils.js';

// GET /api/info —— 用来快速确认函数与数据库是否就绪
export async function onRequestGet(context) {
  const { env } = context;
  let count = null;
  let dbState = '未绑定';

  if (env.DB) {
    try {
      const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM experiments').first();
      count = row ? row.n : 0;
      dbState = '已连接';
    } catch (e) {
      dbState = '已绑定但读取失败（可能还没建表）：' + e.message;
    }
  }

  return ok({
    name: '化验小记',
    version: 'v1.0-cloudflare',
    database: dbState,
    experiments: count
  });
}
