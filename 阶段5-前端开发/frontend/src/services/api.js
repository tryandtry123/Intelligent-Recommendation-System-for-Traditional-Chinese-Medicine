import axios from 'axios';

// 生产环境 API 地址
const PRODUCTION_API_URL = 'https://intelligent-recommendation-system-for-traditiona-production.up.railway.app/api';

// 获取 API URL
// 获取 API URL
const getApiUrl = () => {
    // 优先使用环境变量 VITE_API_URL
    const envUrl = import.meta.env.VITE_API_URL;
    if (envUrl) {
        return envUrl;
    }
    // 本地开发环境回退
    if (import.meta.env.DEV) {
        return 'http://localhost:5000/api';
    }
    // 生产环境默认（建议通过环境变量配置）
    return '/api';
};

const API_URL = getApiUrl();
console.log('Current API URL:', API_URL);

// 创建 axios 实例
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// 请求拦截器 - 自动添加 Token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 响应拦截器 - 处理错误
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token 过期或无效，清除本地存储
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    // 用户登录
    login: (email, password) => api.post('/auth/login', { email, password }),

    // 用户注册
    register: (username, email, password) => api.post('/auth/register', { username, email, password }),

    // 获取当前用户信息
    getMe: () => api.get('/auth/me'),

    // 更新用户个人资料
    updateProfile: (data) => api.put('/auth/profile', data)
};

export default api;
