import request from '@/utils/request';

// 获取歌手详情
export const getArtistDetail = (id) => {
  return request.get('/artist/detail', { params: { id } });
};

// 获取歌手热门歌曲
export const getArtistTopSongs = (params) => {
  return request.get('/artist/songs', {
    params: {
      // 默认按最热；调用方可传 order: 'hot' | 'time' 切换排序
      order: 'hot',
      ...params
    }
  });
};

// 歌手页搜索兜底：最热列表里翻不到的新歌/冷门歌，用全局多源召回再按歌手名筛一遍
export const searchArtistSongsFallback = (keywords: string, limit: number = 8) => {
  return request.get<any>('/search/artist-songs', { params: { keywords, limit } });
};

// 获取歌手专辑
export const getArtistAlbums = (params) => {
  return request.get('/artist/album', { params });
};

// 获取关注歌手新歌
export const getArtistNewSongs = (limit: number = 20) => {
  return request.get<any>('/artist/new/song', { params: { limit } });
};
