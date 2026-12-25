import { useMessage } from 'naive-ui';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { getMusicLrc } from '@/api/music';
import { useDownloadStore } from '@/store/modules/download';
import { getSongUrl } from '@/store/modules/player';
import type { SongResult } from '@/types/music';
import { isElectron } from '@/utils';
import { alignLyricTranslations, parsePlayerLyrics } from '@/utils/lyricUtils';
import { formatTime } from '@/utils/yrcParser';

import type { DownloadSongInfo } from '../../shared/download';

const ipcRenderer = isElectron ? window.electron.ipcRenderer : null;

/**
 * Map a SongResult to the minimal DownloadSongInfo shape required by the download store.
 */
function toDownloadSongInfo(song: SongResult): DownloadSongInfo {
  return {
    id: song.id as number,
    name: song.name,
    picUrl: song.picUrl ?? song.al?.picUrl ?? '',
    ar: (song.ar || song.song?.artists || []).map((a: { name: string }) => ({ name: a.name })),
    al: {
      name: song.al?.name ?? '',
      picUrl: song.al?.picUrl ?? ''
    }
  };
}

/**
 * 取出主进程能直接拉取的 http(s) 直链。
 * getSongUrl 可能返回字符串、带 url 的对象，或解析失败的包装对象（url 缺失/空串）；
 * 这类结果若照常入队，主进程 axios 会立即抛错，任务静默失败（#757）。
 * pluginmedia:// 为本地音源插件的代理直链（主进程携带请求头拉取），同样放行。
 */
function extractDownloadUrl(result: any): string {
  const raw = typeof result === 'string' ? result : (result?.url ?? '');
  return typeof raw === 'string' && /^(https?:|pluginmedia:)\//i.test(raw) ? raw : '';
}

/**
 * 网页版（非 Electron）文件名：`歌名 - 歌手.ext`，去掉文件系统不允许的字符。
 */
function buildWebFilename(song: SongResult, ext: string): string {
  const artistNames =
    (song.ar || song.song?.artists)?.map((a: { name: string }) => a.name).join('、') ||
    '未知艺术家';
  const base = `${song.name || '未知歌曲'} - ${artistNames}`
    .replace(/[\\/:*?"<>|\r\n]/g, '_')
    .trim();
  return `${base || 'music'}.${ext || 'mp3'}`;
}

/**
 * 推断音频扩展名：优先用接口返回的 type（如 mp3 / flac），否则从链接路径猜。
 */
function guessAudioExt(url: string, type?: string): string {
  const t = (type || '').toLowerCase();
  if (t) return t;
  const match = /\.(mp3|flac|m4a|aac|wav|ogg)(?:[?#]|$)/i.exec(url);
  return match ? match[1].toLowerCase() : 'mp3';
}

/**
 * 用临时 <a download> + Blob URL 触发浏览器保存。
 */
function triggerBlobDownload(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // 延迟释放，给浏览器留出读取 Blob 的时间
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
}

/**
 * 网页版保存音频：先尝试 fetch 成 Blob（音源 CDN 允许跨域时可直落文件），
 * 遇到跨域限制/网络失败时退化为在新标签页打开直链，由用户手动保存。
 */
async function saveAudioInBrowser(url: string, filename: string): Promise<'saved' | 'opened'> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 120000);
    let response: Response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        mode: 'cors',
        credentials: 'omit'
      });
    } finally {
      window.clearTimeout(timer);
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    if (!blob.size) throw new Error('empty audio response');
    triggerBlobDownload(blob, filename);
    return 'saved';
  } catch {
    window.open(url, '_blank', 'noopener');
    return 'opened';
  }
}

