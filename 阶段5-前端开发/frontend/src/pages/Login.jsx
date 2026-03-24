import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, Lock, LogIn, AlertCircle, Loader, Eye, EyeOff, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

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

    // 从本地存储读取记住的账号
    useEffect(() => {
        const savedAccount = localStorage.getItem('rememberedAccount');
        if (savedAccount) {
            setFormData(prev => ({ ...prev, account: savedAccount }));
            setRememberMe(true);
        }
    }, []);

    // 如果已登录，跳转到首页
    useEffect(() => {
        if (isAuthenticated) {
            navigate('/');
        }
    }, [isAuthenticated, navigate]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // 简单验证：非空即可，具体格式由后端或更复杂的正则判断
        if (!formData.account.trim()) {
            setError('请输入手机号码或邮箱');
            return;
        }

        setLoading(true);

        try {
            // 处理"记住我"功能
            if (rememberMe) {
                localStorage.setItem('rememberedAccount', formData.account);
            } else {
                localStorage.removeItem('rememberedAccount');
            }

            // 传入 account 字段，后端会自动识别是 phone 还是 email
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
            {/* Background decorative elements */}
            <div className="absolute top-0 left-0 w-64 h-64 bg-primary/5 rounded-full -ml-32 -mt-32 blur-3xl"></div>
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mb-32 blur-3xl"></div>

            {/* Branded header */}
            <div className="text-center mb-6 relative z-10">
                <div className="text-5xl mb-2">🌿</div>
                <h2 className="text-lg font-medium text-primary/70">中医智推 · TCM AI</h2>
            </div>

            <div className="glass-card w-full max-w-md p-8 animate-fade-in relative z-10">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                        <LogIn className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-primary mb-2">欢迎回来</h1>
                    <p className="text-gray-600">登录您的中医智推账户</p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="flex items-center gap-2 p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-red-700">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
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

                    <div>
                        <label className="block text-base font-medium text-gray-700 mb-2">
                            密码
                        </label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="请输入密码"
                                required
                                minLength={6}
                                className="w-full pl-12 pr-14 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors min-h-[56px]"
                            />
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

                    {/* Remember Me & Forgot Password */}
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

                {/* Footer */}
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
