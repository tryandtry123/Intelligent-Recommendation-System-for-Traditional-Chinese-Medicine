import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // 初始化时从 localStorage 恢复状态并验证 Token
    useEffect(() => {
        const initAuth = async () => {
            const token = localStorage.getItem('token');
            const savedUser = localStorage.getItem('user');

            if (token && savedUser) {
                try {
                    // 先恢复本地状态（避免闪烁）
                    setUser(JSON.parse(savedUser));
                    // 异步验证 Token 有效性
                    const response = await authAPI.getMe();
                    if (response.data?.data) {
                        const freshUser = response.data.data;
                        localStorage.setItem('user', JSON.stringify(freshUser));
                        setUser(freshUser);
                    }
                } catch (e) {
                    // Token 无效或过期，清除登录状态
                    console.warn('Token 已失效，自动登出');
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setUser(null);
                }
            }
            setLoading(false);
        };
        initAuth();
    }, []);

    // 登录
    const login = async (account, password) => {
        // api.js 中的 login 方法需要更新以接收 account 对象或直接传参
        // 这里假设 api.js 的 login 方法签名是 (account, password) 或者是 ({ account, password })
        // 根据之前的 api.js 代码: login: (phone, password) => api.post('/auth/login', { phone, password }),
        // 我们需要更新 api.js，或者在这里适配
        const response = await authAPI.login(account, password);
        const { token, user: userData } = response.data;

        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);

        return response.data;
    };

    // 注册 (支持手机号或邮箱)
    const register = async (username, account, password, type = 'phone') => {
        const response = await authAPI.register(username, account, password, type);
        const { token, user: userData } = response.data;

        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);

        return response.data;
    };

    // 退出登录
    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };



    // 更新个人资料
    const updateProfile = async (profileData) => {
        const response = await authAPI.updateProfile(profileData);
        const { user: userData } = response.data;

        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);

        return response.data;
    };

    const value = {
        user,
        loading,
        isAuthenticated: !!user,
        login,
        register,

        logout,
        updateProfile
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
