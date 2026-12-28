<template>
  <section v-if="visible" class="external-results">
    <div class="mb-3 flex items-center gap-2">
      <i class="ri-links-line text-primary text-lg" />
      <h3 class="text-base font-semibold text-neutral-900 dark:text-white">
        {{ t('external.title') }}
      </h3>
      <span class="hidden truncate text-xs text-neutral-400 sm:inline dark:text-neutral-500">
        {{ t('external.hint') }}
      </span>
      <button
        v-if="items.length"
        class="ml-auto shrink-0 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
        @click="playAll"
      >
        <i class="ri-play-circle-line mr-0.5" />
        {{ t('external.playAll') }}
      </button>
    </div>

    <!-- 加载中 -->
    <div v-if="loading && !items.length" class="flex items-center gap-3 py-3 text-sm text-neutral-400">
      <div class="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      <span>{{ t('common.loading') }}</span>
    </div>

    <!-- 加载失败 -->
    <div v-else-if="error && !items.length" class="flex items-center gap-3 py-3 text-sm text-neutral-400">
      <span>{{ t('external.loadFailed') }}</span>
      <button class="text-primary hover:underline" @click="load">{{ t('external.retry') }}</button>
    </div>

    <!-- 列表 -->
    <div v-else class="space-y-1">
      <div
        v-for="(item, index) in items"
        :key="item.rid"
        class="ext-row group flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-neutral-100/80 dark:hover:bg-neutral-800/60"
        @click="play(index)"
      >
        <span class="w-5 shrink-0 text-center text-xs tabular-nums text-neutral-400">
          {{ index + 1 }}
        </span>
        <div class="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-800">
          <img
            v-if="item.picUrl"
            :src="item.picUrl"
            class="h-full w-full object-cover"
            loading="lazy"
            alt=""
          />
          <i
            v-else
            class="iconfont icon-music absolute inset-0 flex items-center justify-center text-lg text-neutral-400"
          />
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {{ item.name }}
            <span
              v-if="isCurrent(item)"
              class="ml-1 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-normal text-primary"
            >
              {{ isPlaying ? t('external.playing') : '' }}
            </span>
          </div>
          <div class="truncate text-xs text-neutral-500 dark:text-neutral-400">
            {{ item.artist || '—' }}
            <span v-if="item.album"> · {{ item.album }}</span>
          </div>
        </div>
        <span class="shrink-0 text-xs tabular-nums text-neutral-400">
          {{ formatDuration(item.duration) }}
        </span>
        <button
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 transition-all hover:scale-105 hover:bg-primary hover:text-white active:scale-95 dark:bg-neutral-800 dark:text-neutral-300"
          :aria-label="t('external.playAll')"
          @click.stop="play(index)"
        >
          <i class="iconfont icon-playfill text-sm" />
        </button>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { searchKuwo, type ExternalKuwoSong } from '@/api/externalSource';
import { usePlayerStore } from '@/store/modules/player';
import type { SongResult } from '@/types/music';

const props = defineProps<{
  keyword: string;
}>();

const { t } = useI18n();
const playerStore = usePlayerStore();

const items = ref<ExternalKuwoSong[]>([]);
const loading = ref(false);
const error = ref(false);
let requestSeq = 0;

const visible = computed(() => loading.value || items.value.length > 0);

// 酷我 rid → 数值伪 id（Mo. 99_000_000_000 + MUSIC 数字），与网易云 id 区间不重叠
const KW_ID_BASE = 990000000000;
const toSongId = (rid: string) => {
  const digits = Number(String(rid).replace(/^MUSIC_/, ''));
  return KW_ID_BASE + (Number.isFinite(digits) ? digits : 0);
};

const toSongResult = (item: ExternalKuwoSong): SongResult => {
  const artist = item.artist || '';
  return {
    id: toSongId(item.rid),
    name: item.name,
    picUrl: item.picUrl || '',
    ar: artist ? [{ id: 0, name: artist }] : [],
    artists: artist ? [{ id: 0, name: artist }] : [],
    al: { id: 0, name: item.album || '', picUrl: item.picUrl || '' },
    album: { id: 0, name: item.album || '', picUrl: item.picUrl || '' },
    dt: (item.duration || 0) * 1000,
    duration: (item.duration || 0) * 1000,
    count: 0,
    source: 'kuwo',
    // 稳定代理地址（服务端每次请求重新换酷我直链），可直接作为播放地址
    playMusicUrl: item.playUrl
  } as unknown as SongResult;
};

const isCurrent = (item: ExternalKuwoSong) => Number(playerStore.playMusic?.id) === toSongId(item.rid);
const isPlaying = computed(() => playerStore.play && !!playerStore.playMusic?.id);

const formatDuration = (seconds: number) => {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
};

const load = async () => {
  const kw = (props.keyword || '').trim();
  const seq = ++requestSeq;
  if (!kw) {
    items.value = [];
    loading.value = false;
    error.value = false;
    return;
  }
  loading.value = true;
  error.value = false;
  try {
    const res = await searchKuwo(kw, 10);
    if (seq !== requestSeq) return;
    const songs = res?.data?.result?.songs;
    items.value = Array.isArray(songs) ? songs : [];
  } catch (err) {
    if (seq !== requestSeq) return;
    console.warn('外部音源（酷我）搜索失败:', err);
    items.value = [];
    error.value = true;
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

const play = (index: number) => {
  const list = items.value.map(toSongResult);
  const song = list[index];
  if (!song) return;
  playerStore.prepareSongPlayback(song, list);
  playerStore.setPlay(song);
};

const playAll = () => {
  if (!items.value.length) return;
  const list = items.value.map(toSongResult);
  playerStore.setPlayList(list);
  playerStore.prepareSongPlayback(list[0], list);
  playerStore.setPlay(list[0]);
};

watch(
  () => props.keyword,
  () => {
    items.value = [];
    load();
  },
  { immediate: true }
);
</script>
