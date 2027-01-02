import { createDiscreteApi } from 'naive-ui';
import { defineStore } from 'pinia';
import { ref } from 'vue';

import i18n from '@/../i18n/renderer';
import { getRandomSongs } from '@/api/shuffle';
import type { SongResult } from '@/types/music';

export type ShuffleKind = 'favorite' | 'random';

// 延迟初始化 message，避免 chunk 循环依赖导致 TDZ 错误
let _message: ReturnType<typeof createDiscreteApi>['message'] | null = null;
const getMessage = () => {
  if (!_message) _message = createDiscreteApi(['message']).message;
  return _message;
};

const FAVORITE_BATCH_SIZE = 30;
const RANDOM_BATCH_SIZE = 30;
const RANDOM_RECENT_LIMIT = 150;
// 酷我外源歌曲的伪 id 区间（990000000000+），不在网易云曲库内
const EXTERNAL_ID_BASE = 990000000000;

const normalizeSong = (s: any): SongResult => {
  const al = s.al || s.album || {};
  const ar = s.ar || s.artists || [];
  return {
    ...s,
    ar,
    artists: ar,
    al,
    album: al,
    dt: s.dt || s.duration || 0,
    picUrl: al?.picUrl || s.picUrl || '',
    source: s.source || 'netease',
    playLoading: false
  } as SongResult;
};

