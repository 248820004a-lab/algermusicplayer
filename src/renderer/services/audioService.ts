import type { AudioOutputDevice } from '@/types/audio';
import type { SongResult } from '@/types/music';
import { getImgUrl, isElectron, normalizeMediaUrl } from '@/utils';

// 20ms 静音 WAV：用于在首次用户手势内“解锁”音频元素。
// iOS Safari / 微信内置浏览器要求 audio.play() 由用户手势触发；本应用需要先异步请求
// 播放地址再播放，手势已过期会被拒绝（NotAllowedError）。手势内先用同一元素播一段静音，
// 解锁后即可在异步回调里正常 play()。
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';

/**
 * 规避部分手机自带浏览器的「网页视频历史进度」自动续播：
 * OPPO/一加 HeyTap 浏览器等会把网页媒体进度按页面 URL 记入 WebVideoHistoryController，
 * 同一页面再次起播（切歌、暂停后继续）时自动 seek 到旧进度并弹出
 * “已为你切换到历史进度”。这里在每次真正起播前用 replaceState 换一个带时间戳的
 * 页面 URL，让浏览器认为是一张新页面，不再命中旧的历史进度记录。
 * 只改 hash 之前的 search，不触发路由跳转，也不增加历史栈条目。
 */
const bustBrowserMediaHistoryUrl = (): void => {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set('_m', `${Date.now()}${Math.random().toString(36).slice(2, 6)}`);
    window.history.replaceState(window.history.state, '', u.toString());
  } catch {
    /* ignore */
  }
};

const isHeyTapBrowser = (): boolean =>
  typeof navigator !== 'undefined' && /HeyTapBrowser/i.test(navigator.userAgent || '');

// 同一音频的 Blob 缓存（按 URL 缓存，避免切歌来回时重复下载；每次播放仍生成全新 blob: URL）
const heyTapBlobCache = new Map<string, Blob>();
const HEYTAP_BLOB_CACHE_MAX_BYTES = 60 * 1024 * 1024;

const cacheHeyTapBlob = (url: string, blob: Blob): void => {
  let total = blob.size;
  for (const [k, v] of heyTapBlobCache) {
    if (k !== url) total += v.size;
  }
  while (total > HEYTAP_BLOB_CACHE_MAX_BYTES && heyTapBlobCache.size > 0) {
    const oldest = heyTapBlobCache.keys().next().value;
    if (oldest === undefined) break;
    const removed = heyTapBlobCache.get(oldest);
    heyTapBlobCache.delete(oldest);
    if (removed) total -= removed.size;
  }
  heyTapBlobCache.delete(url);
  heyTapBlobCache.set(url, blob);
};

class AudioService {
  private audio: HTMLAudioElement;
  private currentTrack: SongResult | null = null;

  private context: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private bypass = false;

  private playbackRate = 1.0;
  private volume = 1;
  private currentSinkId: string = 'default';
  private _isLoading = false;

  // 移动端手势解锁状态：unlocked = 已成功在用户手势内播放过；unlocking = 正在播静音解锁
  private unlocked = false;
  private unlocking = false;

  private operationLock = false;
  private operationLockTimer: ReturnType<typeof setTimeout> | null = null;

  // 取消整轮加载（包括重试等待），并结算旧 Promise，防止旧歌曲抢回共享 audio。
  private pendingLoadCleanup: (() => void) | null = null;
  private pendingLoadSeekTime: number | undefined;
  private currentObjectUrl: string | null = null;

  // 部分国产手机自带浏览器（如 OPPO/一加「HeyTap 浏览器」的网页视频模块）会记住页面的
  // “历史进度”，并在页面内媒体开始播放时自动 seek 到该位置（提示“已为你切换到历史进度”）。
  // 本项目是单页应用、所有歌曲共用同一个 <audio>，切到一首新歌时会被误判为“继续上次播放”，
  // 导致新歌直接从旧进度开始（跳过开头）。加载开始时记录预期起点，短时间窗内若发现被
  // 浏览器跳到别处（且不是用户主动 seek），立即拉回预期起点。
  private resumeGuard: {
    target: number;
    until: number;
    snaps: number;
    lastTime: number;
  } | null = null;

