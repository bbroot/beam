import page from './index.html';
import adminPage from './admin.html';

// 去掉容易混淆的字符（I/O/0/1），方便手抄分享码
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LEN = 6;
const KEY_PREFIX = 'share:';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Share-Code, X-Admin-Token, X-Access-Code',
};

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...headers,
    },
  });
}

function clientIp(request) {
  return (
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    request.cf?.clientIp ||
    ''
  );
}

function ipToLong(ip) {
  const parts = String(ip).trim().split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    const v = Number(p);
    if (!Number.isInteger(v) || v < 0 || v > 255) return null;
    n = (n << 8) + v;
  }
  return n >>> 0;
}

function matchIp(ip, entry) {
  entry = String(entry).trim();
  if (!entry) return false;
  if (!entry.includes('/')) return ip === entry;
  const [base, bitsRaw] = entry.split('/');
  const bits = Number(bitsRaw);
  const a = ipToLong(ip);
  const b = ipToLong(base);
  if (a === null || b === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (a & mask) === (b & mask);
}

// 局域网私有地址天然视为本地，免提取码
function isPrivateIp(ip) {
  return (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    /^10\./.test(ip) ||
    /^192\.168\./.test(ip) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    /^169\.254\./.test(ip)
  );
}

function isTrusted(ip, list) {
  if (!ip) return false;
  if (isPrivateIp(ip)) return true;
  if (!list) return false;
  return String(list)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .some((entry) => matchIp(ip, entry));
}

function cookieValue(request, name) {
  const raw = request.headers.get('Cookie') || '';
  const hit = raw.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + '='));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : '';
}

function getShareCode(request) {
  return (
    request.headers.get('X-Share-Code') ||
    request.headers.get('X-Access-Code') ||
    cookieValue(request, 'beam_code') ||
    new URL(request.url).searchParams.get('k') ||
    ''
  );
}

// 每条分享自带提取码；局域网/信任 IP 免输，外部必须匹配
function shareUnlocked(request, env, rec) {
  if (!rec.accessCode) return true;
  if (isTrusted(clientIp(request), env.TRUSTED_IPS)) return true;
  return getShareCode(request) === rec.accessCode;
}

// ---------- 管理后台 ----------
const ADMIN_COOKIE = 'beam_admin';
const ADMIN_MESSAGE = 'beam-admin-v1';

function base64Url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function adminToken(password) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ADMIN_MESSAGE));
  return base64Url(new Uint8Array(sig));
}

async function adminOk(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const provided = cookieValue(request, ADMIN_COOKIE) || request.headers.get('X-Admin-Token') || '';
  return Boolean(provided) && provided === (await adminToken(env.ADMIN_PASSWORD));
}

async function allShareKeys(env) {
  const keys = [];
  let cursor = null;
  do {
    const result = await env.BEAM_KV.list({ prefix: KEY_PREFIX, limit: 1000, cursor });
    keys.push(...result.keys.map((k) => k.name));
    cursor = result.list_complete ? null : result.cursor;
  } while (cursor);
  return keys;
}

async function adminList(env, url) {
  const limit = Math.min(Number(url.searchParams.get('limit')) || 50, 200);
  const keys = await allShareKeys(env);
  const items = [];
  for (const key of keys.slice(0, limit)) {
    const rec = await getShare(key.slice(KEY_PREFIX.length), env);
    if (!rec) continue;
    items.push({
      code: key.slice(KEY_PREFIX.length),
      type: rec.type,
      name: rec.name,
      mime: rec.mime,
      size: rec.size,
      createdAt: rec.createdAt,
      expiresAt: rec.expiresAt,
      accessCode: rec.accessCode || '',
      text: rec.type === 'text' ? rec.content : null,
    });
  }
  items.sort((a, b) => b.createdAt - a.createdAt);
  return json({ ok: true, total: keys.length, items });
}

async function adminClear(env) {
  const keys = await allShareKeys(env);
  for (const key of keys) await env.BEAM_KV.delete(key);
  return json({ ok: true, deleted: keys.length });
}

function normalizeCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
}

function genCode() {
  const bytes = new Uint8Array(CODE_LEN);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

function genAccessCode() {
  return String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function safeFilename(name) {
  return String(name || 'download').replace(/[\r\n"]/g, '_').slice(0, 120);
}

function rawShareResponse(rec, url) {
  if (rec.type === 'text') {
    return new Response(rec.content, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const bytes = b64ToBytes(rec.content);
  const inline = rec.type === 'image' && url.searchParams.get('inline') !== '0';
  return new Response(bytes, {
    headers: {
      'Content-Type': rec.mime || 'application/octet-stream',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(safeFilename(rec.name))}`,
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function ttlOf(body, env) {
  const raw = body?.ttl ?? env.DEFAULT_TTL ?? 604800;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return Number(env.DEFAULT_TTL || 604800);
  return Math.floor(n);
}

async function createShare(request, env, origin) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: '无效的请求数据' }, 400);
  }

  const type = ['text', 'file', 'image'].includes(body.type) ? body.type : 'text';
  const maxSize = Number(env.MAX_FILE_SIZE || 8388608);
  let content = '';
  let name = '';
  let mime = '';
  let size = 0;

  if (type === 'text') {
    content = String(body.text ?? '');
    if (!content) return json({ error: '内容不能为空' }, 400);
    size = new TextEncoder().encode(content).length;
  } else {
    content = String(body.data ?? '');
    if (!content) return json({ error: '文件内容为空' }, 400);
    size = Math.floor((content.length * 3) / 4);
    if (size > maxSize) return json({ error: `文件超过 ${Math.round(maxSize / 1048576)}MB 限制` }, 413);
    name = String(body.name || (type === 'image' ? 'image' : 'file'));
    mime = String(body.mime || 'application/octet-stream');
  }

  if (size > maxSize) return json({ error: `内容超过 ${Math.round(maxSize / 1048576)}MB 限制` }, 413);

  const ttl = ttlOf(body, env);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code = genCode();
    if (!(await env.BEAM_KV.get(KEY_PREFIX + code))) break;
  }

  const now = Date.now();
  const record = {
    v: 1,
    type,
    name,
    mime,
    size,
    content,
    createdAt: now,
    expiresAt: ttl > 0 ? now + ttl * 1000 : null,
    accessCode: genAccessCode(),
  };
  const options = ttl > 0 ? { expirationTtl: ttl } : {};
  await env.BEAM_KV.put(KEY_PREFIX + code, JSON.stringify(record), options);

  return json({
    ok: true,
    code,
    type,
    url: `${origin}/?c=${code}`,
    directUrl: type === 'text' ? null : `${origin}/d/${code}`,
    accessCode: record.accessCode,
    expiresAt: record.expiresAt,
  });
}

async function getShare(code, env) {
  const raw = await env.BEAM_KV.get(KEY_PREFIX + code);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function listShares(request, env) {
  if (!isTrusted(clientIp(request), env.TRUSTED_IPS)) {
    return json({ error: '仅本地设备可查看最近分享' }, 403);
  }
  const limit = Math.min(Number(new URL(request.url).searchParams.get('limit')) || 20, 100);
  const result = await env.BEAM_KV.list({ prefix: KEY_PREFIX, limit });
  const items = [];
  for (const key of result.keys) {
    const rec = await getShare(key.name.slice(KEY_PREFIX.length), env);
    if (!rec) continue;
    items.push({
      code: key.name.slice(KEY_PREFIX.length),
      type: rec.type,
      name: rec.name,
      size: rec.size,
      createdAt: rec.createdAt,
      expiresAt: rec.expiresAt,
      accessCode: rec.accessCode || '',
    });
  }
  items.sort((a, b) => b.createdAt - a.createdAt);
  return json({ ok: true, items });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (path === '/' || path === '/index.html') {
      return new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (path === '/api/config' && method === 'GET') {
      return json({
        trusted: isTrusted(clientIp(request), env.TRUSTED_IPS),
        ip: clientIp(request),
        maxFileSize: Number(env.MAX_FILE_SIZE || 8388608),
        defaultTtl: Number(env.DEFAULT_TTL || 604800),
        codeLength: 4,
      });
    }

    if (path === '/api/myip' && method === 'GET') {
      return json({ ip: clientIp(request) });
    }

    if (path === '/admin' || path === '/admin/') {
      return new Response(adminPage, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    if (path === '/admin/login' && method === 'POST') {
      if (!env.ADMIN_PASSWORD) return json({ error: '未配置 ADMIN_PASSWORD' }, 500);
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: '无效的请求数据' }, 400);
      }
      if (String(body.password ?? '') !== env.ADMIN_PASSWORD) {
        return json({ error: '密码错误' }, 401);
      }
      const token = await adminToken(env.ADMIN_PASSWORD);
      return json(
        { ok: true },
        200,
        {
          'Set-Cookie': `${ADMIN_COOKIE}=${token}; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=2592000`,
        }
      );
    }

    if (path.startsWith('/admin/')) {
      if (!(await adminOk(request, env))) return json({ error: '需要管理员密码' }, 401);

      if (path === '/admin/api/list' && method === 'GET') {
        return adminList(env, url);
      }

      if (path === '/admin/api/clear' && method === 'POST') {
        return adminClear(env);
      }

      if (path.startsWith('/admin/api/get/') && method === 'GET') {
        const code = normalizeCode(path.slice('/admin/api/get/'.length));
        const rec = await getShare(code, env);
        if (!rec) return json({ error: '分享码不存在或已过期' }, 404);
        return json({ ok: true, code, ...rec });
      }

      if (path.startsWith('/admin/d/') && method === 'GET') {
        const code = normalizeCode(path.slice('/admin/d/'.length));
        const rec = await getShare(code, env);
        if (!rec) return new Response('分享码不存在或已过期', { status: 404 });
        return rawShareResponse(rec, url);
      }

      if (path.startsWith('/admin/api/delete/') && (method === 'POST' || method === 'DELETE')) {
        const code = normalizeCode(path.slice('/admin/api/delete/'.length));
        await env.BEAM_KV.delete(KEY_PREFIX + code);
        return json({ ok: true });
      }

      return new Response('Not found', { status: 404 });
    }

    if (path === '/api/create' && method === 'POST') {
      return createShare(request, env, url.origin);
    }

    if (path.startsWith('/api/get/') && method === 'GET') {
      const code = normalizeCode(path.slice('/api/get/'.length));
      const rec = await getShare(code, env);
      if (!rec) return json({ error: '分享码不存在或已过期' }, 404);
      if (!shareUnlocked(request, env, rec)) {
        return json({ error: '需要提取码', needAccessCode: true }, 401);
      }
      return json({
        ok: true,
        code,
        type: rec.type,
        name: rec.name,
        mime: rec.mime,
        size: rec.size,
        content: rec.content,
        createdAt: rec.createdAt,
        expiresAt: rec.expiresAt,
      });
    }

    if (path.startsWith('/d/') && method === 'GET') {
      const code = normalizeCode(path.slice('/d/'.length));
      const rec = await getShare(code, env);
      if (!rec) return new Response('分享码不存在或已过期', { status: 404 });
      if (!shareUnlocked(request, env, rec)) {
        return new Response('需要提取码', { status: 401, headers: CORS_HEADERS });
      }
      return rawShareResponse(rec, url);
    }

    if (path === '/api/list' && method === 'GET') {
      return listShares(request, env);
    }

    if (path.startsWith('/api/delete/') && (method === 'POST' || method === 'DELETE')) {
      const code = normalizeCode(path.slice('/api/delete/'.length));
      await env.BEAM_KV.delete(KEY_PREFIX + code);
      return json({ ok: true });
    }

    return new Response('Not found', { status: 404 });
  },
};
