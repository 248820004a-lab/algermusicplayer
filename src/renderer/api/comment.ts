import request from '@/utils/request';

// 获取歌曲评论（网页端仅做只读展示）
export const getSongComments = (params: {
  id: number | string;
  limit?: number;
  offset?: number;
}) => {
  return request.get('/comment/music', {
    params: { limit: 20, offset: 0, ...params }
  });
};
