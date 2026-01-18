import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Phone, Lock, UserPlus, AlertCircle, Loader, Eye, EyeOff, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Register = () => {
    const navigate = useNavigate();
    const { register } = useAuth();

    // 注册方式: 'phone' 或 'email'
    const [registerType, setRegisterType] = useState('phone');

    const [formData, setFormData] = useState({
        username: '',
        phone: '',
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
    };

    const handleTypeChange = (type) => {
        setRegisterType(type);
        setError('');
    };

    const validateForm = () => {
        if (formData.username.length < 3) {
            setError('用户名至少需要3个字符');
            return false;
        }

        if (registerType === 'phone') {
            if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
                setError('请输入有效的手机号码');
                return false;
            }
        } else {
            if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(formData.email)) {
                setError('请输入有效的邮箱地址');
                return false;
            }
        }

        if (formData.password.length < 6) {
            setError('密码至少需要6个字符');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!validateForm()) return;

        setLoading(true);
        try {
            // 根据注册方式传递不同的参数
            if (registerType === 'phone') {
                await register(formData.username, formData.phone, formData.password, 'phone');
            } else {
                await register(formData.username, formData.email, formData.password, 'email');
            }
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || '注册失败，请稍后重试');
        } finally {
            setLoading(false);
        }
    };

    // 密码强度检查
    const getPasswordStrength = () => {
        const password = formData.password;
        if (!password) return { strength: 0, text: '' };

        let strength = 0;
        if (password.length >= 6) strength++;
        if (password.length >= 8) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^A-Za-z0-9]/.test(password)) strength++;

        const texts = ['', '弱', '一般', '中等', '强', '很强'];
        const colors = ['', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-400', 'bg-green-600'];

        return { strength, text: texts[strength], color: colors[strength] };
    };

    const passwordStrength = getPasswordStrength();

    return (
        <div className="min-h-screen flex items-center justify-center px-4" style={{ paddingTop: '80px', paddingBottom: '40px' }}>
            <div className="glass-card w-full max-w-md p-8 animate-fade-in">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                        <UserPlus className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-primary mb-2">创建账户</h1>
                    <p className="text-gray-600">加入中医智推，开启健康之旅</p>
                </div>

                {/* 注册方式切换 */}
                <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
                    <button
                        type="button"
                        onClick={() => handleTypeChange('phone')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${registerType === 'phone'
                            ? 'bg-white text-primary shadow-sm'
                            : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        <Phone className="w-4 h-4" />
                        手机号注册
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTypeChange('email')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${registerType === 'email'
                            ? 'bg-white text-primary shadow-sm'
                            : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        <Mail className="w-4 h-4" />
                        邮箱注册
                    </button>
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
                            用户名
                        </label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                placeholder="请输入用户名（至少3个字符）"
                                required
                                minLength={3}
                                maxLength={20}
                                className="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors min-h-[56px]"
                            />
                        </div>
                    </div>

                    {/* 手机号/邮箱输入框 - 根据类型显示 */}
                    {registerType === 'phone' ? (
                        <div>
                            <label className="block text-base font-medium text-gray-700 mb-2">
                                手机号码
                            </label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="请输入手机号"
                                    required
                                    maxLength={11}
                                    className="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors min-h-[56px]"
                                />
                            </div>
                        </div>
                    ) : (
                        <div>
                            <label className="block text-base font-medium text-gray-700 mb-2">
                                邮箱地址
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="请输入邮箱地址"
                                    required
                                    className="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors min-h-[56px]"
                                />
                            </div>
                        </div>
                    )}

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
                                placeholder="请输入密码（至少6个字符）"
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
                        {formData.password && (
                            <div className="mt-2 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all ${passwordStrength.color}`}
                                        style={{ width: `${passwordStrength.strength * 20}%` }}
                                    />
                                </div>
                                <span className="text-xs text-gray-500">{passwordStrength.text}</span>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn btn-primary w-full py-4 text-lg min-h-[56px] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <Loader className="w-5 h-5 mr-2 animate-spin" />
                                注册中...
                            </>
                        ) : (
                            '注册'
                        )}
                    </button>
                </form>

                {/* Footer */}
                <div className="mt-6 text-center text-gray-600">
                    已有账户？{' '}
                    <Link to="/login" className="text-primary font-medium hover:underline">
                        立即登录
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Register;
