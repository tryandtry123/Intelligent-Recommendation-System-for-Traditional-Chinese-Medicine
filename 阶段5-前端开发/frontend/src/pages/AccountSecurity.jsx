/**
 * AccountSecurity - 账户安全与密码管理页面
 *
 * 功能说明：
 * - 修改当前登录账的密码（需校验原密码）
 * - 展示登录历史记录（IP、设备类型、登录时间）
 * - 密码修改成功后自动登出并跳转至登录页
 *
 * 数据流：
 * 1. 页面加载时自动调用 authAPI.getLoginHistory 获取登录历史
 * 2. 用户填写当前密码、新密码、确认密码后提交表单
 * 3. 表单通过前端校验后调用 authAPI.changePassword
 * 4. 修改成功后弹出成功提示，3秒后自动执行 logout 并跳转登录页
 *
 * 依赖：
 * - authAPI: 来自 ../services/api，封装了认证相关的所有后端接口
 * - useAuth: 来自 ../contexts/AuthContext，提供 logout（退出登录）方法
 * - framer-motion: 用于页面淡入动画效果
 * - lucide-react: 提供 Shield/Lock/History 等业务图标
 */

import React, { useState, useEffect } from 'react';
// 引入路由跳转工具
import { useNavigate } from 'react-router-dom';
// 引入图标库
import { Shield, Lock, Eye, EyeOff, AlertCircle, CheckCircle, Loader, History, Globe, Monitor, Smartphone } from 'lucide-react';
// 引入接口
import { authAPI } from '../services/api';
// 引入全局状态里的用户动作（登出功能）
import { useAuth } from '../contexts/AuthContext';

