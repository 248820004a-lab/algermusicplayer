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
