import { ok, fail, requireAdmin, pickFields, FIELDS } from './_utils.js';

// 集合接口：/api/experiments
// GET    读取全部实验（含正文，用于管理页与导出）
// POST   新增一条
// PUT    更新一条（?id=1）
// DELETE 删除一条（?id=1）
// 写操作需要请求头 Authorization: Bearer <ADMIN_TOKEN>

async function readBody(request) {
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}

function getId(request, body) {
  const q = new URL(request.url).searchParams.get('id');
  const id = Number(q || (body && body.id));
  return (id && !isNaN(id)) ? id : 0;
}

export async function onRequestGet(context) {
  const { env } = context;
  if (!env.DB) return fail('未绑定 D1 数据库：变量名应为 DB', 500);
  try {
    const result = await env.DB.prepare('SELECT * FROM experiments ORDER BY id ASC').all();
    return ok(result.results || [], '获取全部实验成功');
  } catch (e) {
    return fail('读取数据库失败：' + e.message, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  const body = await readBody(request);
  const f = pickFields(body);
  if (!f.name) return fail('实验名称不能为空');
  if (!f.category) f.category = '未分类';

  try {
    const stmt = env.DB.prepare(
      'INSERT INTO experiments (' + FIELDS.join(',') + ') VALUES (?,?,?,?,?,?,?,?)'
    ).bind(f.name, f.category, f.principle, f.instrument, f.reagent, f.step, f.result, f.caution);
    const res = await stmt.run();
    const id = res.meta && res.meta.last_row_id;
    return ok({ id: id }, '新增成功');
  } catch (e) {
    return fail('写入数据库失败：' + e.message, 500);
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  const body = await readBody(request);
  const id = getId(request, body);
  if (!id) return fail('缺少有效的 id');

  const f = pickFields(body);
  if (!f.name) return fail('实验名称不能为空');

  try {
    const exists = await env.DB.prepare('SELECT id FROM experiments WHERE id = ?').bind(id).first();
    if (!exists) return fail('没有找到该实验');

    await env.DB.prepare(
      'UPDATE experiments SET name=?, category=?, principle=?, instrument=?, reagent=?, step=?, result=?, caution=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).bind(f.name, f.category, f.principle, f.instrument, f.reagent, f.step, f.result, f.caution, id).run();

    return ok({ id: id }, '保存成功');
  } catch (e) {
    return fail('更新数据库失败：' + e.message, 500);
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  const body = await readBody(request);
  const id = getId(request, body);
  if (!id) return fail('缺少有效的 id');

  try {
    await env.DB.prepare('DELETE FROM experiments WHERE id = ?').bind(id).run();
    return ok({ id: id }, '删除成功');
  } catch (e) {
    return fail('删除失败：' + e.message, 500);
  }
}
