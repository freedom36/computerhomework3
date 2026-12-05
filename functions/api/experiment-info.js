import { ok, fail } from './_utils.js';

// GET /api/experiment-info?id=1
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.DB) return fail('未绑定 D1 数据库：变量名应为 DB', 500);

  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id || isNaN(id)) return fail('缺少有效的 id 参数');

  try {
    const row = await env.DB.prepare('SELECT * FROM experiments WHERE id = ?').bind(id).first();
    if (!row) return fail('没有找到该实验');
    return ok(row, '查询成功');
  } catch (e) {
    return fail('读取数据库失败：' + e.message, 500);
  }
}
