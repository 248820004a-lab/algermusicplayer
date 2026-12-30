import { isElectron } from '@/utils';
import request from '@/utils/request';

interface IParams {
  keywords: string;
  type: number;
  limit?: number;
  offset?: number;
}
// 关键词覆盖度重排（兼容中文不带空格的关键词，如「兰亭序粤语版」）：
// 把关键词和结果文本都去掉标点后切成字符二元组（bigram），按「关键词 bigram 被结果文本覆盖的比例」打分。
// 真正同时包含歌名和版本词的结果（如「兰亭序 (粤语版) 王十三」）得分最高，会被顶到第一页最前面；
// 同分保持网易云原顺序；名字带「片段/试听」的略降权，让完整版排在片段版前面。
// 普通关键词（如「晴天」「周杰伦」）几乎所有结果都拿满同分，顺序保持不变。
const reRankCharsRe = /[\s\-_/·.,，。!?！？:：'"“”‘’()（）[\]【】]+/g;
const normalize = (v: unknown) => String(v ?? '').toLowerCase().replace(reRankCharsRe, '');
const PARTIAL_NAME_RE = /片段|試聽|试听|截取|preview|sample/i;
// 关键词没提到的改版标记：这类「李玉刚-清明上河图(Remix)」上传条目即使关键词覆盖高也要降权，避免顶掉原版
const VARIANT_WORD_RE =
  /(remix|mix|dj|弹鼓|弹跳|热播|运动版|串烧|翻唱|翻自|cover|live|现场|伴奏|纯音乐|钢琴|吉他|二胡|古筝|笛|箫|口哨|铃声|加速|降调|升调|0\.8)/gi;

const keywordBigrams = (text: string) => {
  const set = new Set<string>();
  if (!text) return set;
  if (text.length <= 2) {
    set.add(text);
    return set;
  }
  for (let i = 0; i < text.length - 1; i++) set.add(text.slice(i, i + 2));
  return set;
};

const rankByKeywordCoverage = <T extends Record<string, any>>(songs: T[], keyword: string): T[] => {
  const kw = normalize(keyword);
  if (kw.length < 2 || songs.length < 2) return songs;
  const grams = [...keywordBigrams(kw)];
  if (!grams.length) return songs;

  const kwLower = String(keyword || '').toLowerCase();
  const score = (song: T) => {
    // 每个字段单独归一化，bigram 只在同一字段内匹配：
    // 避免「歌名结尾 + 专辑开头」跨字段拼出关键词里没有的 bigram（例如 pirate 上传把歌手名写进歌名）
    const fields = [
      song.name,
      song.al?.name,
      song.album?.name,
      ...(song.alia || []),
      ...(song.tns || []),
      ...(song.ar || song.artists || []).map((a: any) => a?.name)
    ]
      .map((v) => normalize(v))
      .filter(Boolean);
    let hit = 0;
    for (const g of grams) if (fields.some((f) => f.includes(g))) hit++;
    let s = hit / grams.length;
    if (PARTIAL_NAME_RE.test(String(song.name || ''))) s -= 0.05;
    const nameText = String(song.name || '').toLowerCase();
    const variants = nameText.match(VARIANT_WORD_RE) || [];
    for (const v of new Set(variants.map((x) => x.toLowerCase()))) {
      if (!kwLower.includes(v)) s -= 0.12;
    }
    return s;
  };

  const scored = songs.map((song, index) => ({ song, index, s: score(song) }));
  const best = scored.reduce((max, x) => Math.max(max, x.s), 0);
  const lowest = scored.reduce((min, x) => Math.min(min, x.s), 1);
  // 没有区分度（结果全都拿同样的分）就不重排，避免无意义的抖动
  if (best <= 0.5 || best - lowest < 0.25) return songs;
  // 按得分降序，同分保持网易云原顺序
  return [...scored].sort((a, b) => b.s - a.s || a.index - b.index).map((x) => x.song);
};

// 搜索内容
export const getSearch = async (params: IParams) => {
  // 版权下架的原唱（如周杰伦的《晴天》）不在网易云搜索索引里，但仍在歌手曲库中：
  // 单曲搜索第一页时，用「歌手名 + 歌名」再向服务端要一份歌手曲库里的同名歌，顶到最前面。
  const wantBackfill = params.type === 1 && (params.offset || 0) === 0 && !!params.keywords?.trim();

  const [cloudRes, extraRes] = await Promise.all([
    request.get<any>('/cloudsearch', { params }).catch((error) => {
      console.warn('云搜索失败，尝试用补搜结果兜底:', error);
      return null;
    }),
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
  // 主搜索偶尔会被网易云限流/风控返回空或报错：用补搜结果构造可渲染的结果，避免整页空白
  const res: any = cloudRes || { data: { code: 200, result: { songs: [], songCount: 0 } } };

  // 单曲搜索第一页：先对云搜索原始结果按关键词覆盖度重排（版本词/原唱优先）
  // 注意要在合并补搜结果之前做：歌手曲库/多源召回返回的原唱排在前面，不能再被重排顶掉
  // （如搜「清明上河图 李玉刚」时，云搜索把原版埋在 70 名之后，重排会把网友 Remix 上传顶到原版前）
  if (wantBackfill && params.keywords) {
    const result = res?.data?.result;
    if (result && Array.isArray(result.songs) && result.songs.length > 1) {
      result.songs = rankByKeywordCoverage(result.songs, params.keywords);
    }
  }

  if (wantBackfill && extraRes) {
    const extraSongs = extraRes?.data?.result?.songs;
    if (Array.isArray(extraSongs) && extraSongs.length) {
      if (!res.data) res.data = {};
      if (!res.data.result) res.data.result = { songs: [], songCount: 0 };
      if (!Array.isArray(res.data.result.songs)) res.data.result.songs = [];
      if (res.data.code !== 200) {
        res.data.code = 200;
        delete res.data.message;
      }
      const result = res.data.result;
      const base: any[] = result.songs;
      // 按歌手曲库/多源召回的顺序排在前（原版优先，Live/翻唱/其他版本跟后），
      // 再补上主搜索里剩下的结果；避免只把新出现的 Live 版顶到原版前面
      const baseById = new Map<number, any>();
      for (const s of base) if (s && s.id) baseById.set(Number(s.id), s);
      const extraIds = new Set<number>();
      const ordered: any[] = [];
      for (const ex of extraSongs) {
        if (!ex || !ex.id) continue;
        const id = Number(ex.id);
        if (extraIds.has(id)) continue;
        extraIds.add(id);
        ordered.push(baseById.get(id) || ex);
      }
      for (const s of base) {
        if (!s || !s.id) continue;
        if (extraIds.has(Number(s.id))) continue;
        ordered.push(s);
      }
      const pageSize = params.limit || 30;
      // 第一页是满页时保持总数不变，避免打乱上层「songs.length === pageSize 即还有下一页」的判定
      const merged = base.length >= pageSize ? ordered.slice(0, base.length) : ordered;
      result.songs = merged;
      result.songCount =
        (Number(result.songCount) || base.length) + Math.max(0, merged.length - base.length);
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
