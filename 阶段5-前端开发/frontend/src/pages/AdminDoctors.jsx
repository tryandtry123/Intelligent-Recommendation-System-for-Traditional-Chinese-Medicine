/**
 * AdminDoctors - 医生入驻审核管理页面
 *
 * 功能说明：
 * - 仅限 admin 角色访问，用于审核医生的入驻申请
 * - 支持按状态（待审核/已通过/已拒绝/全部）筛选申请列表
 * - 点击申请卡片可展开详情弹窗，查看医生的完整申请信息
 * - 对待审核的申请可执行"通过"或"拒绝"操作，并填写审核备注
 *
 * 数据流：
 * 1. 页面加载时校验用户角色，非 admin 重定向至首页
 * 2. 根据当前筛选条件调用 doctorsAPI.getApplications 获取申请列表
 * 3. 点击申请卡片 → 展开详情弹窗，显示医生个人信息、擅长领域、简介
 * 4. 在弹窗内提交审核结果 → 调用 doctorsAPI.reviewApplication
 * 5. 审核完成后关闭弹窗、刷新列表
 *
 * 依赖：
 * - doctorsAPI: 来自 ../services/api，封装了医生相关的所有后端接口
 * - useAuth: 来自 ../contexts/AuthContext，获取当前登录用户信息
 * - framer-motion: 用于筛选标签的动画指示器和弹窗的入场/退场动画
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
    ArrowLeft, CheckCircle, XCircle, Clock, User, Building2,
    Award, Phone, Mail, FileText, Loader2, Search, Filter
} from 'lucide-react';

/**
 * 医生入驻审核页面组件
 *
 * 状态说明：
 * - applications: 医生申请列表数据
 * - loading: 列表加载中状态，显示骨架屏
 * - filter: 当前筛选条件，默认为 'pending'（待审核）
 * - selectedApp: 当前选中的申请对象，用于展开详情弹窗
 * - processing: 审核提交中状态，防止重复提交
 * - reviewNote: 管理员填写的审核备注
 */
