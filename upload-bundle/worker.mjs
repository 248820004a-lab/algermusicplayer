// Cloudflare Worker：把站内 /api/* 同源代理到托管的网易云 API（增强版），
// 自动补 sharecode；对读多写少的接口做边缘缓存；上游慢/失败时自动重试一次。

const API_ORIGIN = 'https://netease-music-api-v2.app.workbuddy.host';
const SHARECODE = '6F6ZGMO3GM';

// 单次回源等待上限（毫秒）与最大尝试次数
const UPSTREAM_TIMEOUT_MS = 25000;
const UPSTREAM_MAX_ATTEMPTS = 2;

// 可缓存的匿名只读 GET 接口（带 cookie 参数 / Authorization 的登录态请求一律不缓存）
const CACHE_RULES = [
  { test: /^\/api\/personalized(\/|$)/, ttl: 300 },
  { test: /^\/api\/toplist(\/|$)/, ttl: 600 },
  { test: /^\/api\/playlist\/detail$/, ttl: 300 },
  { test: /^\/api\/song\/detail$/, ttl: 600 },
  { test: /^\/api\/lyric(\/|$)/, ttl: 1800 },
  { test: /^\/api\/album(\/|$)/, ttl: 600 },
  { test: /^\/api\/artist(\/|$)/, ttl: 600 },
  { test: /^\/api\/artists$/, ttl: 600 },
  { test: /^\/api\/search$/, ttl: 120 }
];

// 每次请求都会变的参数，不参与缓存 key
const VOLATILE_PARAMS = new Set(['sharecode', 'timestamp', '_', 't']);

// 取播放地址 / 登录 / 用户数据等接口永远不缓存
const NO_CACHE_PATHS = [/^\/api\/song\/url(\/|$)/, /^\/api\/login(\/|$)/, /^\/api\/user(\/|$)/, /^\/api\/logout(\/|$)/];

function cacheRuleFor(pathname) {
  if (NO_CACHE_PATHS.some((re) => re.test(pathname))) return null;
  return CACHE_RULES.find((rule) => rule.test.test(pathname)) || null;
}

function buildCacheKey(url) {
  const params = [...url.searchParams.entries()]
    .filter(([k]) => !VOLATILE_PARAMS.has(k))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const qs = new URLSearchParams(params).toString();
  return new Request(`https://cache.lixiaonai.internal${url.pathname}${qs ? '?' + qs : ''}`, { method: 'GET' });
}

function buildUpstreamUrl(url) {
  const target = new URL(url.pathname.slice(4) + url.search, API_ORIGIN);
  target.searchParams.set('sharecode', SHARECODE);
  return target.toString();
}

async function fetchUpstream(request, targetUrl) {
  const headers = new Headers();
  for (const name of ['accept', 'content-type', 'authorization', 'range']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const init = { method: request.method, headers, redirect: 'follow' };
  if (!['GET', 'HEAD'].includes(request.method)) {
    init.body = await request.arrayBuffer();
  }

  let lastError;
  for (let attempt = 1; attempt <= UPSTREAM_MAX_ATTEMPTS; attempt++) {
    try {
      const resp = await fetch(targetUrl, { ...init, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
      // 只对 5xx / 网络错误重试；4xx 是业务错误（如 -462 风控），重试无意义
      if (resp.status >= 500 && attempt < UPSTREAM_MAX_ATTEMPTS) {
        await resp.arrayBuffer().catch(() => {});
        continue;
      }
      return resp;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('upstream fetch failed');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      // 其余请求交给静态资源（Workers Assets + SPA fallback）
      return env.ASSETS.fetch(request);
    }

    const rule = request.method === 'GET' ? cacheRuleFor(url.pathname) : null;
    const cacheable = !!(rule && !url.searchParams.has('cookie') && !request.headers.get('authorization'));
    const cache = cacheable && typeof caches !== 'undefined' ? caches.default : null;
    let cacheKey = null;

    if (cache) {
      cacheKey = buildCacheKey(url);
      const hit = await cache.match(cacheKey);
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set('X-WB-Cache', 'HIT');
        return new Response(hit.body, { status: hit.status, headers });
      }
    }

    let upstream;
    try {
      upstream = await fetchUpstream(request, buildUpstreamUrl(url));
    } catch (err) {
      return new Response(JSON.stringify({ code: -1, message: 'upstream timeout' }), {
        status: 504,
        headers: { 'content-type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    const body = await upstream.arrayBuffer();
    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.delete('set-cookie');
    responseHeaders.delete('content-encoding');
    responseHeaders.delete('content-length');
    responseHeaders.set('Cache-Control', 'no-store');

    let cacheThis = false;
    if (cache && upstream.status === 200) {
      try {
        const json = JSON.parse(new TextDecoder().decode(body));
        cacheThis = !!(json && json.code === 200);
      } catch {
        cacheThis = false;
      }
    }
    if (cacheThis) {
      const cacheHeaders = new Headers(responseHeaders);
      cacheHeaders.set('Cache-Control', `public, max-age=${rule.ttl}`);
      const toCache = new Response(body, { status: upstream.status, headers: cacheHeaders });
      ctx.waitUntil(cache.put(cacheKey, toCache).catch(() => {}));
      responseHeaders.set('X-WB-Cache', 'MISS');
    }

    return new Response(body, { status: upstream.status, headers: responseHeaders });
  }
};
