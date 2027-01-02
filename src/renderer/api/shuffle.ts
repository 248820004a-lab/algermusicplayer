import request from '@/utils/request';

// 随机刷歌：服务端从随机榜单 + 随机关键词搜索里取样去重后返回
export const getRandomSongs = (limit = 30, exclude: Array<number | string> = []) => {
  return request.get<any>('/random/songs', {
    params: {
      limit,
      exclude: exclude.filter(Boolean).join(',')
    }
  });
};
