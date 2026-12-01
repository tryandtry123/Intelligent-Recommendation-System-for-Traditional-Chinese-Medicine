import axios from 'axios';

// 生产环境 API 地址 (腾讯云 CloudBase)
const PRODUCTION_API_URL = 'https://tcm-backend-211019-7-1393194029.sh.run.tcloudbase.com/api';

// 获取 API URL
const getApiUrl = () => {
    // 优先使用环境变量 VITE_API_URL
    const envUrl = import.meta.env.VITE_API_URL;
    if (envUrl) {
        return envUrl;
    }
    // 本地开发环境
    if (import.meta.env.DEV) {
        return 'http://localhost:5000/api';
    }
    // 生产环境使用腾讯云CloudBase后端地址
    return PRODUCTION_API_URL;
};

const API_URL = getApiUrl();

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

// Auth API (认证相关)
export const authAPI = {
    // 用户登录 (支持手机号或邮箱)
    login: (account, password) => api.post('/auth/login', { account, password }),

    // 用户注册 (支持手机号或邮箱)
    register: (username, account, password, type = 'phone') => {
        const data = { username, password };
        if (type === 'phone') {
            data.phone = account;
        } else {
            data.email = account;
        }
        return api.post('/auth/register', data);
    },

    // --- 用户信息 (Users) ---
    // 获取当前用户信息
    getMe: () => api.get('/users/me'),

    // 更新用户个人资料
    updateProfile: (data) => api.put('/users/profile', data),

    // 获取用户统计数据
    getUserStats: () => api.get('/users/stats'),

    // --- 账户安全 (Account) ---
    // 修改密码
    changePassword: (data) => api.put('/account/change-password', data),

    // 获取登录历史记录
    getLoginHistory: () => api.get('/account/login-history'),

    // --- 文件上传 ---
    // 上传头像
    uploadAvatar: (file) => {
        const formData = new FormData();
        formData.append('avatar', file);
        return api.post('/upload/avatar', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
    },

    // --- 收藏管理 (Favorites) ---
    // 获取收藏列表（含方剂详情）
    getFavorites: () => api.get('/favorites'),

    // 切换收藏状态
    toggleFavorite: (id) => api.put(`/favorites/${id}`)
};

// Community API
export const communityAPI = {
    getPosts: (params) => api.get('/community', { params }),
    createPost: (data) => api.post('/community', data),
    getPostById: (id) => api.get(`/community/${id}`),
    updatePost: (id, data) => api.put(`/community/${id}`, data),
    deletePost: (id) => api.delete(`/community/${id}`),
    addReply: (id, content) => api.post(`/community/${id}/replies`, { content }),
    toggleLike: (id) => api.put(`/community/${id}/like`),
    acceptReply: (id, replyId) => api.put(`/community/${id}/replies/${replyId}/accept`),
    deleteReply: (id, replyId) => api.delete(`/community/${id}/replies/${replyId}`),
    toggleReplyLike: (id, replyId) => api.put(`/community/${id}/replies/${replyId}/like`)
};

// Doctors API (在线问诊)
export const doctorsAPI = {
    // 获取医生列表
    getDoctors: (params) => api.get('/doctors', { params }),
    // 获取医生详情
    getDoctorById: (id) => api.get(`/doctors/${id}`),
    // 发起问诊
    createConsultation: (data) => api.post('/doctors/consultations', data),
    // 获取我的问诊列表
    getMyConsultations: () => api.get('/doctors/consultations/my'),
    // 获取问诊详情
    getConsultationById: (id) => api.get(`/doctors/consultations/${id}`),
    // 发送消息
    sendMessage: (id, content, type = 'text') => api.post(`/doctors/consultations/${id}/messages`, { content, type }),
    // 结束问诊
    completeConsultation: (id) => api.post(`/doctors/consultations/${id}/complete`),
    // 提交问诊服务评价
    rateConsultation: (id, data) => api.post(`/doctors/consultations/${id}/rate`, data),

    // 医生入驻申请
    applyDoctor: (data) => api.post('/doctors/apply', data),
    // 查询申请状态
    getApplicationStatus: (licenseNumber) => api.get(`/doctors/apply/status/${licenseNumber}`),
    // 获取申请列表（管理员）
    getApplications: (status = 'pending') => api.get('/doctors/applications', { params: { status } }),
    // 审核申请（管理员）
    reviewApplication: (id, data) => api.put(`/doctors/applications/${id}`, data)
};

// Orders API (问诊订单与模拟支付)
export const ordersAPI = {
    createOrder: (data) => api.post('/orders', data),
    getMyOrders: (params) => api.get('/orders/my', { params }),
    getOrderById: (id) => api.get(`/orders/${id}`),
    payOrder: (id, paymentMethod) => api.post(`/orders/${id}/pay`, { paymentMethod }),
    cancelOrder: (id) => api.post(`/orders/${id}/cancel`),
    refundOrder: (id) => api.post(`/orders/${id}/refund`)
};

// Tongue Diagnosis & Knowledge Graph API
export const tongueAPI = {
    getPresets: () => api.get('/tongue/presets'),
    analyze: (data) => api.post('/tongue/analyze', data)
};

export const graphAPI = {
    getSubgraph: (params) => api.get('/recommend/graph', { params }),
    compareNodes: (params) => api.get('/recommend/graph/compare', { params }),
    getReportSummary: (params) => api.get('/recommend/report-summary', { params })
};

export default api;

