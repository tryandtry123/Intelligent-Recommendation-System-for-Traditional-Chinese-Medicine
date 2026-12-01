import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../services/api';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User, Phone, Calendar, UserCircle, Save, AlertCircle, CheckCircle2,
    Heart, Sparkles, Camera, Activity, BookOpen, History,
    ChevronRight, Shield, Star, TrendingUp, Stethoscope, LogOut, Receipt, MessageCircle, ShieldAlert, ScrollText
} from 'lucide-react';

/**
 * Profile - 个人中心页面
 *
 * 功能说明：
 * - 展示当前登录用户的头像、用户名、联系方式、体质与个人统计信息
 * - 支持编辑个人资料，包括用户名、年龄、性别、体质等字段
 * - 支持上传头像，上传成功后立即更新本地显示并同步保存到后端
 * - 支持查看收藏方剂列表，并在弹窗中取消收藏
 * - 提供快捷入口，跳转到智能辨证、诊断历史、中医知识、账号安全等页面
 * - 支持退出登录，并在确认后跳转回登录页
 *
 * 数据流：
 * 1. 从 AuthContext 中读取 user、updateProfile、logout
 * 2. user 变化时自动回填 formData，并调用 fetchStats 获取统计数据
 * 3. 用户编辑表单后通过 handleChange 更新本地状态，不立即请求后端
 * 4. 点击保存或上传头像时调用 updateProfile，同步更新后端与全局用户信息
 * 5. 点击收藏统计卡片时调用 getFavorites，获取收藏方剂后在弹窗中展示
 * 6. 弹窗中点击取消收藏后，调用 toggleFavorite 并同步更新本地收藏列表和统计值
 *
 * 依赖：
 * - useAuth: 来自 ../contexts/AuthContext，提供用户信息、资料更新和退出登录能力
 * - authAPI: 来自 ../services/api，封装了统计、收藏、头像上传等接口
 * - useNavigate / Link: 来自 react-router-dom，处理页面跳转与快捷入口
 * - Framer Motion: 用于页面卡片、按钮、弹窗的动画表现
 * - lucide-react: 提供头像、体质、表单、操作按钮等图标
 */

// 体质描述与配色映射，用于展示体质卡片、标签、提示文案和视觉主题
const constitutionInfo = {
    '平和质': { color: 'from-emerald-400 to-green-500', emoji: '🌿', desc: '阴阳气血调和，体质平衡', lightBg: 'bg-emerald-50', textColor: 'text-emerald-700' },
    '气虚质': { color: 'from-amber-400 to-yellow-500', emoji: '💨', desc: '气力不足，容易疲乏', lightBg: 'bg-amber-50', textColor: 'text-amber-700' },
    '阳虚质': { color: 'from-blue-400 to-cyan-500', emoji: '❄️', desc: '阳气不足，畏寒怕冷', lightBg: 'bg-blue-50', textColor: 'text-blue-700' },
    '阴虚质': { color: 'from-orange-400 to-red-500', emoji: '🔥', desc: '阴液亏少，口干手热', lightBg: 'bg-orange-50', textColor: 'text-orange-700' },
    '痰湿质': { color: 'from-slate-400 to-gray-500', emoji: '💧', desc: '痰湿凝聚，体形偏胖', lightBg: 'bg-slate-50', textColor: 'text-slate-700' },
    '湿热质': { color: 'from-yellow-400 to-orange-500', emoji: '🌡️', desc: '湿热内蕴，面油易痘', lightBg: 'bg-yellow-50', textColor: 'text-yellow-700' },
    '血瘀质': { color: 'from-purple-400 to-violet-500', emoji: '🩸', desc: '血行不畅，肤色晦暗', lightBg: 'bg-purple-50', textColor: 'text-purple-700' },
    '血虚质': { color: 'from-rose-400 to-red-500', emoji: '🌺', desc: '血液亏虚，面色苍白头晕', lightBg: 'bg-rose-50', textColor: 'text-rose-700' },
    '气郁质': { color: 'from-indigo-400 to-blue-500', emoji: '😔', desc: '气机郁滞，情绪低落', lightBg: 'bg-indigo-50', textColor: 'text-indigo-700' },
    '特禀质': { color: 'from-pink-400 to-rose-500', emoji: '🌸', desc: '先天禀赋异常，易过敏', lightBg: 'bg-pink-50', textColor: 'text-pink-700' }
};

