import { reactive } from 'vue';

// 评论弹层目标歌曲（展示用）
export interface CommentTargetSong {
  id: number | string;
  name: string;
  picUrl: string;
  artistNames: string;
}

const state = reactive<{
  visible: boolean;
  target: CommentTargetSong | null;
}>({
  visible: false,
  target: null
});

// 从各处的歌曲对象里提取展示信息（兼容 SongResult / 搜索结果 / 播放器 playMusic）
const normalizeSong = (song: any): CommentTargetSong | null => {
  if (!song || song.id == null) return null;
  const picUrl = song.picUrl || song.al?.picUrl || song.album?.picUrl || '';
  const artists = song.ar || song.artists || song.song?.artists || [];
  const artistNames = Array.isArray(artists)
    ? artists
        .map((a: any) => a?.name)
        .filter(Boolean)
        .join(' / ')
    : typeof song.artist === 'string'
      ? song.artist
      : '';
  return { id: song.id, name: song.name || '', picUrl, artistNames };
};

// 全局共享：任意组件调用 openComments(song) 即可打开评论弹层
export const useCommentModal = () => {
  const openComments = (song: any) => {
    const target = normalizeSong(song);
    if (!target) return;
    state.target = target;
    state.visible = true;
  };

  const closeComments = () => {
    state.visible = false;
  };

  return { commentModalState: state, openComments, closeComments };
};
