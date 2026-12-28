import { isElectron } from '@/utils';
import request from '@/utils/request';

interface IParams {
  keywords: string;
  type: number;
  limit?: number;
  offset?: number;
}
// 关键词覆盖度重排：版本词/限定词同时命中的结果（如「兰亭序 粤语版」里真正带粤语的版本）
// 被网易云的排序埋在后面时把它们顶到最前；没有"全命中"结果时保持原顺序不动。
const reRankCharsRe = /[\s\-_/·.,，。!?！？:：'"“”‘’()（）[\]【】]+/;
const normalize = (v: unknown) => String(v ?? '').toLowerCase().replace(reRankCharsRe, '');

const rankByKeywordCoverage = <T extends Record<string, any>>(songs: T[], keyword: string): T[] => {
  const tokens = String(keyword || '')
    .split(reRankCharsRe)
    .map((t) => normalize(t))
    .filter(Boolean);
  if (tokens.length < 2 || songs.length < 2) return songs;

  const coverage = (song: T) => {
    const hay = normalize(
      [
        song.name,
        song.al?.name,
        song.album?.name,
        ...(song.ar || song.artists || []).map((a: any) => a?.name),
        ...(song.alia || []),
        ...(song.tns || [])
      ]
        .filter(Boolean)
        .join(' ')
    );
    let score = 0;
    for (const tk of tokens) {
      // 「粤语版」也认「粤语」这种少半个字的命中
      if (hay.includes(tk) || (tk.length > 2 && hay.includes(tk.slice(0, -1)))) score++;
    }
    return score;
  };

  const scored = songs.map((song, index) => ({
    song,
    index,
    cover: coverage(song),
    full: coverage(song) >= tokens.length
  }));
  if (!scored.some((x) => x.full)) return songs;
  // 全命中的排最前，组内保持网易云原顺序（稳定排序）
  return scored
    .sort((a, b) => Number(b.full) - Number(a.full) || a.index - b.index)
    .map((x) => x.song);
};

// 搜索内容
export const getSearch = async (params: IParams) => {
  // 版权下架的原唱（如周杰伦的《晴天》）不在网易云搜索索引里，但仍在歌手曲库中：
  // 单曲搜索第一页时，用「歌手名 + 歌名」再向服务端要一份歌手曲库里的同名歌，顶到最前面。
  const wantBackfill = params.type === 1 && (params.offset || 0) === 0 && !!params.keywords?.trim();

  const [res, extraRes] = await Promise.all([
    request.get<any>('/cloudsearch', { params }),
    wantBackfill
      ? request
          .get<any>('/search/artist-songs', {
            params: { keywords: params.keywords, limit: 8 }
          })
          .catch((error) => {
            console.warn('歌手曲库补搜失败:', error);
            return null;
          })
      : Promise.resolve(null)
  ]);

  if (wantBackfill && extraRes) {
    const extraSongs = extraRes?.data?.result?.songs;
    const result = res?.data?.result;
    if (Array.isArray(extraSongs) && extraSongs.length && result) {
      const base: any[] = Array.isArray(result.songs) ? result.songs : [];
      const seen = new Set(base.map((s: any) => s.id));
      const fresh = extraSongs.filter((s: any) => s && s.id && !seen.has(s.id));
      if (fresh.length) {
        const pageSize = params.limit || 30;
        // 第一页是满页时保持总数不变，避免打乱上层「songs.length === pageSize 即还有下一页」的判定
        const merged =
          base.length >= pageSize ? [...fresh, ...base].slice(0, base.length) : [...fresh, ...base];
        result.songs = merged;
        result.songCount = (Number(result.songCount) || base.length) + (merged.length - base.length);
      }
    }
  }

  // 单曲搜索第一页：按关键词覆盖度重排（版本词限定如「粤语版」等，避免被埋到第二页）
  if (wantBackfill && params.keywords) {
    const result = res?.data?.result;
    if (result && Array.isArray(result.songs) && result.songs.length > 1) {
      result.songs = rankByKeywordCoverage(result.songs, params.keywords);
    }
  }

  return res;
};

/**
 * 搜索建议接口返回的数据结构
 */
interface Suggestion {
  keyword: string;
}

interface KugouSuggestionResponse {
  data: Suggestion[];
}

// 搜索建议返回的数据结构（部分字段）
interface NeteaseSuggestResult {
  result?: {
    songs?: Array<{ name: string }>;
    artists?: Array<{ name: string }>;
    albums?: Array<{ name: string }>;
  };
  code?: number;
}

/**
 * 获取搜索建议
 * @param keyword 搜索关键词
 */
export const getSearchSuggestions = async (keyword: string) => {
  console.log('[API] getSearchSuggestions: 开始执行');

  if (!keyword || !keyword.trim()) {
    return Promise.resolve([]);
  }

  console.log(`[API] getSearchSuggestions: 准备请求，关键词: "${keyword}"`);

  try {
    let responseData: KugouSuggestionResponse;
    if (isElectron) {
      console.log('[API] Running in Electron, using IPC proxy.');
      responseData = await window.api.getSearchSuggestions(keyword);
    } else {
      // 非 Electron 环境下，使用接口
      const res = await request.get<NeteaseSuggestResult>('/search/suggest', {
        params: { keywords: keyword }
      });

      const result = res?.data?.result || {};
      const names: string[] = [];
      if (Array.isArray(result.songs)) names.push(...result.songs.map((s) => s.name));
      if (Array.isArray(result.artists)) names.push(...result.artists.map((a) => a.name));
      if (Array.isArray(result.albums)) names.push(...result.albums.map((al) => al.name));

      // 去重并截取前10个
      const unique = Array.from(new Set(names)).slice(0, 10);
      console.log('[API] getSearchSuggestions: 解析成功:', unique);
      return unique;
    }

    if (responseData && Array.isArray(responseData.data)) {
      const suggestions = responseData.data.map((item) => item.keyword).slice(0, 10);
      console.log('[API] getSearchSuggestions: 成功解析建议:', suggestions);
      return suggestions;
    }

    console.warn('[API] getSearchSuggestions: 响应数据格式不正确，返回空数组。');
    return [];
  } catch (error) {
    console.error('[API] getSearchSuggestions: 请求失败，错误信息:', error);
    return [];
  }
};
