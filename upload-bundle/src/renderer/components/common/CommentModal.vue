<template>
  <Teleport to="body">
    <Transition name="comment-fade">
      <div
        v-if="state.visible && target"
        class="comment-modal-root fixed inset-0 z-[999999] flex items-end justify-center md:items-center"
      >
        <!-- 遮罩 -->
        <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="close"></div>

        <!-- 面板：手机底部弹出，桌面居中卡片 -->
        <div
          class="comment-panel relative z-10 flex w-full flex-col overflow-hidden bg-white shadow-2xl dark:bg-[#1c1c1e] rounded-t-2xl md:rounded-2xl md:max-w-[560px] max-h-[86vh] md:max-h-[78vh]"
        >
          <!-- 头部：歌曲信息 -->
          <div
            class="flex shrink-0 items-center gap-3 border-b border-gray-100 px-4 pb-3 pt-4 dark:border-white/10 md:px-5"
          >
            <img
              v-if="coverUrl"
              :src="coverUrl"
              class="h-11 w-11 shrink-0 rounded-xl object-cover"
              alt=""
            />
            <div class="min-w-0 flex-1">
              <div class="truncate text-[15px] font-semibold text-gray-900 dark:text-white">
                {{ target.name || t('comment.title') }}
              </div>
              <div class="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                <template v-if="target.artistNames">{{ target.artistNames }} · </template
                >{{ t('comment.total', { total: totalText }) }}
              </div>
            </div>
            <button
              class="-mr-1 shrink-0 rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100 dark:hover:bg-white/10"
              :aria-label="t('comment.close')"
              @click="close"
            >
              <i class="ri-close-line text-xl"></i>
            </button>
          </div>

          <!-- 评论列表 -->
          <div
            ref="listRef"
            class="comment-list flex-1 overflow-y-auto overscroll-contain px-4 py-3 md:px-5"
          >
            <!-- 首屏加载骨架 -->
            <div v-if="loading && !hasAnyComment" class="space-y-5 py-3">
              <div v-for="i in 4" :key="i" class="flex animate-pulse gap-3">
                <div class="h-9 w-9 shrink-0 rounded-full bg-gray-200 dark:bg-white/10"></div>
                <div class="flex-1 space-y-2">
                  <div class="h-3 w-24 rounded bg-gray-200 dark:bg-white/10"></div>
                  <div class="h-3 w-full rounded bg-gray-200 dark:bg-white/10"></div>
                  <div class="h-3 w-2/3 rounded bg-gray-200 dark:bg-white/10"></div>
                </div>
              </div>
            </div>

            <!-- 加载失败 -->
            <div
              v-else-if="error && !hasAnyComment"
              class="flex flex-col items-center justify-center py-14 text-gray-400 dark:text-gray-500"
            >
              <i class="ri-wifi-off-line mb-2 text-3xl"></i>
              <p class="text-sm">{{ t('comment.loadFailed') }}</p>
              <button
                class="mt-3 rounded-full bg-gray-100 px-4 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-200 dark:bg-white/10 dark:text-gray-200 dark:hover:bg-white/20"
                @click="reload"
              >
                {{ t('comment.retry') }}
              </button>
            </div>

            <template v-else>
              <template v-for="section in sections" :key="section.key">
                <div class="comment-section-label">{{ section.label }}</div>
                <div
                  v-for="(comment, index) in section.items"
                  :key="`${section.key}-${comment.commentId || index}`"
                  class="comment-item"
                >
                  <img
                    :src="avatarUrl(comment.user?.avatarUrl)"
                    class="h-9 w-9 shrink-0 rounded-full bg-gray-100 object-cover dark:bg-white/10"
                    loading="lazy"
                    alt=""
                  />
                  <div class="min-w-0 flex-1">
                    <div
                      class="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"
                    >
                      <span class="max-w-[70%] truncate">{{ comment.user?.nickname }}</span>
                      <span v-if="comment.ipLocation?.location" class="shrink-0 truncate">
                        {{ comment.ipLocation.location }}
                      </span>
                    </div>
                    <p
                      class="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800 dark:text-gray-200"
                    >
                      {{ comment.content }}
                    </p>
                    <!-- 楼中楼回复（只读展示） -->
                    <div
                      v-if="comment.beReplied?.length"
                      class="mt-1.5 space-y-0.5 break-words rounded-lg bg-gray-50 px-2.5 py-2 text-xs leading-relaxed text-gray-500 dark:bg-white/5 dark:text-gray-400"
                    >
                      <div v-for="(replied, ri) in comment.beReplied" :key="ri">
                        <span class="text-gray-600 dark:text-gray-300">
                          @{{ replied.user?.nickname }}：
                        </span>
                        <span>{{ replied.content }}</span>
                      </div>
                    </div>
                    <div
                      class="mt-1.5 flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500"
                    >
                      <span>{{ formatTime(comment.time) }}</span>
                      <span v-if="Number(comment.likedCount) > 0" class="flex items-center gap-1">
                        <i class="ri-thumb-up-line"></i>
                        {{ formatCount(comment.likedCount) }}
                      </span>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 空状态 -->
              <div
                v-if="!loading && !hasAnyComment"
                class="flex flex-col items-center justify-center py-14 text-gray-400 dark:text-gray-500"
              >
                <i class="ri-chat-3-line mb-3 text-4xl opacity-60"></i>
                <p class="text-sm">{{ t('comment.empty') }}</p>
              </div>

              <!-- 加载更多 -->
              <div v-if="hasMore" class="flex justify-center pb-1 pt-3">
                <button
                  class="rounded-full bg-gray-100 px-5 py-1.5 text-sm text-gray-600 transition-colors hover:bg-gray-200 disabled:opacity-50 dark:bg-white/10 dark:text-gray-200 dark:hover:bg-white/20"
                  :disabled="loading"
                  @click="loadMore"
                >
                  {{ loading ? t('comment.loading') : t('comment.loadMore') }}
                </button>
              </div>
              <div
                v-else-if="hasAnyComment"
                class="pb-1 pt-3 text-center text-xs text-gray-400 dark:text-gray-500"
              >
                {{ t('comment.noMore') }}
              </div>
            </template>
          </div>

          <!-- 底部提示：只读 -->
          <div
            class="shrink-0 border-t border-gray-100 bg-gray-50/60 px-4 py-2.5 text-center text-[11px] text-gray-400 dark:border-white/10 dark:bg-white/5 dark:text-gray-500"
          >
            {{ t('comment.readOnly') }}
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { getSongComments } from '@/api/comment';
import { useCommentModal } from '@/hooks/useCommentModal';
import { getImgUrl } from '@/utils';

