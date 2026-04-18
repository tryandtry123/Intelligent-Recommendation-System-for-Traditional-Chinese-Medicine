import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

/**
 * AuthContext - 全局认证上下文
 *
 * 功能说明：
 * - 提供统一的登录状态管理（user / isAuthenticated / loading）
 * - 封装登录、注册、退出登录、更新资料等认证相关操作
 * - 在应用初始化时恢复本地登录态，并向后端校验 token 有效性
 * - 与 localStorage 同步 token 与 user，保证刷新页面后状态可恢复
 *
 * 数据流：
 * 1. 应用启动时从 localStorage 读取 token 与 user
 * 2. 若存在本地登录态，先回填 user，再调用 getMe 校验并刷新用户信息
 * 3. login/register 成功后写入 localStorage 并更新 user
 * 4. logout 时清空 localStorage 并重置 user
 * 5. updateProfile 成功后同步更新本地 user 与 localStorage
 *
 * 依赖：
 * - authAPI: 来自 ../services/api，封装认证相关接口
 * - React Context: 提供全局共享认证状态
 */
const AuthContext = createContext(null);

/**
 * useAuth Hook
 * 用于在任意子组件中读取 AuthContext。
 *
 * @returns {object} 认证上下文对象
 */
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

/**
 * AuthProvider
 * 认证上下文提供器，包裹应用根组件使用。
 *
 * @param {{ children: React.ReactNode }} props Provider 子节点
 * @returns {JSX.Element}
 */
export const AuthProvider = ({ children }) => {
    /**
     * 认证核心状态
     * - user: 当前登录用户信息
     * - loading: 初始化认证状态时的加载标记
     */
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    /**
     * 副作用：初始化认证状态
     *
     * 执行流程：
     * 1. 从 localStorage 读取 token 与 user
     * 2. 先恢复本地 user（减少页面闪烁）
     * 3. 调用 authAPI.getMe 校验 token 并刷新用户信息
     * 4. 若校验失败，清空登录态并回到未登录状态
     */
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

    /**
     * 登录
     *
     * @param {string} account 账号（手机号或邮箱）
     * @param {string} password 密码
     * @returns {Promise<any>} 登录接口返回数据
     */
    const login = async (account, password) => {
        const response = await authAPI.login(account, password);
        const { token, user: userData } = response.data;

        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);

        return response.data;
    };

    /**
     * 注册（支持手机号或邮箱）
     *
     * @param {string} username 用户名
     * @param {string} account 注册账号（手机号或邮箱）
     * @param {string} password 密码
     * @param {'phone'|'email'} type 注册类型
     * @returns {Promise<any>} 注册接口返回数据
     */
    const register = async (username, account, password, type = 'phone') => {
        const response = await authAPI.register(username, account, password, type);
        const { token, user: userData } = response.data;

        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);

        return response.data;
    };

    /**
     * 退出登录
     * 清空本地 token 与用户信息，并重置内存态 user。
     */
    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };

    /**
     * 更新个人资料
     *
     * @param {object} profileData 个人资料对象
     * @returns {Promise<any>} 更新接口返回数据
     */
    const updateProfile = async (profileData) => {
        const response = await authAPI.updateProfile(profileData);
        const { user: userData } = response.data;

        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);

        return response.data;
    };

    // 暴露给全局消费端的上下文字段与方法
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