const AdminDoctors = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const [selectedApp, setSelectedApp] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [reviewNote, setReviewNote] = useState('');

    /**
     * 副作用：权限校验 + 申请列表获取
     *
     * 触发时机：
     * - 组件首次挂载时
     * - filter（筛选条件）变化时
     * - user（登录用户）变化时（用于处理登录状态刷新）
     *
     * 逻辑：
     * 1. 若当前用户角色非 admin，立即重定向至首页（安全管理）
     * 2. 否则调用 fetchApplications 拉取最新申请列表
     */
    useEffect(() => {
        if (user?.role !== 'admin') {
            navigate('/');
            return;
        }
        fetchApplications();
    }, [filter, user]);

    /**
     * 获取医生入驻申请列表
     *
     * 调用接口：GET /api/doctors/applications?status={filter}
     * 返回数据：{ success: true, data: Application[] }
     *
     * 错误处理：
     * - 接口异常时仅在控制台打印错误，不做用户提示（静默失败）
     * - finally 中统一关闭 loading 状态
     */
    const fetchApplications = async () => {
        try {
            setLoading(true);
            const res = await doctorsAPI.getApplications(filter);
            if (res.data.success) {
                setApplications(res.data.data);
            }
        } catch (error) {
            console.error('获取申请列表失败:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 提交审核结果（通过/拒绝）
     *
     * @param {string} id - 申请记录的唯一 ID
     * @param {string} status - 审核结果，值为 'approved' 或 'rejected'
     *
     * 调用接口：PUT /api/doctors/applications/{id}/review
     * 请求体：{ status, reviewNote }
     *
     * 提交流程：
     * 1. 加锁（processing=true）防止用户重复点击
     * 2. 调用后端审核接口
     * 3. 成功后关闭详情弹窗、清空备注、刷新列表
     * 4. finally 中解锁
     */
    const handleReview = async (id, status) => {
        try {
            setProcessing(true);
            const res = await doctorsAPI.reviewApplication(id, { status, reviewNote });
            if (res.data.success) {
                setSelectedApp(null);
                setReviewNote('');
                fetchApplications();
            }
        } catch (error) {
            console.error('审核失败:', error);
        } finally {
            setProcessing(false);
        }
    };

    /**
     * 根据审核状态返回对应的徽章组件
     *
     * @param {string} status - 审核状态：'pending' | 'approved' | 'rejected'
     * @returns {React.ReactNode} 带有彩色标签和图标的徽章元素
     *
     * 视觉规范：
     * - pending（待审核）：黄色背景 + 时钟图标
     * - approved（已通过）：绿色背景 + 对勾图标
     * - rejected（已拒绝）：红色背景 + 叉号图标
     */
    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        待审核
                    </span>
                );
            case 'approved':
                return (
                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        已通过
                    </span>
                );
            case 'rejected':
                return (
                    <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        已拒绝
                    </span>
                );
            default:
                return null;
        }
    };

    /**
     * 筛选标签配置
     * key: 传递给后端的筛选参数值
     * label: 前端显示的文案
     */
    const filters = [
        { key: 'pending', label: '待审核' },
        { key: 'approved', label: '已通过' },
        { key: 'rejected', label: '已拒绝' },
        { key: 'all', label: '全部' }
    ];

    return (
        <div className="min-h-screen pb-20 bg-gray-50">
            {/* 顶部导航栏 */}
            {/* 使用 sticky 定位使其在滚动时保持在顶部，同时 z-10 保证不被内容覆盖 */}
            <div className="bg-white border-b sticky top-0 z-10">
                {/* 返回按钮 + 页面标题 */}
                <div className="flex items-center gap-3 p-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        aria-label="返回上一页"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-lg font-bold">医生入驻审核</h1>
                </div>

                {/* 状态筛选标签栏 */}
                {/* 使用 flex-1 让每个标签平分宽度，底部 active 指示器使用 motion.div 实现动画 */}
                <div className="flex border-b">
                    {filters.map(f => (
                        <button
                            key={f.key}
                            onClick={() => setFilter(f.key)}
                            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
                                filter === f.key ? 'text-emerald-600' : 'text-gray-500'
                            }`}
                        >
                            {f.label}
                            {/* 活动指示器：layoutId 使其在切换标签时产生平滑的滑动动画 */}
                            {filter === f.key && (
                                <motion.div
                                    layoutId="activeFilter"
                                    className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-emerald-600 rounded-full"
                                />
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* 申请列表主体区域 */}
            <div className="p-4">
                {/* 加载中状态：居中显示旋转加载图标 */}
                {loading ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                    </div>
                ) : applications.length === 0 ? (
                    /**
                     * 空列表状态
                     * 当没有申请记录时显示空状态提示，使用 FileText 图标增强视觉表现
                     */
                    <div className="text-center py-16">
                        <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p className="text-gray-500">暂无申请记录</p>
                    </div>
                ) : (
                    /**
                     * 申请卡片列表
                     * 使用 space-y-4 实现卡片之间的均匀间距
                     * 每个卡片入场时带有延迟动画（delay: index * 0.05），形成依次出现的视觉效果
                     */
                    <div className="space-y-4">
                        {applications.map((app, index) => (
                            <motion.div
                                key={app._id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={() => setSelectedApp(app)}
                                className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                            >
                                {/* 卡片头部：姓名/职称 + 审核状态徽章 */}
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-bold text-lg">{app.name}</h3>
                                            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                                                {app.title}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-500">
                                            {app.hospital} · {app.department}
                                        </p>
                                    </div>
                                    {getStatusBadge(app.status)}
                                </div>

                                {/* 擅长领域标签：最多显示 4 个 */}
                                <div className="flex flex-wrap gap-1.5 mb-3">
                                    {app.specialties.slice(0, 4).map((s, i) => (
                                        <span
                                            key={i}
                                            className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs rounded"
                                        >
                                            {s}
                                        </span>
                                    ))}
                                </div>

                                {/* 底部信息栏：从业年限 + 联系电话 + 申请日期 */}
                                <div className="flex items-center gap-4 text-sm text-gray-400">
                                    <span>{app.experience}年经验</span>
                                    <span>{app.phone}</span>
                                    <span className="text-xs">
                                        {new Date(app.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 申请详情弹窗 */}
            {/* AnimatePresence 使弹窗在卸载时能够正常执行退出动画 */}
            <AnimatePresence>
                {selectedApp && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedApp(null)}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ y: 100 }}
                            animate={{ y: 0 }}
                            exit={{ y: 100 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-t-3xl md:rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
                        >
                            <div className="p-6">
                                {/* 弹窗标题栏：标题 + 状态徽章 */}
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xl font-bold">申请详情</h2>
                                    {getStatusBadge(selectedApp.status)}
                                </div>

                                {/* 基本信息区：使用图标 + 标签 + 值的垂直排列形式 */}
                                <div className="space-y-4 mb-6">
                                    {/* 姓名 / 职称 */}
                                    <div className="flex items-center gap-3">
                                        <User className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">姓名 / 职称</p>
                                            <p className="font-medium">
                                                {selectedApp.name} · {selectedApp.title}
                                            </p>
                                        </div>
                                    </div>
                                    {/* 工作单位 / 科室 */}
                                    <div className="flex items-center gap-3">
                                        <Building2 className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">工作单位</p>
                                            <p className="font-medium">
                                                {selectedApp.hospital} · {selectedApp.department}
                                            </p>
                                        </div>
                                    </div>
                                    {/* 从业年限 / 执业证号 */}
                                    <div className="flex items-center gap-3">
                                        <Award className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">从业年限 / 执业证号</p>
                                            <p className="font-medium">
                                                {selectedApp.experience}年 · {selectedApp.licenseNumber}
                                            </p>
                                        </div>
                                    </div>
                                    {/* 联系方式 */}
                                    <div className="flex items-center gap-3">
                                        <Phone className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">联系方式</p>
                                            <p className="font-medium">
                                                {selectedApp.phone} · {selectedApp.email}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* 擅长领域 */}
                                <div className="mb-4">
                                    <p className="text-sm text-gray-500 mb-2">擅长领域</p>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedApp.specialties.map((s, i) => (
                                            <span
                                                key={i}
                                                className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-sm"
                                            >
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* 个人简介 */}
                                <div className="mb-6">
                                    <p className="text-sm text-gray-500 mb-2">个人简介</p>
                                    <p className="text-gray-700 bg-gray-50 p-3 rounded-xl text-sm">
                                        {selectedApp.introduction}
                                    </p>
                                </div>

                                {/* 审核操作区：仅对"待审核"状态的申请显示 */}
                                {selectedApp.status === 'pending' && (
                                    <>
                                        {/* 审核备注输入框 */}
                                        <div className="mb-4">
                                            <label className="text-sm text-gray-500 mb-2 block">
                                                审核备注（可选）
                                            </label>
                                            <textarea
                                                value={reviewNote}
                                                onChange={(e) => setReviewNote(e.target.value)}
                                                placeholder="填写拒绝原因或通过备注..."
                                                className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                                                rows="2"
                                            />
                                        </div>
                                        {/* 拒绝 / 通过 按钮组 */}
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => handleReview(selectedApp._id, 'rejected')}
                                                disabled={processing}
                                                className="flex-1 py-3 border border-red-200 text-red-600 rounded-xl font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
                                            >
                                                拒绝
                                            </button>
                                            <button
                                                onClick={() => handleReview(selectedApp._id, 'approved')}
                                                disabled={processing}
                                                className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                            >
                                                {processing ? (
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                ) : null}
                                                通过
                                            </button>
                                        </div>
                                    </>
                                )}

                                /**
                                 * 非待审核状态的申请：
                                 * 仅在已有审核备注的情况下显示历史备注记录
                                 * 不显示操作按钮（已审核的申请不可再次修改）
                                 */
                                {selectedApp.status !== 'pending' && selectedApp.reviewNote && (
                                    <div className="p-3 bg-gray-50 rounded-xl">
                                        <p className="text-sm text-gray-500">审核备注</p>
                                        <p className="text-gray-700">{selectedApp.reviewNote}</p>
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

export default AdminDoctors;
