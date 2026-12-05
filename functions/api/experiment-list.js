import { ok, fail } from './_utils.js';

// GET /api/experiment-list
export async function onRequestGet(context) {
  const { env } = context;
  if (!env.DB) return fail('未绑定 D1 数据库：变量名应为 DB', 500);

  try {
    const result = await env.DB.prepare(
      'SELECT id, name, category FROM experiments ORDER BY id ASC'
    ).all();
    return ok(result.results || [], '获取实验列表成功');
  } catch (e) {
    return fail('读取数据库失败：' + e.message, 500);
  }
}