  private readonly frequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

  private defaultEQSettings: { [key: string]: number } = {
    '31': 0,
    '62': 0,
    '125': 0,
    '250': 0,
    '500': 0,
    '1000': 0,
    '2000': 0,
    '4000': 0,
    '8000': 0,
    '16000': 0
  };

  // Event system
  private callbacks: { [key: string]: Function[] } = {};

  constructor() {
    // Create persistent audio element
    this.audio = new Audio();
    this.audio.crossOrigin = 'anonymous';
    this.audio.preload = 'auto';

    // Bind native DOM events
    this.bindAudioEvents();

    if ('mediaSession' in navigator) {
      this.initMediaSession();
    }

    // Restore EQ bypass state
    try {
      this.bypass = JSON.parse(localStorage.getItem('eqBypass') || 'false') === true;
    } catch {
      this.bypass = false;
    }
    const volume = Number(localStorage.getItem('volume') ?? 1);
    this.volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 1;
    this.audio.volume = this.volume;

    this.forceResetOperationLock();
    window.addEventListener('beforeunload', () => this.forceResetOperationLock());

    // 移动端浏览器（iOS Safari / 微信内置浏览器等）要求 audio.play() 必须在用户手势内触发，
    // 而本应用要先异步请求播放地址再播放，手势会失效（NotAllowedError）。
    // 因此在每次触摸/点击时尝试用静音 WAV 解锁共享的 audio 元素（桌面端不注册）。
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isElectron && isTouchDevice) {
      const unlock = () => this.unlock();
      window.addEventListener('touchstart', unlock, { capture: true, passive: true });
      window.addEventListener('touchend', unlock, { capture: true, passive: true });
      window.addEventListener('click', unlock, { capture: true, passive: true });
    }
  }

  // ==================== Native DOM Event Binding ====================

  private bindAudioEvents() {
    this.audio.addEventListener('play', () => {
      if (this.audio.paused || !this.currentTrack) return;
      this.updateMediaSessionState(true);
      this.emit('play');
    });

    this.audio.addEventListener('pause', () => {
      // 没有歌曲在播时（如移动端解锁用的静音播放结束）不向应用广播暂停
      if (!this.currentTrack) return;
      if (!this.audio.paused) return;
      this.updateMediaSessionState(false);
      this.emit('pause');
    });

    this.audio.addEventListener('ended', () => {
      if (!this.audio.ended || !this.currentTrack) return;
      this.updateMediaSessionState(false);
      this.emit('end', this.currentTrack);
    });

    this.audio.addEventListener('seeked', () => {
      this.undoBrowserResumeSeek(true);
      this.updateMediaSessionPositionState();
      this.emit('seek');
    });

    this.audio.addEventListener('timeupdate', () => {
      this.undoBrowserResumeSeek(false);
      // Consumers can listen to this if needed; mainly for MediaSession sync
    });

    this.audio.addEventListener('waiting', () => {
      this._isLoading = true;
    });

    this.audio.addEventListener('canplay', () => {
      this._isLoading = false;
    });

    this.audio.addEventListener('error', () => {
      const error = this.audio.error;
      console.error('Audio element error:', error?.code, error?.message);
      this.emit('audio_error', { type: 'media_error', error });
      if (!this.pendingLoadCleanup && this.currentTrack) {
        this._isLoading = false;
        this.updateMediaSessionState(false);
        this.emit(
          this.currentTrack.playMusicUrl?.startsWith('local://') ? 'playback_error' : 'url_expired',
          this.currentTrack
        );
      }
    });
  }

  // ==================== MediaSession ====================

  private initMediaSession() {
    navigator.mediaSession.setActionHandler('play', () => {
      this.emit('play_request');
    });

    navigator.mediaSession.setActionHandler('pause', () => {
      this.emit('pause_request');
    });

    navigator.mediaSession.setActionHandler('stop', () => {
      this.emit('stop_request');
    });

    navigator.mediaSession.setActionHandler('seekto', (event) => {
      if (event.seekTime !== undefined) {
        this.seek(event.seekTime);
      }
    });

    navigator.mediaSession.setActionHandler('seekbackward', (event) => {
      this.seek(this.audio.currentTime - (event.seekOffset || 10));
    });

    navigator.mediaSession.setActionHandler('seekforward', (event) => {
      this.seek(this.audio.currentTime + (event.seekOffset || 10));
    });

    navigator.mediaSession.setActionHandler('previoustrack', () => {
      this.emit('previoustrack');
    });

    navigator.mediaSession.setActionHandler('nexttrack', () => {
      this.emit('nexttrack');
    });
  }

  private updateMediaSessionMetadata(track: SongResult) {
    try {
      if (!('mediaSession' in navigator)) return;

      const artists = track.ar
        ? track.ar.map((a) => a.name)
        : track.song?.artists?.map((a) => a.name);
      const album = track.al ? track.al.name : track.song?.album?.name;
      // 上限提到 1024 提升 SMTC/AMLL 等系统媒体控件的封面清晰度（#595）；
      // 走 getImgUrl 以正确处理 data:/local:// 封面与已带参数的 URL
      const artwork = ['96', '128', '192', '256', '384', '512', '1024'].map((size) => ({
        src: getImgUrl(track.picUrl, `${size}y${size}`),
        type: 'image/jpg',
        sizes: `${size}x${size}`
      }));

      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: track.name || '',
        artist: artists ? artists.join(',') : '',
        album: album || '',
        artwork
      });
    } catch (error) {
      console.error('更新媒体会话元数据时出错:', error);
    }
  }

  private updateMediaSessionState(isPlaying: boolean) {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    this.updateMediaSessionPositionState();
  }

  private updateMediaSessionPositionState() {
    try {
      if (!('mediaSession' in navigator)) return;
      if (!this.audio.duration || !isFinite(this.audio.duration)) return;

      if ('setPositionState' in navigator.mediaSession) {
        navigator.mediaSession.setPositionState({
          duration: this.audio.duration,
          playbackRate: this.playbackRate,
          position: this.audio.currentTime
        });
      }
    } catch (error) {
      console.error('更新媒体会话位置状态时出错:', error);
    }
  }

  // ==================== Event Emitter ====================

  private emit(event: string, ...args: any[]) {
    const eventCallbacks = this.callbacks[event];
    if (eventCallbacks) {
      eventCallbacks.forEach((callback) => {
        try {
          Promise.resolve(callback(...args)).catch((error) =>
            console.error(`Audio event ${event} failed:`, error)
          );
        } catch (error) {
          console.error(`Audio event ${event} failed:`, error);
        }
      });
    }
  }

  on(event: string, callback: Function) {
    if (!this.callbacks[event]) {
      this.callbacks[event] = [];
    }
    this.callbacks[event].push(callback);
  }

  off(event: string, callback: Function) {
    const eventCallbacks = this.callbacks[event];
    if (eventCallbacks) {
      this.callbacks[event] = eventCallbacks.filter((cb) => cb !== callback);
    }
  }

  clearAllListeners() {
    this.callbacks = {};
  }

  // ==================== EQ ====================

  private setupEQ() {
    if (this.sourceNode) return; // Already initialized

    if (!isElectron) {
      console.log('Web环境中跳过EQ设置，避免CORS问题');
      this.bypass = true;
      return;
    }

    try {
      this.context = new AudioContext();
      this.sourceNode = this.context.createMediaElementSource(this.audio);

      // Create 10-band filter chain
      const savedSettings = this.loadEQSettings();
      this.filters = this.frequencies.map((freq) => {
        const filter = this.context!.createBiquadFilter();
        filter.type = 'peaking';
        filter.frequency.value = freq;
        filter.Q.value = 1;
        filter.gain.value = savedSettings[freq.toString()] || 0;
        return filter;
      });
    } catch (error) {
      console.error('EQ initialization failed:', error);
      // 媒体元素绑定不能撤销；保留已绑定的 source/context，允许无 EQ 播放。
      if (!this.sourceNode) {
        const context = this.context;
        this.context = null;
        void context
          ?.close()
          .catch((closeError) => console.error('关闭音频上下文失败:', closeError));
        return;
      }
    }

    this.applyBypassState();
    this.setupContextStateMonitoring();
    void this.restoreSavedAudioDevice();
  }

  private applyBypassState() {
    if (!this.sourceNode || !this.context) return;

    try {
      // Disconnect all
      try {
        this.sourceNode.disconnect();
      } catch {
        /* already disconnected */
      }
      this.filters.forEach((filter) => {
        try {
          filter.disconnect();
        } catch {
          /* already disconnected */
        }
      });

      if (this.bypass || this.filters.length === 0) {
        // EQ disabled or unavailable: source -> destination
        this.sourceNode.connect(this.context.destination);
      } else {
        // EQ enabled: source -> filters[0] -> ... -> filters[9] -> destination
        this.sourceNode.connect(this.filters[0]);
        this.filters.forEach((filter, index) => {
          if (index < this.filters.length - 1) {
            filter.connect(this.filters[index + 1]);
          }
        });
        this.filters[this.filters.length - 1].connect(this.context.destination);
      }
    } catch (error) {
      console.error('Error applying EQ state, attempting fallback:', error);
      try {
        if (this.sourceNode && this.context) {
          this.sourceNode.disconnect();
          this.sourceNode.connect(this.context.destination);
        }
      } catch (fallbackError) {
        console.error('Fallback connection also failed:', fallbackError);
        this.emit('audio_error', { type: 'graph_disconnected', error: fallbackError });
      }
    }
  }

  public isEQEnabled(): boolean {
    return !this.bypass;
  }

  public setEQEnabled(enabled: boolean) {
    this.bypass = !enabled;
    localStorage.setItem('eqBypass', JSON.stringify(this.bypass));

    if (this.sourceNode && this.context) {
      this.applyBypassState();
    }
  }

  public setEQFrequencyGain(frequency: string, gain: number) {
    const filterIndex = this.frequencies.findIndex((f) => f.toString() === frequency);
    if (filterIndex !== -1 && this.filters[filterIndex]) {
      this.filters[filterIndex].gain.setValueAtTime(gain, this.context?.currentTime || 0);
      this.saveEQSettings(frequency, gain);
    }
  }

  public resetEQ() {
    this.filters.forEach((filter) => {
      filter.gain.setValueAtTime(0, this.context?.currentTime || 0);
    });
    localStorage.removeItem('eqSettings');
  }

  public getAllEQSettings(): { [key: string]: number } {
    return this.loadEQSettings();
  }

  public getCurrentPreset(): string | null {
    return localStorage.getItem('currentPreset');
  }

  public setCurrentPreset(preset: string): void {
    localStorage.setItem('currentPreset', preset);
  }

  private saveEQSettings(frequency: string, gain: number) {
    const settings = this.loadEQSettings();
    settings[frequency] = gain;
    localStorage.setItem('eqSettings', JSON.stringify(settings));
  }

  private loadEQSettings(): { [key: string]: number } {
    try {
      return {
        ...this.defaultEQSettings,
        ...JSON.parse(localStorage.getItem('eqSettings') || '{}')
      };
    } catch {
      return { ...this.defaultEQSettings };
    }
  }

  // ==================== Operation Lock ====================

  private setOperationLock(): boolean {
    if (this.operationLock) {
      return false;
    }
    this.operationLock = true;

    if (this.operationLockTimer) clearTimeout(this.operationLockTimer);
    this.operationLockTimer = setTimeout(() => {
      console.warn('操作锁超时自动释放');
      this.releaseOperationLock();
    }, 5000);

    return true;
  }

  public releaseOperationLock(): void {
    this.operationLock = false;
    if (this.operationLockTimer) {
      clearTimeout(this.operationLockTimer);
      this.operationLockTimer = null;
    }
  }

  public forceResetOperationLock(): void {
    this.operationLock = false;
    if (this.operationLockTimer) {
      clearTimeout(this.operationLockTimer);
      this.operationLockTimer = null;
    }
  }

  // ==================== Playback Control ====================

  /** 释放上一次播放创建的 blob: URL */
  private releaseObjectUrl(): void {
    if (this.currentObjectUrl) {
      try {
        URL.revokeObjectURL(this.currentObjectUrl);
      } catch {
        /* ignore */
      }
      this.currentObjectUrl = null;
    }
  }

  /**
   * OPPO/一加 HeyTap 浏览器的 WebVideoHistoryController 会保存一份全局「历史进度」，
   * 每次起播网络音频时强行 seek 到该位置（弹「已为你切换到历史进度」），且会忽略网页侧
   * 的 currentTime 修正。实测唯一能从页面侧规避的办法是把音频取成 Blob，用每次全新的
   * blob: URL 播放——浏览器无法把 blob URL 匹配到任何历史进度记录，必定从 0 秒起播。
   * 其他浏览器保持直连，不引入额外下载与内存开销。
   */
  private async resolvePlayableUrl(url: string): Promise<string> {
    if (!isHeyTapBrowser() || !/^https?:\/\//i.test(url)) {
      return normalizeMediaUrl(url) || url;
    }
    const cached = heyTapBlobCache.get(url);
    if (cached) return URL.createObjectURL(cached);
    try {
      const resp = await fetch(url, {
        mode: 'cors',
        credentials: 'omit',
        signal: AbortSignal.timeout(20000)
      });
      if (!resp.ok) throw new Error(`fetch audio failed: ${resp.status}`);
      const blob = await resp.blob();
      cacheHeyTapBlob(url, blob);
      return URL.createObjectURL(blob);
    } catch (err) {
      console.warn('[audioService] HeyTap Blob 预取失败，回退直连 URL', err);
      return normalizeMediaUrl(url) || url;
    }
  }

  public play(
    url: string,
    track: SongResult,
    isPlay: boolean = true,
    seekTime?: number,
    _existingSound?: HTMLAudioElement
  ): Promise<HTMLAudioElement> {
    if (!url || !track) {
      return Promise.reject(new Error('缺少必要参数: url和track'));
    }

    // 每次起播前刷新页面 URL，避免手机浏览器把新播放当成旧的“历史进度续播”
    bustBrowserMediaHistoryUrl();

    const currentSrc = this.audio.src;
    const isSameUrl =
      currentSrc && currentSrc === url && !this.pendingLoadCleanup && !this.audio.error;

    this.pendingLoadCleanup?.();
    this.pendingLoadSeekTime = seekTime;
    // 全新加载：清掉上一首残留的防浏览器续播守卫
    this.resumeGuard = null;
    this.forceResetOperationLock();
    this.setOperationLock();

    return new Promise<HTMLAudioElement>((resolve, reject) => {
      let retryCount = 0;
      const maxRetries = 1;
      let settled = false;
      let retryTimer: ReturnType<typeof setTimeout> | null = null;
      let loadTimer: ReturnType<typeof setTimeout> | null = null;
      let removeListeners = () => {};

      const cleanup = () => {
        if (retryTimer) {
          clearTimeout(retryTimer);
          retryTimer = null;
        }
        if (loadTimer) {
          clearTimeout(loadTimer);
          loadTimer = null;
        }
        removeListeners();
        if (this.pendingLoadCleanup === cancelLoad) {
          this.pendingLoadCleanup = null;
          this.pendingLoadSeekTime = undefined;
        }
      };

      const failLoad = (error: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        this._isLoading = false;
        this.releaseOperationLock();
        reject(error);
      };

      const cancelLoad = () => failLoad(new DOMException('Playback cancelled', 'AbortError'));
      this.pendingLoadCleanup = cancelLoad;

      const startAudio = async () => {
        if (settled) return;
        removeListeners();
        try {
          this._isLoading = false;
          this.applyVolume(this.volume);
          this.audio.playbackRate = this.playbackRate;
          if (this.pendingLoadSeekTime !== undefined) {
            this.seek(this.pendingLoadSeekTime);
          }
          // 记录本次加载的预期起点并开启短时守卫（放在内部 seek 之后，避免被 seek() 当作
          // 用户主动拖动而解除）。之后浏览器若自动跳到“历史进度”，会被守卫拉回该起点。
          this.armResumeGuard(
            this.pendingLoadSeekTime !== undefined ? this.pendingLoadSeekTime : 0
          );

          if (isPlay && this.context?.state === 'suspended') {
            await this.context.resume();
          }
          if (settled) return;
          if (isPlay) {
            await this.audio.play();
            this.unlocked = true;
          } else {
            this.audio.pause();
          }
          if (settled) return;

          settled = true;
          cleanup();
          this.updateMediaSessionMetadata(track);
          this.updateMediaSessionPositionState();
          this.emit('load');
          this.releaseOperationLock();
          resolve(this.audio);
        } catch (error) {
          if (settled) return;
          this.emit('playerror', { track, error });
          failLoad(error as Error);
        }
      };

      const tryPlay = () => {
        if (settled) return;
        this._isLoading = true;
        this.currentTrack = track;
        this.setupEQ();
        loadTimer = setTimeout(() => failLoad(new Error('Audio loading timed out')), 30000);
        const onError = () => {
          if (settled) return;
          removeListeners();
          if (loadTimer) clearTimeout(loadTimer);
          loadTimer = null;
          this._isLoading = false;
          const error = this.audio.error;
          console.error('Audio load error:', error?.code, error?.message);
          this.emit('loaderror', { track, error });

          // MEDIA_ERR_SRC_NOT_SUPPORTED(4)：源本身无效（URL 已失效/返回了
          // 非音频内容），用同一 URL 重试毫无意义。此处只跳过重试并把失败抛给
          // 调用方，由 playTrack 清解析缓存后重新取 URL；加载期间不发 url_expired，
          // 避免与调用方的失败恢复同时抢占播放。播放中才失效的源由 bindAudioEvents 发事件。
          const isSrcNotSupported = error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;

          if (!isSrcNotSupported && retryCount < maxRetries) {
            retryCount++;
            console.log(`Retrying playback (${retryCount}/${maxRetries})...`);
            retryTimer = setTimeout(() => {
              retryTimer = null;
              tryPlay();
            }, 1000 * retryCount);
          } else {
            // 初次加载失败交给调用方恢复，避免与切歌失败处理同时抢占播放。
            failLoad(new Error('音频加载失败，请尝试切换其他歌曲'));
          }
        };

        removeListeners = () => {
          this.audio.removeEventListener('canplay', startAudio);
          this.audio.removeEventListener('error', onError);
        };

        if (isSameUrl) {
          void startAudio();
          return;
        }

        this.audio.addEventListener('canplay', startAudio, { once: true });
        this.audio.addEventListener('error', onError, { once: true });

        // Change source and load
        void this.resolvePlayableUrl(url)
          .then((playable) => {
            if (settled) return;
            this.releaseObjectUrl();
            if (playable.startsWith('blob:')) this.currentObjectUrl = playable;
            this.audio.src = playable;
            this.audio.load();
          })
          .catch((error) => failLoad(error as Error));
      };

      tryPlay();
    });
  }

  /**
   * 移动端手势解锁（需在 touchstart / touchend / click 回调里同步调用）。
   * 用静音 WAV 让共享 audio 元素在用户手势内完成一次播放，之后的异步 play() 才被允许；
   * 桌面端调用无副作用（第一次即解锁，之后直接 return）。
   */
  public unlock(): void {
    if (this.unlocked || this.unlocking || this.currentTrack) return;
    this.unlocking = true;
    // 手势内已同步调用 play()，视为解锁成功（WebKit 会记住这次用户手势）；
    // 若异步被 NotAllowedError 拒绝，再恢复为未解锁以便下次手势重试。
    this.unlocked = true;
    const audio = this.audio;
    const prevVolume = audio.volume;
    const cleanup = () => {
      const isSilentSrc = (audio.src || '').startsWith('data:audio/');
      if (isSilentSrc && !this.currentTrack) {
        try {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        } catch {
          /* ignore */
        }
      }
      audio.volume = prevVolume;
      this.unlocking = false;
    };
    try {
      audio.volume = 0;
      audio.src = SILENT_WAV_DATA_URI;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(
          () => cleanup(),
          (err) => {
            if (err && err.name === 'NotAllowedError') this.unlocked = false;
            cleanup();
          }
        );
      } else {
        cleanup();
      }
    } catch {
      audio.volume = prevVolume;
      this.unlocking = false;
      this.unlocked = false;
    }
  }

  public pause() {
    this.pendingLoadCleanup?.();    this.forceResetOperationLock();
    this.resumeGuard = null;
    this._isLoading = false;
    try {
      this.audio.pause();
    } catch (error) {
      console.error('暂停音频失败:', error);
    }
  }

  public stop() {
    this.forceResetOperationLock();
    this.resumeGuard = null;
    this.releaseObjectUrl();
    // 移除尚未结算的加载监听器，避免 stop 后旧的 canplay/error 仍触发过期回调
    if (this.pendingLoadCleanup) {
      this.pendingLoadCleanup();
      this.pendingLoadCleanup = null;
    }
    this._isLoading = false;
    // 移动端手势解锁的静音播放进行中时不要打断它，否则解锁会被中断（iOS 上会失效）
    if (!this.unlocking) {
      try {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load(); // Reset the element
      } catch (error) {
        console.error('停止音频失败:', error);
      }
    }
    this.currentTrack = null;
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'none';
    }
  }

  public seek(time: number) {
    if (!Number.isFinite(time) || !this.audio.src) return;
    // 用户主动拖动 / 歌词点击 / 系统媒体控件 seek：以用户选择为准，解除防续播守卫
    this.resumeGuard = null;
    this.forceResetOperationLock();
    try {
      const duration = this.audio.duration;
      const target = Math.max(
        0,
        Number.isFinite(duration) && duration > 0 ? Math.min(time, duration) : time
      );
      // 加载回调必须使用用户最后选择的位置，而不是开始加载时的旧进度。
      if (this.pendingLoadCleanup) this.pendingLoadSeekTime = target;
      this.audio.currentTime = target;
      this.emit('seek_start', target);
      this.updateMediaSessionPositionState();
    } catch (error) {
      console.error('Seek操作失败:', error);
    }
  }

  /** 开启防浏览器“自动续播到历史进度”守卫（起始几秒内有效） */
  private armResumeGuard(target: number): void {
    const safeTarget = Number.isFinite(target) && target >= 0 ? target : 0;
    this.resumeGuard = {
      target: safeTarget,
      until: performance.now() + 5000,
      snaps: 0,
      lastTime: safeTarget
    };
  }

  /**
   * 浏览器（OPPO/一加 HeyTap 浏览器等）可能在媒体起播时把它自动 seek 到页面“历史进度”。
   * 只识别「突然跳变」（seeked 事件或单步增量 >1.5s），绝不能把正常播放推进误判为跳转；
   * 若已正常播放越过起点，说明浏览器没有续播，立即解除守卫。
   */
  private undoBrowserResumeSeek(isSeekedEvent: boolean): void {
    const guard = this.resumeGuard;
    if (!guard) return;
    if (performance.now() > guard.until) {
      this.resumeGuard = null;
      return;
    }
    const current = this.audio.currentTime;
    if (!Number.isFinite(current)) return;

    const abruptJump = isSeekedEvent || current - guard.lastTime > 1.5;
    if (Math.abs(current - guard.target) > 1.2 && abruptJump && guard.snaps < 8) {
      guard.snaps++;
      console.warn(
        `[audioService] 检测到浏览器把进度跳到 ${current.toFixed(2)}s（预期 ${guard.target}s），已拉回`
      );
      try {
        this.audio.currentTime = guard.target;
      } catch {
        /* ignore */
      }
      guard.lastTime = guard.target;
      return;
    }

    guard.lastTime = current;
    // 正常播放已越过起点且没有跳变，浏览器未续播，解除守卫避免影响后续播放
    if (!isSeekedEvent && current > guard.target + 1.5) {
      this.resumeGuard = null;
    }
  }

  public setVolume(volume: number) {
    this.applyVolume(volume);
  }

  private applyVolume(volume: number) {
    if (!Number.isFinite(volume)) return;
    const normalizedVolume = Math.max(0, Math.min(1, volume));
    this.volume = normalizedVolume;

    // 音量统一作用于音频元素：EQ/直连回退都不能绕过，也不会重复衰减。
    this.audio.volume = normalizedVolume;

    try {
      localStorage.setItem('volume', normalizedVolume.toString());
    } catch (error) {
      console.warn('保存音量失败:', error);
    }
  }

  public setPlaybackRate(rate: number) {
    if (!Number.isFinite(rate) || rate <= 0) return;
    this.playbackRate = rate;
    this.audio.playbackRate = rate;
    this.updateMediaSessionPositionState();
  }

  public getPlaybackRate(): number {
    return this.playbackRate;
  }

  // ==================== State Queries ====================

  getCurrentSound(): HTMLAudioElement | null {
    return this.audio.src ? this.audio : null;
  }

  getCurrentTrack(): SongResult | null {
    return this.currentTrack;
  }

  isLoading(): boolean {
    return this._isLoading || this.operationLock;
  }

  isActuallyPlaying(): boolean {
    if (!this.audio.src) return false;
    try {
      const isPlaying = !this.audio.paused && !this.audio.ended;
      const contextOk = !this.context || this.context.state === 'running';
      return isPlaying && !this._isLoading && contextOk;
    } catch (error) {
      console.error('检查播放状态出错:', error);
      return false;
    }
  }

  // ==================== Audio Output Devices ====================

  public async getAudioOutputDevices(): Promise<AudioOutputDevice[]> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioOutputs = devices.filter((d) => d.kind === 'audiooutput');

      return audioOutputs.map((device, index) => ({
        deviceId: device.deviceId,
        label: device.label || `Speaker ${index + 1}`,
        isDefault: device.deviceId === 'default' || device.deviceId === ''
      }));
    } catch (error) {
      console.error('枚举音频设备失败:', error);
      return [{ deviceId: 'default', label: 'Default', isDefault: true }];
    }
  }

  public async setAudioOutputDevice(deviceId: string): Promise<boolean> {
    try {
      if (this.context && typeof (this.context as any).setSinkId === 'function') {
        await (this.context as any).setSinkId(deviceId);
        this.currentSinkId = deviceId;
        localStorage.setItem('audioOutputDeviceId', deviceId);
        console.log('音频输出设备已切换:', deviceId);
        return true;
      } else {
        console.warn('AudioContext.setSinkId 不可用');
        return false;
      }
    } catch (error) {
      console.error('设置音频输出设备失败:', error);
      return false;
    }
  }

  public getCurrentSinkId(): string {
    return this.currentSinkId;
  }

  private async restoreSavedAudioDevice(): Promise<void> {
    const savedDeviceId = localStorage.getItem('audioOutputDeviceId');
    if (savedDeviceId && savedDeviceId !== 'default') {
      try {
        await this.setAudioOutputDevice(savedDeviceId);
      } catch (error) {
        console.warn('恢复音频输出设备失败，回退到默认设备:', error);
        localStorage.removeItem('audioOutputDeviceId');
        this.currentSinkId = 'default';
      }
    }
  }

  private setupContextStateMonitoring() {
    if (!this.context) return;

    this.context.addEventListener('statechange', async () => {
      console.log('AudioContext state changed:', this.context?.state);

      if (this.context?.state === 'suspended' && !this.audio.paused) {
        console.log('AudioContext suspended while playing, attempting to resume...');
        try {
          await this.context.resume();
          console.log('AudioContext resumed successfully');
        } catch (e) {
          console.error('Failed to resume AudioContext:', e);
          this.emit('audio_error', { type: 'context_suspended', error: e });
        }
      } else if (this.context?.state === 'closed') {
        console.warn('AudioContext was closed unexpectedly');
        this.emit('audio_error', { type: 'context_closed' });
      }
    });
  }
}

export const audioService = new AudioService();