export const useDownload = () => {
  const { t } = useI18n();
  const message = useMessage();
  const downloadStore = useDownloadStore();
  const isDownloading = ref(false);

  /**
   * 网页版单曲下载：解析直链后用浏览器保存（不进入 Electron 下载队列）。
   */
  const downloadMusicInBrowser = async (song: SongResult) => {
    if (!song || song.id === undefined || song.id === null) return;
    isDownloading.value = true;
    const loadingMessage = message.loading(t('songItem.message.downloading'), { duration: 0 });
    try {
      const musicUrl = (await getSongUrl(song.id as number, song, true)) as any;
      const url = extractDownloadUrl(musicUrl);
      if (!url) {
        throw new Error(t('songItem.message.getUrlFailed'));
      }
      const type = typeof musicUrl === 'string' ? '' : (musicUrl.type ?? '');
      const filename = buildWebFilename(song, guessAudioExt(url, type));

      const result = await saveAudioInBrowser(url, filename);
      if (result === 'saved') {
        message.success(t('songItem.message.webDownloadSuccess'));
      } else {
        message.info(t('songItem.message.webDownloadOpened'));
      }
    } catch (error: any) {
      console.error('Web download error:', error);
      message.error(error?.message || t('songItem.message.downloadFailed'));
    } finally {
      loadingMessage.destroy();
      isDownloading.value = false;
    }
  };

  /**
   * Download a single song.
   * Resolves the URL in the renderer then delegates queuing to the download store.
   */
  const downloadMusic = async (song: SongResult) => {
    if (isDownloading.value) {
      message.warning(t('songItem.message.downloading'));
      return;
    }

    // 网页版没有 Electron 主进程与下载队列，改走浏览器保存
    if (!isElectron) {
      await downloadMusicInBrowser(song);
      return;
    }

    try {
      isDownloading.value = true;

      const musicUrl = (await getSongUrl(song.id as number, song, true)) as any;
      const url = extractDownloadUrl(musicUrl);
      // 拿不到可下载的直链时报错，不能提示"已加入下载队列"：
      // 否则任务入队后立刻在主进程失败，用户看到的是"有提示、无文件、无进度"（#757）
      if (!url) {
        throw new Error(t('songItem.message.getUrlFailed'));
      }
      const type = typeof musicUrl === 'string' ? '' : (musicUrl.type ?? '');
      const songInfo = toDownloadSongInfo(song);

      await downloadStore.addDownload(songInfo, url, type);
      message.success(t('songItem.message.downloadQueued'));
    } catch (error: any) {
      console.error('Download error:', error);
      message.error(error.message || t('songItem.message.downloadFailed'));
    } finally {
      isDownloading.value = false;
    }
  };

  /**
   * Batch download multiple songs.
   *
   * NOTE: This deviates slightly from the original spec (which envisioned JIT URL resolution in
   * the main process via onDownloadRequestUrl). Instead we pre-resolve URLs here in batches of 5
   * to avoid request storms against the local NeteaseCloudMusicApi service (> ~5 concurrent TLS
   * connections can trigger 502s). The trade-off is acceptable: the renderer already has access to
   * getSongUrl and this keeps the main process simpler.
   */
  const batchDownloadMusic = async (songs: SongResult[]) => {
    if (isDownloading.value) {
      message.warning(t('favorite.downloading'));
      return;
    }

    if (songs.length === 0) {
      message.warning(t('favorite.selectSongsFirst'));
      return;
    }

    try {
      isDownloading.value = true;
      message.success(t('favorite.downloading'));

      const BATCH_SIZE = 5;
      const resolvedItems: Array<{ songInfo: DownloadSongInfo; url: string; type: string }> = [];

      // Resolve URLs in batches of 5 to avoid request storms
      for (let i = 0; i < songs.length; i += BATCH_SIZE) {
        const chunk = songs.slice(i, i + BATCH_SIZE);
        const chunkResults = await Promise.all(
          chunk.map(async (song) => {
            try {
              const data = (await getSongUrl(song.id as number, song, true)) as any;
              const url = extractDownloadUrl(data);
              const type = typeof data === 'string' ? '' : (data?.type ?? '');
              if (!url) return null;
              return { songInfo: toDownloadSongInfo(song), url, type };
            } catch (error) {
              console.error(`获取歌曲 ${song.name} 下载链接失败:`, error);
              return null;
            }
          })
        );
        for (const item of chunkResults) {
          if (item) resolvedItems.push(item);
        }
      }

      if (resolvedItems.length > 0) {
        await downloadStore.batchDownload(resolvedItems);
      }
    } catch (error) {
      console.error('下载失败:', error);
      message.destroyAll();
      message.error(t('favorite.downloadFailed'));
    } finally {
      isDownloading.value = false;
    }
  };

  /**
   * Download the lyric (.lrc) for a single song.
   * This is independent of the download system and uses a direct IPC call.
   */
  const downloadLyric = async (song: SongResult) => {
    try {
      const res = await getMusicLrc(song.id as number);
      const lyricData = res?.data;

      if (!lyricData?.lrc?.lyric) {
        message.warning(t('songItem.message.noLyric'));
        return;
      }

      // Build LRC content: keep original lyrics, merge translation if available
      let lrcContent = lyricData.lrc.lyric;
      if (lyricData.tlyric?.lyric) {
        lrcContent = mergeLrcWithTranslation(lyricData.lrc.lyric, lyricData.tlyric.lyric);
      }

      // 与歌曲下载一致：使用设置中的文件名格式模板拼接歌词文件名（#655）
      const nameFormat =
        (ipcRenderer?.sendSync('get-store-value', 'set.downloadNameFormat') as string) ||
        '{songName} - {artistName}';
      const artistNames =
        (song.ar || song.song?.artists)?.map((a: { name: string }) => a.name).join('、') ||
        '未知艺术家';
      const albumName = song.al?.name || '未知专辑';
      const filename = nameFormat
        .replace(/\{songName\}/g, song.name || '')
        .replace(/\{artistName\}/g, artistNames)
        .replace(/\{albumName\}/g, albumName);

      // 网页版没有 Electron 的保存对话框，直接用浏览器保存 .lrc 文件
      if (!isElectron) {
        const safeName = filename.replace(/[\\/:*?"<>|\r\n]/g, '_').trim() || 'lyric';
        triggerBlobDownload(
          new Blob([lrcContent], { type: 'text/plain;charset=utf-8' }),
          `${safeName}.lrc`
        );
        message.success(t('songItem.message.lyricDownloaded'));
        return;
      }

      const result = await ipcRenderer?.invoke('save-lyric-file', { filename, lrcContent });

      if (result?.success) {
        message.success(t('songItem.message.lyricDownloaded'));
      } else {
        message.error(t('songItem.message.lyricDownloadFailed'));
      }
    } catch (error) {
      console.error('Download lyric error:', error);
      message.error(t('songItem.message.lyricDownloadFailed'));
    }
  };

  return {
    isDownloading,
    downloadMusic,
    downloadLyric,
    batchDownloadMusic
  };
};

/**
 * Merge original LRC lyrics and translated LRC lyrics into a single LRC string.
 */
function mergeLrcWithTranslation(originalText: string, translationText: string): string {
  const { lrcArray } = parsePlayerLyrics(originalText);
  alignLyricTranslations(lrcArray, parsePlayerLyrics(translationText).lrcArray);
  const mergedLines: string[] = [];
  lrcArray.forEach((line, index) => {
    const start = line.startTime ?? -1;
    const tag = start < 0 ? '' : `[${formatTime(start)}]`;
    mergedLines.push(`${tag}${line.text}`);
    if (line.trText) mergedLines.push(`${tag}${line.trText}`);
    if (start >= 0 && line.duration) {
      const end = start + line.duration;
      if (index === lrcArray.length - 1 || end < (lrcArray[index + 1].startTime ?? end)) {
        mergedLines.push(`[${formatTime(end)}]`);
      }
    }
  });
  return mergedLines.join('\n');
}