const PAGE_SIZE = 20;

const { t } = useI18n();
const { commentModalState: state } = useCommentModal();

const target = computed(() => state.target);

const hotComments = ref<any[]>([]);
const comments = ref<any[]>([]);
const total = ref(0);
const loading = ref(false);
const error = ref(false);
const listRef = ref<HTMLElement | null>(null);

// 防止切换歌曲时旧请求覆盖新结果
let requestSeq = 0;

// 同一首歌短时间重复打开不重复请求
const cache = new Map<string, { hot: any[]; list: any[]; total: number }>();

const toHttps = (url: string) => (url.startsWith('http://') ? 'https://' + url.slice(7) : url);

const coverUrl = computed(() => {
  const pic = target.value?.picUrl;
  return pic ? getImgUrl(toHttps(pic), '100y100') : '';
});

const avatarUrl = (url?: string) => {
  if (!url) return '';
  return getImgUrl(toHttps(url), '80y80');
};

// 评论数文案（12345 -> 12,345）
const totalText = computed(() => {
  const n = Number(total.value || 0);
  try {
    return n.toLocaleString();
  } catch {
    return String(n);
  }
});

const formatCount = (count: number | string) => {
  const n = Number(count || 0);
  try {
    return n.toLocaleString();
  } catch {
    return String(n);
  }
};

