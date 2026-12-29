import type { SongResult } from '@/types/music';
import request from '@/utils/request';

export interface ExternalKuwoSong {
  rid: string;
  name: string;
  artist: string;
  album: string;
  duration: number;
  picUrl: string;
  playUrl: string;
}

// 酷我外源搜索（服务端代理，匿名可用）
export const searchKuwo = (keywords: string, limit = 10) => {
  return request.get<any>('/kw/search', {
    params: { keywords, limit }
  });
};

// 酷我 rid → 数值伪 id（99_000_000_000 + MUSIC 数字），与网易云 id 区间不重叠
export const KW_ID_BASE = 990000000000;
export const kuwoSongId = (rid: string) => {
  const digits = Number(String(rid).replace(/^MUSIC_/, ''));
  return KW_ID_BASE + (Number.isFinite(digits) ? digits : 0);
};

// 把酷我搜索结果转成播放器可直接播放的 SongResult（source=kuwo，带稳定代理播放地址）
export const kuwoToSongResult = (item: ExternalKuwoSong): SongResult => {
  const artist = item.artist || '';
  const artists = artist ? [{ id: 0, name: artist }] : [];
  return {
    id: kuwoSongId(item.rid),
    name: item.name,
    picUrl: item.picUrl || '',
    ar: artists,
    artists,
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
