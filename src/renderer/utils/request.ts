import axios, { InternalAxiosRequestConfig } from 'axios';

import { useUserStore } from '@/store/modules/user';

import { getSetData, isElectron, isMobile } from '.';

let setData: any = null;

// 扩展请求配置接口
interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  retryCount?: number;
  noRetry?: boolean;
}

// Web 端直连 API 后端，避开 Cloudflare 海外边缘 /api/* 的二次转发（实测可省 0.5~2s/次）。
// 若直连被网络阻断，会在响应拦截器里自动回退为同源 /api 代理。
const DIRECT_API_ORIGIN = 'https://netease-music-api-v2.app.workbuddy.host';
const DIRECT_SHARECODE = '6F6ZGMO3GM';
let fallbackToSameOriginProxy = false;

const isDirectBackend = () =>
  !window.electron && !import.meta.env.VITE_API && !fallbackToSameOriginProxy;

const getBaseURL = () =>
  window.electron
    ? `http://127.0.0.1:${setData?.musicApiPort}`
    : import.meta.env.VITE_API || (fallbackToSameOriginProxy ? '/api' : DIRECT_API_ORIGIN);

const request = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000,
  withCredentials: true
});

// 最大重试次数
const MAX_RETRIES = 1;
// 重试延迟（毫秒）
const RETRY_DELAY = 500;

// 请求拦截器
request.interceptors.request.use(
  (config: CustomAxiosRequestConfig) => {
    setData = getSetData();
    config.baseURL = getBaseURL();
    const direct = isDirectBackend();
    // 直连后端时无需带浏览器 Cookie（登录态通过 cookie 参数传递），
    // 避免触发 credentialed CORS 预检；网关鉴权用 sharecode。
    config.withCredentials = !direct;
    if (direct) {
      config.params = { ...config.params, sharecode: DIRECT_SHARECODE };
    }
    // 只在retryCount未定义时初始化为0
    if (config.retryCount === undefined) {
      config.retryCount = 0;
    }

    // 在请求发送之前做一些处理
    // 在get请求params中添加timestamp
    config.params = {
      ...config.params,
      timestamp: Date.now(),
      device: isElectron ? 'pc' : isMobile ? 'mobile' : 'web'
    };
    const token = localStorage.getItem('token');
    if (token && config.method !== 'post') {
      config.params.cookie = config.params.cookie !== undefined ? config.params.cookie : token;
    } else if (token && config.method === 'post') {
      config.data = {
        ...config.data,
        cookie: token
      };
    }
    if (isElectron) {
      const proxyConfig = setData?.proxyConfig;
      if (proxyConfig?.enable && ['http', 'https'].includes(proxyConfig?.protocol)) {
        config.params.proxy = `${proxyConfig.protocol}://${proxyConfig.host}:${proxyConfig.port}`;
      }
      if (setData.enableRealIP && setData.realIP) {
        config.params.realIP = setData.realIP;
      }
    }

    return config;
  },
  (error) => {
    // 当请求异常时做一些处理
    return Promise.reject(error);
  }
);

const NO_RETRY_URLS = ['暂时没有'];

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    console.error('error', error);
    const config = error.config as CustomAxiosRequestConfig;

    // 如果没有配置，直接返回错误
    if (!config) {
      return Promise.reject(error);
    }

    // 处理 301 状态码：登录态失效，重试同一请求无意义，清除登录信息后直接拒绝
    if (error.response?.status === 301 && config.params?.noLogin !== true) {
      // 使用 store mutation 清除用户信息
      const userStore = useUserStore();
      userStore.handleLogout();
      console.log('301 状态码：登录态已失效，已清除登录信息，不再重试');
      return Promise.reject(error);
    }

    // 直连后端若被当前网络阻断（DNS/TLS/CORS 失败），自动切回同源 /api Worker 代理
    if (!error.response && isDirectBackend()) {
      fallbackToSameOriginProxy = true;
      config.baseURL = '/api';
      config.withCredentials = true;
      if (config.params) delete config.params.sharecode;
      return request(config);
    }

    // 检查是否还可以重试
    if (
      config.retryCount !== undefined &&
      config.retryCount < MAX_RETRIES &&
      !NO_RETRY_URLS.includes(config.url as string) &&
      !config.noRetry
    ) {
      config.retryCount++;
      console.error(`请求重试第 ${config.retryCount} 次`);

      // 延迟重试
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));

      // 重新发起请求
      return request(config);
    }

    console.error(`重试${MAX_RETRIES}次后仍然失败`);
    return Promise.reject(error);
  }
);

export default request;
