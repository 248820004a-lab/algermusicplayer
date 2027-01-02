<template>
  <n-modal
    v-model:show="shuffleStore.pickerVisible"
    preset="card"
    :bordered="false"
    :segmented="false"
    :auto-focus="false"
    :mask-closable="true"
    :style="{ width: 'min(92vw, 420px)', borderRadius: '22px', overflow: 'hidden' }"
    :content-style="{ padding: '4px 18px 18px' }"
    :header-style="{ padding: '18px 18px 4px' }"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-xl text-primary"
        >
          <i class="ri-shuffle-line" />
        </div>
        <div class="min-w-0">
          <h3 class="text-base font-bold text-neutral-900 dark:text-white">
            {{ t('comp.shuffle.title') }}
          </h3>
          <p class="mt-0.5 text-xs text-neutral-400">{{ t('comp.shuffle.subtitle') }}</p>
        </div>
      </div>
    </template>

    <div class="space-y-3">
      <button
        v-for="option in options"
        :key="option.kind"
        type="button"
        class="shuffle-option flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200"
        :class="[
          isActive(option.kind)
            ? 'shuffle-option--active border-primary/60 bg-primary/5'
            : 'border-neutral-200/70 bg-neutral-50/70 hover:border-primary/40 hover:bg-neutral-100/80 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]',
          shuffleStore.pendingKind ? 'cursor-not-allowed opacity-70' : 'active:scale-[0.985]'
        ]"
        :disabled="!!shuffleStore.pendingKind"
        @click="handlePick(option.kind)"
      >
        <div
          class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl text-xl text-white shadow-sm"
          :style="{ background: option.gradient }"
        >
          <i :class="option.icon" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="text-[15px] font-semibold text-neutral-900 dark:text-white">
              {{ t(option.titleKey) }}
            </span>
            <span
              v-if="isActive(option.kind)"
              class="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary"
            >
              {{ t('comp.shuffle.active') }}
            </span>
          </div>
          <p class="mt-0.5 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            {{ t(option.descKey) }}
          </p>
          <p v-if="option.kind === 'favorite'" class="mt-1 text-[11px] text-neutral-400">
            {{ t('comp.shuffle.favoriteCount', { count: favoriteCount }) }}
          </p>
        </div>
        <n-spin v-if="shuffleStore.pendingKind === option.kind" :size="16" />
        <i
          v-else
          class="text-xl"
          :class="
            isActive(option.kind)
              ? 'ri-stop-circle-line text-primary'
              : 'ri-arrow-right-s-line text-neutral-300 dark:text-neutral-600'
          "
        />
      </button>

      <div
        v-if="shuffleStore.isShufflePlaying"
        class="flex items-center justify-center gap-3 pt-1 text-xs text-neutral-400"
      >
        <span>{{ shuffleStore.shuffleKind === 'favorite' ? t('comp.shuffle.currentFavorite') : t('comp.shuffle.currentRandom') }}</span>
        <button
          type="button"
          class="font-medium text-neutral-500 underline-offset-2 hover:text-red-500 hover:underline dark:text-neutral-300"
          @click="shuffleStore.stopShuffle(true)"
        >
          {{ t('comp.shuffle.stop') }}
        </button>
      </div>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useFavoriteStore } from '@/store/modules/favorite';
import { useShuffleModeStore, type ShuffleKind } from '@/store/modules/shuffleMode';

defineOptions({
  name: 'ShuffleModeModal'
});

const { t } = useI18n();
const shuffleStore = useShuffleModeStore();
const favoriteStore = useFavoriteStore();

const EXTERNAL_ID_BASE = 990000000000;

const favoriteCount = computed(
  () =>
    favoriteStore.favoriteList.filter(
      (id) => typeof id === 'number' && id > 0 && id < EXTERNAL_ID_BASE
    ).length
);

const options: Array<{
  kind: ShuffleKind;
  icon: string;
  gradient: string;
  titleKey: string;
  descKey: string;
}> = [
  {
    kind: 'favorite',
    icon: 'ri-heart-3-fill',
    gradient: 'linear-gradient(135deg, #fb7185 0%, #f43f5e 100%)',
    titleKey: 'comp.shuffle.favoriteTitle',
    descKey: 'comp.shuffle.favoriteDesc'
  },
  {
    kind: 'random',
    icon: 'ri-shuffle-fill',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
    titleKey: 'comp.shuffle.randomTitle',
    descKey: 'comp.shuffle.randomDesc'
  }
];

const isActive = (kind: ShuffleKind) =>
  shuffleStore.isShufflePlaying && shuffleStore.shuffleKind === kind;

const handlePick = (kind: ShuffleKind) => {
  if (shuffleStore.pendingKind) return;
  void shuffleStore.toggleShuffle(kind);
};
</script>

<style scoped>
.shuffle-option {
  outline: none;
  -webkit-tap-highlight-color: transparent;
}
</style>
