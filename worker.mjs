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

// QQ 音乐搜索（匿名）：Worker 运行在 Cloudflare 边缘，可访问 QQ；后端机房访问 QQ 会被拒。
// 仅用于「发现歌名+歌手」，再交给后端 /search/qq-match 映射回网易云同曲（播放/歌词走现有链路）。
const QQ_SEARCH_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

async function qqDiscover(keywords, limit) {
  try {
    const u =
      'https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=' +
      encodeURIComponent(String(Math.min(Math.max(limit, 5), 10))) +
      '&w=' +
      encodeURIComponent(keywords) +
      '&cr=1&new_json=1';
    const r = await fetch(u, {
      headers: { 'user-agent': QQ_SEARCH_UA, referer: 'https://y.qq.com/' },
      signal: AbortSignal.timeout(6000)
    });
    if (!r.ok) return [];
    const j = await r.json();
    const raw = j && j.data && j.data.song && Array.isArray(j.data.song.list) ? j.data.song.list : [];
    return raw
      .map((s) => ({
        name: String((s && (s.name || s.title)) || '').trim(),
        artist: ((s && s.singer) || [])
          .map((x) => x && x.name)
          .filter(Boolean)
          .join('/'),
        duration: Number(s && s.interval) || 0
      }))
      .filter((s) => s.name && s.artist)
      .slice(0, 6);
  } catch (err) {
    return [];
  }
}

function jsonNoStore(obj) {
  return new Response(JSON.stringify(obj), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

// /api/search/artist-songs：原后端曲库补搜 + QQ 搜索召回，合并去重（QQ 召回项排前）
async function handleArtistSongsWithQq(url) {
  const keywords = (url.searchParams.get('keywords') || '').trim();
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 12, 1), 50);
  const upstreamUrl = buildUpstreamUrl(url);
  const [orig, qqList] = await Promise.all([
    fetch(upstreamUrl, { signal: AbortSignal.timeout(25000) })
      .then((r) => r.json())
      .catch(() => null),
    keywords ? qqDiscover(keywords, limit) : Promise.resolve([])
  ]);
  const baseSongs = Array.isArray(orig && orig.result && orig.result.songs) ? orig.result.songs : [];
  if (!qqList.length) {
    return jsonNoStore({ code: 200, result: { songs: baseSongs, songCount: baseSongs.length } });
  }
  let extra = [];
  try {
    const items = encodeURIComponent(JSON.stringify(qqList));
    const m = await fetch(`${API_ORIGIN}/search/qq-match?items=${items}&sharecode=${SHARECODE}`, {
      signal: AbortSignal.timeout(25000)
    }).then((r) => r.json());
    extra = Array.isArray(m && m.result && m.result.songs) ? m.result.songs : [];
  } catch (err) {
    extra = [];
  }
  const seen = new Set(baseSongs.map((s) => s && s.id));
  const merged = [...extra.filter((s) => s && s.id && !seen.has(s.id)), ...baseSongs];
  return jsonNoStore({
    code: 200,
    result: { songs: merged.slice(0, Math.max(limit, baseSongs.length)), songCount: merged.length }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      // 其余请求交给静态资源（Workers Assets + SPA fallback）
      const assetResponse = await env.ASSETS.fetch(request);
      // Vite 产物带内容哈希，文件名不变即内容不变：允许浏览器/CDN 长期缓存，
      // 复访无需每次都回源到海外边缘（默认 must-revalidate 会多一次跨洋往返）。
      if (url.pathname.startsWith('/assets/') && assetResponse.ok) {
        const headers = new Headers(assetResponse.headers);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        return new Response(assetResponse.body, {
          status: assetResponse.status,
          statusText: assetResponse.statusText,
          headers
        });
      }
      return assetResponse;
    }
    // 搜索召回（酷狗/QQ 发现 + 网易云映射）已由后端 /search/artist-songs 直接完成，
    // 这里不再拦截，统一走后端代理。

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
