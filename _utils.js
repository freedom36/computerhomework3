// 公共工具：统一返回格式 + 口令校验
// 业务失败沿用原项目的约定：HTTP 200，body 里用 code 区分（前端按 code !== 200 判断）

export function ok(data, msg) {
  return json({ code: 200, msg: msg || '成功', data: data === undefined ? null : data });
}

export function fail(msg, code) {
  return json({ code: code || 400, msg: msg || '请求有误' }, 200);
}

export function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

// 管理口令：Pages 项目设置里的环境变量 ADMIN_TOKEN
export function isAdmin(request, env) {
  var token = env.ADMIN_TOKEN || '';
  if (!token) return false;
  var header = request.headers.get('authorization') || '';
  return header === 'Bearer ' + token;
}

export function requireAdmin(request, env) {
  if (!env.ADMIN_TOKEN) {
    return fail('尚未配置管理口令：请在 Pages 项目设置里添加环境变量 ADMIN_TOKEN', 500);
  }
  if (!isAdmin(request, env)) {
    return fail('口令错误，无法执行修改操作', 401);
  }
  return null;
}

// 只取允许写入的字段，避免外部塞入奇怪字段
export const FIELDS = ['name', 'category', 'principle', 'instrument', 'reagent', 'step', 'result', 'caution'];

export function pickFields(body) {
  var out = {};
  FIELDS.forEach(function (k) {
    out[k] = (body && body[k] != null) ? String(body[k]) : '';
  });
  out.name = out.name.trim();
  return out;
}