const CHRONIC_CONDITION_OPTIONS = ['高血压', '心脏病', '糖尿病', '肝肾功能不全', '胃溃疡'];

// 个人中心快捷入口配置，用于渲染顶部功能导航卡片
const quickActions = [
    { icon: Stethoscope, label: '智能辨证', path: '/recommend', color: 'from-primary to-emerald-500' },
    { icon: ScrollText, label: '调养卷轴', path: '/report', color: 'from-[#9B6C33] to-[#C49152]' },
    { icon: MessageCircle, label: '我的问诊', path: '/my-consultations', color: 'from-teal-500 to-emerald-500' },
    { icon: Receipt, label: '问诊订单', path: '/my-orders', color: 'from-rose-500 to-orange-500' },
    { icon: History, label: '诊断历史', path: '/history', color: 'from-amber-500 to-orange-500' },
    { icon: BookOpen, label: '中医知识', path: '/knowledge', color: 'from-blue-500 to-cyan-500' },
    { icon: Shield, label: '账号安全', path: '/account-security', color: 'from-indigo-500 to-purple-500' }
];

const Profile = () => {
    const navigate = useNavigate();
    const { user, updateProfile, logout } = useAuth();

    /**
     * 个人中心页面组件
     *
     * 状态说明：
     * - formData: 个人资料表单数据，含 username、constitution、profile
     * - stats: 用户统计信息，含 diagnosisCount 和 favoriteCount
     * - loading: 保存资料时的提交状态
     * - uploading: 上传头像时的加载状态
     * - message: 页面内反馈提示，包含 success / error 两种类型
     * - showFavorites: 控制“我的收藏”弹窗开关
     * - favoritePrescriptions: 收藏方剂列表数据源
     * - loadingFavorites: 收藏方剂列表的拉取状态
     * - fileInputRef: 隐藏文件上传框引用，用于手动触发头像选择
     */
    const [formData, setFormData] = useState({
        username: '',
        constitution: '',
        profile: {
            gender: '',
            age: '',
            avatar: ''
        },
        healthProfile: {
            isPregnant: false,
            isLactating: false,
            allergies: '',
            chronicConditions: []
        }
    });
    const [stats, setStats] = useState({
        diagnosisCount: 0,
        favoriteCount: 0
    });
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [showFavorites, setShowFavorites] = useState(false);
    const [favoritePrescriptions, setFavoritePrescriptions] = useState([]);
    const [loadingFavorites, setLoadingFavorites] = useState(false);
    const fileInputRef = useRef(null);

    /**
     * 副作用：监听全局用户信息变化
     *
     * 处理逻辑：
     * - 将 user 中的资料回填到本地表单
     * - 当用户已登录时，顺带拉取个人统计信息
     */
    useEffect(() => {
        if (user) {
            setFormData({
                username: user.username || '',
                constitution: user.constitution || '',
                profile: {
                    gender: user.profile?.gender || '',
                    age: user.profile?.age || '',
                    avatar: user.profile?.avatar || '/avatars/default.jpg'
                },
                healthProfile: {
                    isPregnant: Boolean(user.healthProfile?.isPregnant),
                    isLactating: Boolean(user.healthProfile?.isLactating),
                    allergies: Array.isArray(user.healthProfile?.allergies)
                        ? user.healthProfile.allergies.join('、')
                        : '',
                    chronicConditions: Array.isArray(user.healthProfile?.chronicConditions)
                        ? user.healthProfile.chronicConditions
                        : []
                }
            });
            fetchStats();
        }
    }, [user]);

    /**
     * 获取用户统计信息
     *
     * 调用接口：authAPI.getUserStats()
     * 返回数据：{ success: true, data: { diagnosisCount, favoriteCount } }
     *
     * 用途：
     * - 顶部信息卡展示诊断记录数
     * - 顶部信息卡展示收藏方剂数
     */
    const fetchStats = async () => {
        try {
            const res = await authAPI.getUserStats();
            if (res.data.success) {
                setStats(res.data.data);
            }
        } catch (error) {
            console.error('获取统计数据失败:', error);
        }
    };

    /**
     * 打开收藏弹窗并获取收藏方剂列表
     *
     * 交互顺序：
     * 1. 先打开弹窗并显示加载状态
     * 2. 调用 authAPI.getFavorites 获取收藏数据
     * 3. 请求结束后关闭 loadingFavorites
     */
    const handleShowFavorites = async () => {
        setShowFavorites(true);
        setLoadingFavorites(true);
        try {
            const res = await authAPI.getFavorites();
            if (res.data.success) {
                setFavoritePrescriptions(res.data.data);
            }
        } catch (error) {
            console.error('获取收藏列表失败:', error);
        } finally {
            setLoadingFavorites(false);
        }
    };

    /**
     * 取消收藏指定方剂
     *
     * @param {string} id 方剂 ID
     *
     * 更新策略：
     * - 调用 toggleFavorite 接口切换收藏状态
     * - 本地移除弹窗中的对应方剂
     * - 同步减少顶部展示的收藏数量
     */
    const handleRemoveFavorite = async (id) => {
        try {
            await authAPI.toggleFavorite(id);
            setFavoritePrescriptions(prev => prev.filter(p => p._id !== id));
            setStats(prev => ({ ...prev, favoriteCount: prev.favoriteCount - 1 }));
        } catch (error) {
            console.error('取消收藏失败:', error);
        }
    };

    /**
     * 统一处理表单字段变化
     *
     * @param {React.ChangeEvent<HTMLInputElement>} e 输入事件对象
     *
     * 字段规则：
     * - 普通字段如 username 直接写入 formData
     * - 嵌套字段如 profile.age、profile.gender 写入 formData.profile
     */
    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name.startsWith('profile.')) {
            const field = name.split('.')[1];
            setFormData(prev => ({
                ...prev,
                profile: {
                    ...prev.profile,
                    [field]: value
                }
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    /**
     * 触发隐藏文件选择框
     *
     * 用于点击头像右下角相机按钮时，唤起系统文件选择窗口。
     */
    const handleAvatarClick = () => {
        fileInputRef.current.click();
    };

    /**
     * 处理头像文件选择
     *
     * @param {React.ChangeEvent<HTMLInputElement>} e 文件选择事件对象
     *
     * 处理流程：
     * 1. 校验文件是否存在、是否为图片、大小是否超过 5MB
     * 2. 调用 authAPI.uploadAvatar 上传头像文件
     * 3. 将返回的头像地址写入本地 formData，立即刷新页面显示
     * 4. 调用 updateProfile 将头像地址保存到后端
     * 5. 最后清空 input，避免重复选择同一文件时不触发 onChange
     */
    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // 验证文件类型
        if (!file.type.startsWith('image/')) {
            setMessage({ type: 'error', text: '请上传图片文件' });
            return;
        }

        // 验证文件大小 (5MB)
        if (file.size > 5 * 1024 * 1024) {
            setMessage({ type: 'error', text: '图片大小不能超过 5MB' });
            return;
        }

        setUploading(true);
        try {
            // 1. 上传图片
            const uploadRes = await authAPI.uploadAvatar(file);
            const avatarUrl = uploadRes.data.url;

            // 2. 更新用户资料
            const newProfile = {
                ...formData,
                profile: {
                    ...formData.profile,
                    avatar: avatarUrl
                }
            };

            // 立即更新本地状态以显示新头像
            setFormData(newProfile);

            // 3. 保存到后端
            await updateProfile(newProfile);
            setMessage({ type: 'success', text: '头像更新成功！' });
        } catch (error) {
            console.error('上传头像失败:', error);
            setMessage({
                type: 'error',
                text: error.response?.data?.message || '头像上传失败，请稍后重试'
            });
        } finally {
            setUploading(false);
            // 清空 input 防止重复选择同一文件不触发 onChange
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    /**
     * 提交个人资料表单
     *
     * @param {React.FormEvent<HTMLFormElement>} e 表单提交事件对象
     *
     * 提交行为：
     * - 阻止表单默认刷新
     * - 调用 updateProfile 保存 formData
     * - 根据结果展示成功或失败提示
     */
    const toggleChronicCondition = (cond) => {
        setFormData((prev) => {
            const exists = prev.healthProfile.chronicConditions.includes(cond);
            return {
                ...prev,
                healthProfile: {
                    ...prev.healthProfile,
                    chronicConditions: exists
                        ? prev.healthProfile.chronicConditions.filter((c) => c !== cond)
                        : [...prev.healthProfile.chronicConditions, cond]
                }
            };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            const payload = {
                ...formData,
                healthProfile: {
                    isPregnant: Boolean(formData.healthProfile.isPregnant),
                    isLactating: Boolean(formData.healthProfile.isLactating),
                    allergies: String(formData.healthProfile.allergies || '')
                        .split(/[,，、\s]+/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    chronicConditions: formData.healthProfile.chronicConditions
                }
            };
            await updateProfile(payload);
            setMessage({ type: 'success', text: '个人资料更新成功！' });
        } catch (error) {
            setMessage({
                type: 'error',
                text: error.response?.data?.message || '更新失败，请稍后再试。'
            });
        } finally {
            setLoading(false);
        }
    };

    // 当前选中体质对应的展示信息，用于头部标签和左侧体质卡片
    const selectedConstitution = formData.constitution;
    const constitutionData = selectedConstitution ? constitutionInfo[selectedConstitution] : null;

    // 体质选项列表：用于右侧表单中的体质按钮组（含血虚质，与后端全量枚举对齐）
    const constitutionOptions = [
        '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
        '湿热质', '血瘀质', '血虚质', '气郁质', '特禀质'
    ];

    // 页面整体与子元素动画配置
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    /**
     * 获取可用头像地址
     *
     * @param {string} url 原始头像地址
     * @returns {string} 可直接用于 img 标签的头像 URL
     *
     * 处理规则：
     * - 无值时返回默认头像
     * - 完整 http 地址直接返回
     * - 旧相对路径数据统一回退默认头像，避免云端环境资源失效
     */
    const getAvatarUrl = (url) => {
        if (!url) return '/avatars/default.jpg';
        // 如果已经是完整的 URL（包括 COS 的 URL），直接返回
        if (url.startsWith('http')) return url;
        // 如果是相对路径（旧数据），返回默认头像
        // 因为云端服务器的本地文件会丢失
        return '/avatars/default.jpg';
    };

    return (
        <div className="min-h-screen py-8 px-4">
            <motion.div
                className="max-w-6xl mx-auto"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                {/* 顶部信息卡：新中式深松烟绿主题 */}
                <motion.div
                    variants={itemVariants}
                    className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#17351D] via-[#234F2D] to-[#346840] p-8 mb-8 shadow-2xl border border-[#E6C79C]/25"
                >
                    {/* 背景装饰 */}
                    <div className="absolute inset-0 overflow-hidden">
                        <div className="absolute -top-1/2 -right-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
                        <div className="absolute -bottom-1/2 -left-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
                        <div className="absolute top-0 left-0 w-full h-full bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')] opacity-30"></div>
                    </div>

                    <div className="relative flex flex-col md:flex-row items-center gap-8">
                        {/* 头像 */}
                        <div className="relative group">
                            <div className="w-32 h-32 rounded-full bg-white/20 backdrop-blur-sm p-1.5 ring-4 ring-white/30">
                                <div className="w-full h-full rounded-full bg-gradient-to-br from-white/90 to-white/70 flex items-center justify-center overflow-hidden">
                                    {formData.profile.avatar && formData.profile.avatar !== '/avatars/default.jpg' ? (
                                        <img
                                            src={getAvatarUrl(formData.profile.avatar)}
                                            alt="Avatar"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <span className="text-5xl font-bold text-primary/30">
                                            {formData.username?.charAt(0)?.toUpperCase() || 'U'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept="image/*"
                                className="hidden"
                            />
                            <motion.button
                                onClick={handleAvatarClick}
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.95 }}
                                disabled={uploading}
                                className="absolute bottom-0 right-0 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-primary hover:bg-gray-50 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {uploading ? (
                                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <Camera className="w-5 h-5" />
                                )}
                            </motion.button>
                        </div>

                        {/* 用户信息区：显示用户名、联系方式与当前体质标签 */}
                        <div className="text-center md:text-left flex-1">
                            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                                {formData.username || '用户'}
                            </h1>
                            <p className="text-white/80 text-lg mb-4">{user?.phone || user?.email}</p>

                            {/* 体质标签 */}
                            {constitutionData && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur-sm border border-white/30"
                                >
                                    <span className="text-2xl">{constitutionData.emoji}</span>
                                    <span className="text-white font-semibold">{selectedConstitution}</span>
                                </motion.div>
                            )}
                        </div>

                        {/* 统计信息区：展示诊断记录、收藏方剂数量与年龄 */}
                        <div className="flex gap-6 md:gap-8">
                            <div className="text-center">
                                <div className="text-3xl font-bold text-white">{stats.diagnosisCount}</div>
                                <div className="text-white/70 text-sm">诊断记录</div>
                            </div>
                            <div
                                className="text-center cursor-pointer hover:bg-white/10 rounded-xl px-4 py-2 transition-colors"
                                onClick={handleShowFavorites}
                                title="点击查看收藏列表"
                            >
                                <div className="text-3xl font-bold text-white">{stats.favoriteCount}</div>
                                <div className="text-white/70 text-sm">收藏方剂</div>
                            </div>
                            <div className="text-center">
                                <div className="text-3xl font-bold text-white">
                                    {formData.profile.age || '--'}
                                </div>
                                <div className="text-white/70 text-sm">年龄</div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* 快捷入口区：渲染常用功能跳转卡片 */}
                <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
                    {quickActions.map((action, index) => (
                        <Link key={index} to={action.path}>
                            <motion.div
                                whileHover={{ scale: 1.02, y: -4 }}
                                whileTap={{ scale: 0.98 }}
                                className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm hover:shadow-xl transition-all cursor-pointer group border border-gray-100"
                            >
                                <div className={`absolute inset-0 bg-gradient-to-r ${action.color} opacity-0 group-hover:opacity-5 transition-opacity`}></div>
                                <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${action.color} flex items-center justify-center mb-3 shadow-lg`}>
                                    <action.icon className="w-6 h-6 text-white" />
                                </div>
                                <h3 className="font-bold text-gray-800 group-hover:text-primary transition-colors">
                                    {action.label}
                                </h3>
                                <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                            </motion.div>
                        </Link>
                    ))}
                </motion.div>

                {/* 主内容区：左侧体质信息卡 + 右侧个人资料编辑表单 */}
                <div className="grid lg:grid-cols-3 gap-8">
                    {/* 左侧体质卡片：展示体质结果、说明与养生建议 */}
                    <motion.div variants={itemVariants} className="lg:col-span-1">
                        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                        <Heart className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-gray-800">我的体质</h2>
                                        <p className="text-xs text-gray-400">中医体质辨识</p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6">
                                {constitutionData ? (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-center"
                                    >
                                        <div className={`w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-r ${constitutionData.color} flex items-center justify-center shadow-lg`}>
                                            <span className="text-5xl">{constitutionData.emoji}</span>
                                        </div>
                                        <h3 className="text-2xl font-bold text-gray-800 mb-2">{selectedConstitution}</h3>
                                        <p className="text-gray-500 mb-6">{constitutionData.desc}</p>

                                        <div className={`${constitutionData.lightBg} rounded-2xl p-4`}>
                                            <div className="flex items-center justify-center gap-2 mb-2">
                                                <Star className={`w-4 h-4 ${constitutionData.textColor}`} />
                                                <span className={`text-sm font-semibold ${constitutionData.textColor}`}>养生建议</span>
                                            </div>
                                            <p className="text-sm text-gray-600">根据您的体质特点，建议适当调理饮食起居，保持身心平衡。</p>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <div className="text-center py-8">
                                        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                                            <Sparkles className="w-10 h-10 text-gray-300" />
                                        </div>
                                        <p className="text-gray-400 mb-4">尚未设置体质信息</p>
                                        <Link
                                            to="/recommendation"
                                            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
                                        >
                                            <Stethoscope className="w-4 h-4" />
                                            立即测试
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>

                    </motion.div>

                    {/* 右侧资料表单：编辑体质、用户名、年龄、性别等个人资料 */}
                    <motion.div variants={itemVariants} className="lg:col-span-2">
                        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                        <UserCircle className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-gray-800">编辑资料</h2>
                                        <p className="text-xs text-gray-400">更新您的个人信息</p>
                                    </div>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                                {/* 体质选择 */}
                                <div className="space-y-3">
                                    <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                        <Heart className="w-4 h-4 text-primary" />
                                        体质类型
                                    </label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {constitutionOptions.map(option => {
                                            const info = constitutionInfo[option];
                                            const isSelected = formData.constitution === option;
                                            return (
                                                <motion.button
                                                    key={option}
                                                    type="button"
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    onClick={() => setFormData(prev => ({ ...prev, constitution: option }))}
                                                    className={`relative p-3 rounded-xl border-2 transition-all ${isSelected
                                                        ? 'border-primary bg-primary/5 shadow-md'
                                                        : 'border-gray-100 hover:border-gray-200 bg-white'
                                                        }`}
                                                >
                                                    <div className="text-center">
                                                        <span className="text-2xl block mb-1">{info.emoji}</span>
                                                        <span className={`text-sm font-medium ${isSelected ? 'text-primary' : 'text-gray-600'}`}>
                                                            {option}
                                                        </span>
                                                    </div>
                                                    {isSelected && (
                                                        <motion.div
                                                            layoutId="selectedIndicator"
                                                            className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center"
                                                        >
                                                            <CheckCircle2 className="w-3 h-3 text-white" />
                                                        </motion.div>
                                                    )}
                                                </motion.button>
                                            );
                                        })}
                                    </div>
                                    <p className="text-xs text-gray-400 flex items-center gap-1">
                                        <Sparkles className="w-3 h-3" />
                                        可通过「智能辨证」测试获取，或手动选择
                                    </p>
                                </div>

                                {/* 基本信息 */}
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                            <User className="w-4 h-4" />
                                            用户名
                                        </label>
                                        <input
                                            type="text"
                                            name="username"
                                            value={formData.username}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-gray-50 focus:bg-white"
                                            placeholder="请输入用户名"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                            <Phone className="w-4 h-4" />
                                            手机号码
                                        </label>
                                        <input
                                            type="tel"
                                            value={user?.phone}
                                            disabled
                                            className="w-full px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-100 text-gray-400 cursor-not-allowed outline-none"
                                        />
                                        <p className="text-[10px] text-gray-400">手机号码暂不支持修改</p>
                                    </div>
                                </div>

                                {/* 详细资料 */}
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                            <Calendar className="w-4 h-4" />
                                            年龄
                                        </label>
                                        <input
                                            type="number"
                                            name="profile.age"
                                            value={formData.profile.age}
                                            onChange={handleChange}
                                            min="1"
                                            max="120"
                                            className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-gray-50 focus:bg-white"
                                            placeholder="请输入年龄"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                            <UserCircle className="w-4 h-4" />
                                            性别
                                        </label>
                                        <div className="flex gap-3">
                                            {[
                                                { value: '男', icon: '👨' },
                                                { value: '女', icon: '👩' },
                                                { value: '其他', icon: '🧑' }
                                            ].map((option) => (
                                                <label key={option.value} className="flex-1">
                                                    <input
                                                        type="radio"
                                                        name="profile.gender"
                                                        value={option.value}
                                                        checked={formData.profile.gender === option.value}
                                                        onChange={handleChange}
                                                        className="sr-only peer"
                                                    />
                                                    <div className="text-center py-3.5 rounded-xl border-2 border-gray-100 cursor-pointer peer-checked:bg-primary/5 peer-checked:border-primary peer-checked:text-primary hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                                                        <span>{option.icon}</span>
                                                        <span className="font-medium">{option.value}</span>
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* 用药安全与禁忌档案 */}
                                <div className="p-5 rounded-2xl bg-amber-50/50 border border-amber-200/70 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-bold text-amber-900 flex items-center gap-2">
                                            <ShieldAlert className="w-4 h-4 text-amber-600" />
                                            用药安全与人群禁忌档案
                                        </label>
                                        <span className="text-xs text-amber-700">用于智能推荐自动拦截高风险方剂</span>
                                    </div>

                                    <div className="flex flex-wrap gap-3">
                                        <label className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 cursor-pointer transition text-sm ${
                                            formData.healthProfile.isPregnant
                                                ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                                                : 'border-gray-200 bg-white text-gray-600'
                                        }`}>
                                            <input
                                                type="checkbox"
                                                checked={formData.healthProfile.isPregnant}
                                                onChange={(e) => setFormData((prev) => ({
                                                    ...prev,
                                                    healthProfile: { ...prev.healthProfile, isPregnant: e.target.checked }
                                                }))}
                                                className="sr-only"
                                            />
                                            <span>🤰 处于孕期</span>
                                        </label>

                                        <label className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 cursor-pointer transition text-sm ${
                                            formData.healthProfile.isLactating
                                                ? 'border-amber-500 bg-amber-100/70 text-amber-800 font-semibold'
                                                : 'border-gray-200 bg-white text-gray-600'
                                        }`}>
                                            <input
                                                type="checkbox"
                                                checked={formData.healthProfile.isLactating}
                                                onChange={(e) => setFormData((prev) => ({
                                                    ...prev,
                                                    healthProfile: { ...prev.healthProfile, isLactating: e.target.checked }
                                                }))}
                                                className="sr-only"
                                            />
                                            <span>🤱 处于哺乳期</span>
                                        </label>
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold text-gray-600 mb-2">基础慢病史（可多选）</div>
                                        <div className="flex flex-wrap gap-2">
                                            {CHRONIC_CONDITION_OPTIONS.map((cond) => {
                                                const active = formData.healthProfile.chronicConditions.includes(cond);
                                                return (
                                                    <button
                                                        key={cond}
                                                        type="button"
                                                        onClick={() => toggleChronicCondition(cond)}
                                                        className={`px-3 py-1.5 rounded-full text-xs border transition ${
                                                            active
                                                                ? 'bg-[#234F2D] text-white border-[#234F2D] font-semibold'
                                                                : 'bg-white text-gray-600 border-gray-200 hover:border-[#234F2D]/40'
                                                        }`}
                                                    >
                                                        {cond}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold text-gray-600 mb-1.5">已知药物/中药材过敏史</div>
                                        <input
                                            type="text"
                                            value={formData.healthProfile.allergies}
                                            onChange={(e) => setFormData((prev) => ({
                                                ...prev,
                                                healthProfile: { ...prev.healthProfile, allergies: e.target.value }
                                            }))}
                                            placeholder="如：青霉素、花粉、附子、川芎（多个请用逗号或顿号分隔）"
                                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                        />
                                    </div>
                                </div>

                                {/* 提示信息：展示保存资料或上传头像后的成功/失败结果 */}
                                <AnimatePresence>
                                    {message.text && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10, height: 0 }}
                                            animate={{ opacity: 1, y: 0, height: 'auto' }}
                                            exit={{ opacity: 0, y: -10, height: 0 }}
                                            className={`flex items-center gap-3 p-4 rounded-xl ${message.type === 'success'
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                                : 'bg-red-50 text-red-700 border border-red-100'
                                                }`}
                                        >
                                            {message.type === 'success' ? (
                                                <CheckCircle2 className="w-5 h-5" />
                                            ) : (
                                                <AlertCircle className="w-5 h-5" />
                                            )}
                                            <span className="text-sm font-medium">{message.text}</span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* 操作按钮区：保存资料与退出登录 */}
                                <div className="pt-4 flex flex-wrap items-center gap-4">
                                    <motion.button
                                        type="submit"
                                        disabled={loading}
                                        whileHover={{ scale: loading ? 1 : 1.02 }}
                                        whileTap={{ scale: loading ? 1 : 0.98 }}
                                        className={`w-full md:w-auto px-10 py-4 bg-gradient-to-r from-[#234F2D] to-[#3E7249] text-white rounded-xl font-bold shadow-lg shadow-[#234F2D]/25 hover:shadow-xl transition-all flex items-center justify-center gap-2 ${loading ? 'opacity-70 cursor-not-allowed' : ''
                                            }`}
                                    >
                                        {loading ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <Save className="w-5 h-5" />
                                        )}
                                        <span>{loading ? '保存中...' : '保存资料'}</span>
                                    </motion.button>

                                    <motion.button
                                        type="button"
                                        onClick={() => {
                                            if (window.confirm('确定要退出登录吗？')) {
                                                logout();
                                                navigate('/login');
                                            }
                                        }}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="w-full md:w-auto px-10 py-4 border-2 border-red-100 text-red-500 rounded-xl font-bold hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                                    >
                                        <LogOut className="w-5 h-5" />
                                        退出登录
                                    </motion.button>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                </div>
            </motion.div>

            {/* 收藏方剂弹窗：显示已收藏方剂列表，支持取消收藏 */}
            <AnimatePresence>
                {showFavorites && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                        onClick={() => setShowFavorites(false)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                        <Heart className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-gray-800">我的收藏</h2>
                                        <p className="text-xs text-gray-400">共 {favoritePrescriptions.length} 个方剂</p>
                                    </div>
                                </div>
                                <button onClick={() => setShowFavorites(false)} className="text-gray-400 hover:text-gray-600 text-2xl font-light">&times;</button>
                            </div>

                            <div className="overflow-y-auto max-h-[60vh] p-6">
                                {loadingFavorites ? (
                                    <div className="flex justify-center py-12">
                                        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                ) : favoritePrescriptions.length === 0 ? (
                                    <div className="text-center py-12 text-gray-400">
                                        <Heart className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                                        <p>还没有收藏任何方剂</p>
                                        <p className="text-sm mt-1">在「智能辨证」推荐结果中可以收藏方剂</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {favoritePrescriptions.map((p) => (
                                            <div key={p._id} className="bg-gray-50 rounded-2xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
                                                <div className="flex items-start justify-between mb-3">
                                                    <div>
                                                        <h3 className="text-lg font-bold text-gray-800">{p.name}</h3>
                                                        <span className="inline-block px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full mt-1">{p.category || '经典方'}</span>
                                                    </div>
                                                    <button
                                                        onClick={() => handleRemoveFavorite(p._id)}
                                                        className="text-red-400 hover:text-red-600 transition-colors p-1"
                                                        title="取消收藏"
                                                    >
                                                        <Heart className="w-5 h-5 fill-current" />
                                                    </button>
                                                </div>
                                                {p.functions && (
                                                    <p className="text-sm text-gray-600 mb-2"><span className="font-medium text-gray-700">功效：</span>{p.functions}</p>
                                                )}
                                                {p.indications && (
                                                    <p className="text-sm text-gray-500"><span className="font-medium text-gray-600">主治：</span>{Array.isArray(p.indications) ? p.indications.join('、') : p.indications}</p>
                                                )}
                                                {p.composition && p.composition.length > 0 && (
                                                    <p className="text-sm text-gray-500 mt-1"><span className="font-medium text-gray-600">组成：</span>{p.composition.map(c => c.herbName ? `${c.herbName} ${c.dosage || ''}`.trim() : String(c)).join('、')}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Profile;
