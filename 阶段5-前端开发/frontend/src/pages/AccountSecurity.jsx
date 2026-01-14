import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, Eye, EyeOff, AlertCircle, CheckCircle, Loader, History, Globe, Monitor, Smartphone } from 'lucide-react';
import { authAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const AccountSecurity = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();

    const [formData, setFormData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const [loginHistory, setLoginHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);

    useEffect(() => {
        fetchLoginHistory();
    }, []);

    const fetchLoginHistory = async () => {
        try {
            const res = await authAPI.getLoginHistory();
            if (res.data.success) {
                setLoginHistory(res.data.data);
            }
        } catch (err) {
            console.error('获取登录历史失败:', err);
        } finally {
            setHistoryLoading(false);
        }
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
        setSuccess('');
    };

    const validateForm = () => {
        if (!formData.currentPassword) {
            setError('请输入当前密码');
            return false;
        }
        if (formData.newPassword.length < 6) {
            setError('新密码至少需要6个字符');
            return false;
        }
        if (formData.newPassword === formData.currentPassword) {
            setError('新密码不能与当前密码相同');
            return false;
        }
        if (formData.newPassword !== formData.confirmPassword) {
            setError('两次输入的新密码不一致');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);
        try {
            await authAPI.changePassword({
                currentPassword: formData.currentPassword,
                newPassword: formData.newPassword
            });

            setSuccess('密码修改成功！3秒后将跳转到登录页面...');

            // 3秒后退出登录并跳转
            setTimeout(() => {
                logout();
                navigate('/login');
            }, 3000);
        } catch (err) {
            setError(err.response?.data?.message || '密码修改失败，请稍后重试');
        } finally {
            setLoading(false);
        }
    };

    // 密码强度检测
    const getPasswordStrength = () => {
        const password = formData.newPassword;
        if (!password) return { strength: 0, text: '', color: '' };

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

    // 解析 User-Agent 获取设备信息
    const getDeviceInfo = (ua) => {
        if (!ua) return { icon: Globe, text: '未知设备' };
        if (/mobile/i.test(ua)) return { icon: Smartphone, text: '移动端' };
        return { icon: Monitor, text: '桌面端' };
    };

    return (
        <div className="min-h-screen py-8 px-4" style={{ paddingTop: '100px' }}>
            <div className="max-w-4xl mx-auto grid md:grid-cols-5 gap-8">
                {/* Left Column: Change Password */}
                <div className="md:col-span-3">
                    <div className="glass-card p-8 animate-fade-in h-full">
                        {/* Header */}
                        <div className="flex items-center gap-3 mb-8">
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
                                <Shield className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-primary">账号安全</h1>
                                <p className="text-gray-600 text-sm">修改您的登录密码</p>
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="flex items-center gap-2 p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-red-700">
                                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Success Message */}
                        {success && (
                            <div className="flex items-center gap-2 p-4 mb-6 bg-green-50 border border-green-200 rounded-lg text-green-700">
                                <CheckCircle className="w-5 h-5 flex-shrink-0" />
                                <span>{success}</span>
                            </div>
                        )}

                        {/* Change Password Form */}
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Current Password */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    当前密码
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input
                                        type={showCurrentPassword ? "text" : "password"}
                                        name="currentPassword"
                                        value={formData.currentPassword}
                                        onChange={handleChange}
                                        placeholder="请输入当前密码"
                                        required
                                        className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            {/* New Password */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    新密码
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        name="newPassword"
                                        value={formData.newPassword}
                                        onChange={handleChange}
                                        placeholder="请输入新密码（至少6个字符）"
                                        required
                                        minLength={6}
                                        className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                                {formData.newPassword && (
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

                            {/* Confirm New Password */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    确认新密码
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="请再次输入新密码"
                                        required
                                        className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
                                    />
                                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                                        {formData.confirmPassword && formData.newPassword === formData.confirmPassword && (
                                            <CheckCircle className="w-5 h-5 text-green-500" />
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="text-gray-400 hover:text-gray-600 transition-colors"
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Security Notice */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <p className="text-sm text-gray-700">
                                    <strong>安全提示：</strong>修改密码后，您需要重新登录账户。建议使用包含大小写字母、数字和特殊字符的强密码。
                                </p>
                            </div>

                            {/* Buttons */}
                            <div className="flex gap-4">
                                <button
                                    type="button"
                                    onClick={() => navigate('/profile')}
                                    className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    取消
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 btn btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? (
                                        <>
                                            <Loader className="w-5 h-5 mr-2 animate-spin" />
                                            修改中...
                                        </>
                                    ) : (
                                        '确认修改'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Right Column: Login History */}
                <div className="md:col-span-2">
                    <div className="glass-card p-8 animate-fade-in h-full">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-amber-100">
                                <History className="w-5 h-5 text-amber-600" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-800">登录历史</h2>
                        </div>

                        {historyLoading ? (
                            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                                <Loader className="w-8 h-8 animate-spin mb-2" />
                                <p>加载中...</p>
                            </div>
                        ) : loginHistory.length > 0 ? (
                            <div className="space-y-4">
                                {loginHistory.map((item, index) => {
                                    const DeviceIcon = getDeviceInfo(item.userAgent).icon;
                                    const deviceText = getDeviceInfo(item.userAgent).text;
                                    return (
                                        <div key={index} className="flex items-start gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-primary/20 transition-colors">
                                            <div className="mt-1 p-2 rounded-lg bg-white shadow-sm">
                                                <DeviceIcon className="w-5 h-5 text-gray-500" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="font-semibold text-gray-800 truncate">{item.ip || '未知 IP'}</span>
                                                    {index === 0 && (
                                                        <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded-full">当前</span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-500 mb-1">{deviceText}</p>
                                                <p className="text-[10px] text-gray-400">
                                                    {new Date(item.timestamp).toLocaleString('zh-CN', {
                                                        year: 'numeric',
                                                        month: '2-digit',
                                                        day: '2-digit',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-400">
                                <p>暂无登录记录</p>
                            </div>
                        )}

                        <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-100">
                            <p className="text-xs text-amber-700 leading-relaxed">
                                <strong>提示：</strong>如果您发现异常登录记录，请立即修改密码并联系客服。
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AccountSecurity;
