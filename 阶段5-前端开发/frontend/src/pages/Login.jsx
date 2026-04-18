/**
 * Login - 用户登录页面
 *
 * 功能说明：
 * - 支持手机号或邮箱登录（后端自动识别账号类型）
 * - 提供"记住我"功能：记住账号到 localStorage，下次登录自动填充
 * - 密码输入框支持显示/隐藏切换
 * - 登录失败显示错误提示，登录成功后跳转首页
 * - 已登录用户访问自动重定向至首页
 * - 页面自带太极 logo、品牌标题和装饰性背景模糊圆
 *
 * 数据流：
 * 1. 组件挂载时：从 localStorage 读取 rememberedAccount 并自动填充账号
 * 2. 已登录用户（isAuthenticated=true）自动重定向至首页
 * 3. 用户填写表单后点击登录：
 *    a. 简单非空校验（账号+密码不为空）
 *    b. 调用 AuthContext.login 方法（内部封装 JWT 登录逻辑）
 *    c. 成功后跳转首页
 *
 * 依赖：
 * - useAuth: 来自 ../contexts/AuthContext，提供 login 方法和 isAuthenticated 状态
 * - react-router-dom: useNavigate（编程式导航）、Link（跳转注册/忘记密码）
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, Lock, LogIn, AlertCircle, Loader, Eye, EyeOff, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

/**
 * 用户登录页面组件
 *
 * 状态说明：
 * - formData: 表单数据对象，包含 account（账号）和 password（密码）
 * - error: 错误提示文案，为空字符串时隐藏
 * - loading: 登录请求中状态，控制按钮禁用和加载动画
 * - showPassword: 密码显示切换状态（true=明文，false=密文）
 * - rememberMe: 记住我复选框状态
 */
const Login = () => {
    const navigate = useNavigate();
    const { login, isAuthenticated } = useAuth();

    const [formData, setFormData] = useState({
        account: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);

    /**
     * 副作用：组件挂载时恢复记住的账号
     *
     * localStorage key: 'rememberedAccount'
     * 若存在则自动填充账号并勾选"记住我"
     */
    useEffect(() => {
        const savedAccount = localStorage.getItem('rememberedAccount');
        if (savedAccount) {
            setFormData(prev => ({ ...prev, account: savedAccount }));
            setRememberMe(true);
        }
    }, []);

    /**
     * 副作用：已登录用户自动重定向至首页
     *
     * 监听 isAuthenticated 状态，登录后立即跳转
     * 避免已登录用户停留在登录页
     */
    useEffect(() => {
        if (isAuthenticated) {
            navigate('/');
        }
    }, [isAuthenticated, navigate]);

    /**
     * 处理表单字段变化
     *
     * @param {Event} e - 原生 change 事件对象
     *
     * 同时清空之前的错误提示，避免旧错误残留
     */
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
    };

    /**
     * 处理登录表单提交
     *
     * 校验规则：账号和密码均不能为空（具体格式由后端判断）
     *
     * 记住我逻辑：
     * - 勾选：存入 localStorage
     * - 取消：清除 localStorage
     *
     * 登录成功：跳转首页
     * 登录失败：显示后端返回的错误信息或通用提示
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!formData.account.trim()) {
            setError('请输入手机号码或邮箱');
            return;
        }

        setLoading(true);

        try {
            if (rememberMe) {
                localStorage.setItem('rememberedAccount', formData.account);
            } else {
                localStorage.removeItem('rememberedAccount');
            }

            await login(formData.account, formData.password);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || '登录失败，请稍后重试');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden" style={{ paddingTop: '20px', paddingBottom: '40px' }}>
            {/* 装饰性背景模糊圆：左上 + 右下 */}
            <div className="absolute top-0 left-0 w-64 h-64 bg-primary/5 rounded-full -ml-32 -mt-32 blur-3xl"></div>
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mb-32 blur-3xl"></div>

            {/* 品牌头部：太极 logo + 标题 */}
            <div className="text-center mb-6 relative z-10 flex flex-col items-center">
                <img
                    src="/images/taiji.png"
                    alt="太极"
                    className="w-16 h-16 mb-4 drop-shadow-md hover:rotate-180 transition-transform duration-700"
                />
                <h2 className="text-lg font-medium text-primary/70">中医智推 · TCM AI</h2>
            </div>

            {/* 登录表单卡片：毛玻璃效果 */}
            <div className="glass-card w-full max-w-md p-8 animate-fade-in relative z-10">
                {/* 表单标题区 */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                        <LogIn className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-primary mb-2">欢迎回来</h1>
                    <p className="text-gray-600">登录您的中医智推账户</p>
                </div>

                {/* 错误提示区：有 error 时显示红色提示卡片 */}
                {error && (
                    <div className="flex items-center gap-2 p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-red-700">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* 登录表单 */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* 账号输入框 */}
                    <div>
                        <label className="block text-base font-medium text-gray-700 mb-2">
                            账号
                        </label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                name="account"
                                value={formData.account}
                                onChange={handleChange}
                                placeholder="请输入手机号或邮箱"
                                required
                                className="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors min-h-[56px]"
                            />
                        </div>
                    </div>

                    {/* 密码输入框 */}
                    <div>
                        <label className="block text-base font-medium text-gray-700 mb-2">
                            密码
                        </label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="请输入密码"
                                required
                                minLength={6}
                                className="w-full pl-12 pr-14 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors min-h-[56px]"
                            />
                            {/* 密码显示/隐藏切换按钮 */}
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                {showPassword ? (
                                    <EyeOff className="w-5 h-5" />
                                ) : (
                                    <Eye className="w-5 h-5" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* 记住我 + 忘记密码 */}
                    <div className="flex items-center justify-between text-sm">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary/50"
                            />
                            <span className="text-gray-700">记住我</span>
                        </label>
                        <Link to="/forgot-password" className="text-primary hover:underline">
                            忘记密码？
                        </Link>
                    </div>

                    {/* 提交按钮 */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="btn btn-primary w-full py-4 text-lg min-h-[56px] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <Loader className="w-5 h-5 mr-2 animate-spin" />
                                登录中...
                            </>
                        ) : (
                            '登录'
                        )}
                    </button>
                </form>

                {/* 底部注册入口 */}
                <div className="mt-6 text-center text-gray-600">
                    还没有账户？{' '}
                    <Link to="/register" className="text-primary font-medium hover:underline">
                        立即注册
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Login;