const AccountSecurity = () => {
    // 实例化路由跳转对象
    const navigate = useNavigate();
    // 从全局上下文中结构出 logout（退出登录）方法
    const { logout } = useAuth();
    // 定义表单状态（当前密码、新密码、确认密码）
    //使用一个对象统一管理表单的三个字段，这样就不用写三个独立的 useState 了
    const [formData, setFormData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    //控制三个密码框“明文/密文”切换状态的变量
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    // 错误提示信息
    const [error, setError] = useState('');
    // 成功提示信息
    const [success, setSuccess] = useState('');
    // 提交按钮的加载状态
    const [loading, setLoading] = useState(false);
    // 登录历史记录数据状态
    const [loginHistory, setLoginHistory] = useState([]);
    // 获取登录历史记录的加载状态
    const [historyLoading, setHistoryLoading] = useState(true);

    // 组件挂载时自动获取登录历史记录
    useEffect(() => {
        fetchLoginHistory();
    }, []);

    // 异步获取登录历史记录的函数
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

    // 处理表单输入框内容变化的函数，支持动态处理多个输入框
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        // 每次输入变化时清空之前的错误或成功提示
        setError('');
        setSuccess('');
    };

    // 表单提交前的校验函数，检查输入是否符合各项安全要求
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

    // 处理修改密码表单提交的函数
    const handleSubmit = async (e) => {
        // 阻止表单的默认提交刷新行为
        e.preventDefault();

        // 如果校验不通过则直接结束，不发起网络请求
        if (!validateForm()) return;

        setLoading(true); // 开始加载，禁用提交按钮以防重复提交
        try {
            // 调用接口发送修改密码请求，传递当前密码与新密码
            await authAPI.changePassword({
                currentPassword: formData.currentPassword,
                newPassword: formData.newPassword
            });

            // 设置成功提示信息
            setSuccess('密码修改成功！3秒后将跳转到登录页面...');

            // 密码修改成功，3秒后自动退出当前登录状态并跳转到登录页面重新登录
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

    // 密码强度检测逻辑
    const getPasswordStrength = () => {
        const password = formData.newPassword;
        // 如果未输入新密码，返回默认无强度状态
        if (!password) return { strength: 0, text: '', color: '' };

        let strength = 0;
        // 密码基本长度加分：>=6位
        if (password.length >= 6) strength++;
        // 密码较长加分：>=8位
        if (password.length >= 8) strength++;
        // 包含大写字母加分
        if (/[A-Z]/.test(password)) strength++;
        // 包含数字加分
        if (/[0-9]/.test(password)) strength++;
        // 包含特殊符号加分
        if (/[^A-Za-z0-9]/.test(password)) strength++;

        // 依据得分映射对应的强度文本提示与长条颜色样式
        const texts = ['', '弱', '一般', '中等', '强', '很强'];
        const colors = ['', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-400', 'bg-green-600'];

        return { strength, text: texts[strength], color: colors[strength] };
    };

    const passwordStrength = getPasswordStrength();

    // 解析 User-Agent 获取设备信息及对应图标
    const getDeviceInfo = (ua) => {
        // 无 ua 参数返回默认地球图标及未知设备
        if (!ua) return { icon: Globe, text: '未知设备' };
        // 如果UA字符串包含 mobile 关键字，认为当前是移动端访问
        if (/mobile/i.test(ua)) return { icon: Smartphone, text: '移动端' };
        // 否则默认为桌面端设备
        return { icon: Monitor, text: '桌面端' };
    };

    // 渲染账号安全页面
    return (
        // 外层容器：最小高度占满屏幕，上下内边距 8，左右内边距 4，顶部额外 100px 内边距
        <div className="min-h-screen py-8 px-4" style={{ paddingTop: '100px' }}>
            {/* 主内容区：最大宽度 4xl，水平居中，桌面端 5 列网格布局 */}
            <div className="max-w-4xl mx-auto grid md:grid-cols-5 gap-8">
                {/* 左侧主要区域：修改密码表单占 3 列 */}
                <div className="md:col-span-3">
                    {/* 玻璃卡片：内边距 8，高度撑满父容器，淡入动画 */}
                    <div className="glass-card p-8 animate-fade-in h-full">
                        {/* 头部标题区：图标 + 标题 + 副标题 */}
                        <div className="flex items-center gap-3 mb-8">
                            {/* 图标背景圆 */}
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
                                <Shield className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-primary">账号安全</h1>
                                <p className="text-gray-600 text-sm">修改您的登录密码</p>
                            </div>
                        </div>

                        {/* 错误提示：存在错误时展示红色警告框 */}
                        {error && (
                            <div className="flex items-center gap-2 p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-red-700">
                                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* 成功提示：存在成功消息时展示绿色确认框 */}
                        {success && (
                            <div className="flex items-center gap-2 p-4 mb-6 bg-green-50 border border-green-200 rounded-lg text-green-700">
                                <CheckCircle className="w-5 h-5 flex-shrink-0" />
                                <span>{success}</span>
                            </div>
                        )}

                        {/* 修改密码表单 */}
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* 1. 当前密码输入区域 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    当前密码
                                </label>
                                <div className="relative">
                                    {/* 左侧锁形图标 */}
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
                                    {/* 右侧显隐密码按钮 */}
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            {/* 2. 新密码输入区域与强度进度条 */}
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
                                {/* 密码强度条：输入新密码后展示 */}
                                {formData.newPassword && (
                                    <div className="mt-2 flex items-center gap-2">
                                        {/* 强度进度条背景 */}
                                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                            {/* 强度进度条填充 */}
                                            <div
                                                className={`h-full transition-all ${passwordStrength.color}`}
                                                style={{ width: `${passwordStrength.strength * 20}%` }}
                                            />
                                        </div>
                                        {/* 强度文字提示 */}
                                        <span className="text-xs text-gray-500">{passwordStrength.text}</span>
                                    </div>
                                )}
                            </div>

                            {/* 3. 确认新密码输入区域 */}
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
                                    {/* 右侧：匹配成功图标 + 显隐按钮 */}
                                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                                        {/* 两次密码一致时显示绿色对勾 */}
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

                            {/* 安全提示信息块 */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <p className="text-sm text-gray-700">
                                    <strong>安全提示：</strong>修改密码后，您需要重新登录账户。建议使用包含大小写字母、数字和特殊字符的强密码。
                                </p>
                            </div>

                            {/* 底部操作按钮：取消 与 确认修改 */}
                            <div className="flex gap-4">
                                {/* 取消按钮：返回个人资料页 */}
                                <button
                                    type="button"
                                    onClick={() => navigate('/profile')}
                                    className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    取消
                                </button>
                                {/* 提交按钮：带加载状态 */}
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

                {/* 右侧较窄区域：登录历史记录占 2 列 */}
                <div className="md:col-span-2">
                    <div className="glass-card p-8 animate-fade-in h-full">
                        {/* 登录历史标题区 */}
                        <div className="flex items-center gap-3 mb-6">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-amber-100">
                                <History className="w-5 h-5 text-amber-600" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-800">登录历史</h2>
                        </div>

                        {/* 加载中状态 */}
                        {historyLoading ? (
                            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                                <Loader className="w-8 h-8 animate-spin mb-2" />
                                <p>加载中...</p>
                            </div>
                        ) : loginHistory.length > 0 ? (
                            /* 登录历史列表 */
                            <div className="space-y-4">
                                {loginHistory.map((item, index) => {
                                    // 解析设备信息
                                    const DeviceIcon = getDeviceInfo(item.userAgent).icon;
                                    const deviceText = getDeviceInfo(item.userAgent).text;
                                    return (
                                        /* 单条登录记录卡片 */
                                        <div key={index} className="flex items-start gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-primary/20 transition-colors">
                                            {/* 设备图标 */}
                                            <div className="mt-1 p-2 rounded-lg bg-white shadow-sm">
                                                <DeviceIcon className="w-5 h-5 text-gray-500" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                {/* IP 与 当前标签 */}
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="font-semibold text-gray-800 truncate">{item.ip || '未知 IP'}</span>
                                                    {/* 最新一条记录标记为“当前” */}
                                                    {index === 0 && (
                                                        <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded-full">当前</span>
                                                    )}
                                                </div>
                                                {/* 设备类型 */}
                                                <p className="text-xs text-gray-500 mb-1">{deviceText}</p>
                                                {/* 登录时间 */}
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
                            /* 无记录提示 */
                            <div className="text-center py-12 text-gray-400">
                                <p>暂无登录记录</p>
                            </div>
                        )}

                        {/* 底部安全提示 */}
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

// 导出组件
export default AccountSecurity;
