import { audioService } from '@/services/audioService';
import { musicDB } from '@/services/musicDB';
import { usePlayerCoreStore } from '@/store/modules/playerCore';
import { flushDebouncedStorage } from '@/utils/debouncedStorage';

/**
 * 强制刷新页面：
 * 浏览器默认刷新（location.reload）解决不了“卡在旧缓存、播放失败”的问题——
 * 因为刷新后 pinia 会从 localStorage 恢复旧歌曲与旧直链（playMusicUrl 可能已过期），
 * 解析器还会从 IndexedDB 读取 30 分钟内的歌曲地址缓存（同样可能已过期）。
 * 这里在重载前把这些过期状态清掉，再加时间戳重新加载页面（同时绕开入口 HTML 缓存）。
 * 不会动登录态、收藏、歌单、播放历史、界面设置。
 */

// 刷新时清理的 IndexedDB 缓存表：歌曲地址缓存 / 失败缓存 / 接口缓存
const CACHE_STORES = ['music_url_cache', 'music_failed_cache', 'api_cache'] as const;

async function clearIndexedCaches(): Promise<void> {
  for (const storeName of CACHE_STORES) {
    try {
      const rows: any[] = (await musicDB.getAllData(storeName)) || [];
      for (const row of rows) {
        const key = row?.id ?? row?.key;
        if (key !== undefined) await musicDB.deleteData(storeName, key);
      }
    } catch (error) {
      console.warn(`[hardRefresh] 清理缓存表 ${storeName} 失败:`, error);
    }
  }
}

function clearPersistedPlayState(): void {
  try {
    const core = usePlayerCoreStore();
    // 只清掉已过期的直链与播放标记，保留当前歌曲信息（刷新后点播放会重新解析新的地址）
    core.playMusicUrl = '';
    core.isPlay = false;
    core.play = false;
    // 立即把变更落盘到 localStorage，避免 beforeunload 触发不及时
    flushDebouncedStorage();
  } catch (error) {
    console.warn('[hardRefresh] 重置播放状态失败:', error);
  }
}

export async function hardRefresh(): Promise<void> {
  try {
    audioService.stop();
  } catch {
    /* ignore */
  }

  clearPersistedPlayState();
  await clearIndexedCaches();

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('_r', Date.now().toString());
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
}