const formatTime = (time: number | string) => {
  if (!time) return '';
  const date = new Date(Number(time));
  if (Number.isNaN(date.getTime())) return '';
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const hasAnyComment = computed(() => hotComments.value.length > 0 || comments.value.length > 0);
const hasMore = computed(() => comments.value.length < Number(total.value || 0));

// 分组：精彩评论 + 最新评论
const sections = computed(() => {
  const list: Array<{ key: string; label: string; items: any[] }> = [];
  if (hotComments.value.length) {
    list.push({ key: 'hot', label: t('comment.hot'), items: hotComments.value });
  }
  if (comments.value.length) {
    list.push({
      key: 'latest',
      label: `${t('comment.latest')} (${totalText.value})`,
      items: comments.value
    });
  }
  return list;
});

const fetchPage = async (reset: boolean) => {
  const song = target.value;
  if (!song || loading.value) return;
  if (!reset && !hasMore.value) return;

  const seq = ++requestSeq;
  loading.value = true;
  if (reset) error.value = false;

  try {
    const offset = reset ? 0 : comments.value.length;
    const res = await getSongComments({ id: song.id, limit: PAGE_SIZE, offset });
    if (seq !== requestSeq) return;

    const data = res.data || {};
    if (data.code && data.code !== 200) throw new Error(data.message || 'comment api error');

    if (reset) {
      hotComments.value = Array.isArray(data.hotComments) ? data.hotComments : [];
      comments.value = Array.isArray(data.comments) ? data.comments : [];
      total.value = Number(data.total ?? data.cnum ?? comments.value.length);
    } else {
      const list = Array.isArray(data.comments) ? data.comments : [];
      const seen = new Set(comments.value.map((c) => c.commentId));
      const appended = list.filter((c) => !seen.has(c.commentId));
      comments.value = [...comments.value, ...appended];
      if (data.total != null) total.value = Number(data.total);
      // 没有新数据时停止翻页，避免无效请求
      if (!appended.length) total.value = comments.value.length;
    }

    cache.set(String(song.id), {
      hot: [...hotComments.value],
      list: [...comments.value],
      total: total.value
    });
  } catch (err) {
    if (seq !== requestSeq) return;
    console.warn('加载评论失败:', err);
    if (reset) error.value = true;
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

const loadMore = () => {
  fetchPage(false);
};

const reload = () => {
  error.value = false;
  fetchPage(true);
};

const close = () => {
  state.visible = false;
};

// 打开弹层或切换歌曲时加载评论
watch(
  [() => state.visible, () => target.value?.id],
  async ([visible, id]) => {
    if (!visible || id == null) return;

    // 作废之前未完成的请求
    requestSeq++;
    loading.value = false;
    error.value = false;

    const hit = cache.get(String(id));
    if (hit && hit.list.length) {
      hotComments.value = [...hit.hot];
      comments.value = [...hit.list];
      total.value = hit.total;
    } else {
      hotComments.value = [];
      comments.value = [];
      total.value = 0;
      await fetchPage(true);
    }

    await nextTick();
    if (listRef.value) listRef.value.scrollTop = 0;
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.comment-fade-enter-active,
.comment-fade-leave-active {
  transition: opacity 0.2s ease;
}

.comment-fade-enter-from,
.comment-fade-leave-to {
  opacity: 0;
}

.comment-fade-enter-active .comment-panel,
.comment-fade-leave-active .comment-panel {
  transition: transform 0.25s ease;
}

.comment-fade-enter-from .comment-panel,
.comment-fade-leave-to .comment-panel {
  transform: translateY(16px) scale(0.98);
}

.comment-section-label {
  @apply mb-2 mt-3 text-xs font-medium text-gray-400 first:mt-0 dark:text-gray-500;
}

.comment-item {
  @apply mb-4 flex gap-3 last:mb-1;
}
</style>