const shuffleArray = <T>(arr: T[]): T[] => {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * 刷歌模式 Store
 * - favorite：从收藏歌曲里随机抽取，一轮内不重复，播完自动换下一批
 * - random：从全曲库随机抽取（服务端 /random/songs），播完自动换下一批
 * 队列由 playlist store 持有，播到队尾时回调 nextBatch 续上。
 */
export const useShuffleModeStore = defineStore('shuffleMode', () => {
  const isShufflePlaying = ref(false);
  const shuffleKind = ref<ShuffleKind | null>(null);
  const pendingKind = ref<ShuffleKind | null>(null);
  const pickerVisible = ref(false);

  // 收藏刷歌：本轮已经抽过的收藏 id（全部轮完后清空重新开始）
  let favoriteCyclePlayed = new Set<string>();
  // 随机刷歌：最近抽过的 id，请求新一批时带给服务端排除，减少重复
  let randomRecentIds: string[] = [];
  let refilling = false;
  // 启动/切换刷歌的运行令牌：停止或重新开始后，旧异步流程的结果直接丢弃
  let runToken = 0;

  const rememberRandomIds = (ids: string[]) => {
    randomRecentIds = [...randomRecentIds, ...ids];
    if (randomRecentIds.length > RANDOM_RECENT_LIMIT) {
      randomRecentIds = randomRecentIds.slice(-RANDOM_RECENT_LIMIT);
    }
  };

  const buildFavoriteBatch = async (): Promise<SongResult[]> => {
    const { useFavoriteStore } = await import('./favorite');
    const { useUserStore } = await import('./user');
    const { getMusicDetail } = await import('@/api/music');
    const favStore = useFavoriteStore();
    const userStore = useUserStore();

    // 已登录时先合并一次云端收藏，失败则直接用本地收藏
    try {
      if (userStore.user?.userId) {
        await favStore.initializeFavoriteList();
      }
    } catch (err) {
      console.warn('[shuffle] 同步收藏列表失败，使用本地收藏:', err);
    }

    const allIds = Array.from(
      new Set(
        favStore.favoriteList.filter(
          (id): id is number =>
            typeof id === 'number' && Number.isFinite(id) && id > 0 && id < EXTERNAL_ID_BASE
        )
      )
    );
    if (!allIds.length) return [];

    let candidates = allIds.filter((id) => !favoriteCyclePlayed.has(String(id)));
    if (!candidates.length) {
      // 收藏全部轮过一遍，重置本轮记录
      favoriteCyclePlayed = new Set();
      candidates = allIds;
    }

    const pickedIds = shuffleArray(candidates).slice(0, FAVORITE_BATCH_SIZE);

    let songs: SongResult[] = [];
    try {
      const res = await getMusicDetail(pickedIds);
      const raw = res?.data?.songs || (res as any)?.songs || [];
      const byId = new Map<string, any>();
      for (const s of raw) {
        if (s?.id) byId.set(String(s.id), s);
      }
      // 保持随机抽样顺序
      songs = pickedIds
        .map((id) => byId.get(String(id)))
        .filter(Boolean)
        .map((s) => normalizeSong(s))
        .filter((s) => !!s.id && !!s.name);
    } catch (err) {
      console.warn('[shuffle] 获取收藏歌曲详情失败:', err);
    }

    for (const s of songs) favoriteCyclePlayed.add(String(s.id));
    return songs;
  };

  const buildRandomBatch = async (): Promise<SongResult[]> => {
    try {
      const res = await getRandomSongs(RANDOM_BATCH_SIZE, randomRecentIds);
      const list = res?.data?.songs || (res as any)?.songs || [];
      const songs = list
        .map((s: any) => normalizeSong(s))
        .filter((s: SongResult) => !!s.id && !!s.name && (s.dt || 0) >= 20000);
      rememberRandomIds(songs.map((s: SongResult) => String(s.id)));
      return shuffleArray(songs);
    } catch (err) {
      console.warn('[shuffle] 获取随机歌曲失败:', err);
      return [];
    }
  };

  const buildBatch = (kind: ShuffleKind) =>
    kind === 'favorite' ? buildFavoriteBatch() : buildRandomBatch();

  const openPicker = () => {
    pickerVisible.value = true;
  };

  /** 开启刷歌（同模式再次触发则停止） */
  const toggleShuffle = async (kind: ShuffleKind) => {
    if (isShufflePlaying.value && shuffleKind.value === kind) {
      stopShuffle(true);
      return;
    }
    await startShuffle(kind);
  };

  const startShuffle = async (kind: ShuffleKind) => {
    if (pendingKind.value) return;
    const t = i18n.global.t;
    const token = ++runToken;
    pendingKind.value = kind;
    try {
      if (kind === 'favorite') favoriteCyclePlayed = new Set();
      else randomRecentIds = [];

      const songs = await buildBatch(kind);
      if (token !== runToken) return;
      if (!songs.length) {
        getMessage().warning(
          kind === 'favorite' ? t('comp.shuffle.noFavorites') : t('comp.shuffle.randomEmpty')
        );
        return;
      }

      const { usePlaylistStore } = await import('./playlist');
      const { useIntelligenceModeStore } = await import('./intelligenceMode');
      if (token !== runToken) return;
      const playlistStore = usePlaylistStore();
      const intelligenceStore = useIntelligenceModeStore();

      // 刷歌与心动模式互斥
      if (intelligenceStore.isIntelligenceMode) {
        intelligenceStore.clearIntelligenceMode(true);
      }
      if (playlistStore.playMode === 3) playlistStore.playMode = 0;

      isShufflePlaying.value = true;
      shuffleKind.value = kind;
      pickerVisible.value = false;
      // 歌单已拿到，后续起播可能较慢（解灰/匹配），提前解除按钮 loading 方便用户继续操作
      pendingKind.value = null;
      getMessage().success(
        kind === 'favorite' ? t('comp.shuffle.startedFavorite') : t('comp.shuffle.startedRandom')
      );
      await playlistStore.startShuffleList(songs);
    } finally {
      if (token === runToken) pendingKind.value = null;
    }
  };

  /** 当前一批播完：拉取下一批并继续播放（由 playlist store 在队尾调用） */
  const nextBatch = async (): Promise<boolean> => {
    if (!isShufflePlaying.value || !shuffleKind.value) return false;
    if (refilling) return true;
    refilling = true;
    const kind = shuffleKind.value;
    try {
      const songs = await buildBatch(kind);
      if (!songs.length) return false;
      const { usePlaylistStore } = await import('./playlist');
      if (!isShufflePlaying.value || shuffleKind.value !== kind) return false;
      await usePlaylistStore().startShuffleList(songs);
      return true;
    } catch (err) {
      console.warn('[shuffle] 续批失败:', err);
      return false;
    } finally {
      refilling = false;
    }
  };

  /** 停止刷歌（只退出刷歌模式，不打断当前正在播放的歌） */
  const stopShuffle = (notify: boolean = true) => {
    const wasActive = isShufflePlaying.value || shuffleKind.value !== null;
    runToken++;
    pendingKind.value = null;
    isShufflePlaying.value = false;
    shuffleKind.value = null;
    favoriteCyclePlayed = new Set();
    randomRecentIds = [];
    if (notify && wasActive) {
      getMessage().info(i18n.global.t('comp.shuffle.stopped'));
    }
  };

  return {
    isShufflePlaying,
    shuffleKind,
    pendingKind,
    pickerVisible,
    openPicker,
    toggleShuffle,
    startShuffle,
    nextBatch,
    stopShuffle
  };
});
