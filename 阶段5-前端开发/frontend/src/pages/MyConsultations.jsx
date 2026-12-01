/**
 * MyConsultations - 我的问诊记录页面
 *
 * 功能说明：
 * - 展示当前用户所有的问诊记录列表
 * - 支持按状态筛选：全部 / 进行中 / 已结束
 * - 每条记录显示：医生信息、最新消息、问诊状态、创建时间
 * - 点击记录卡片跳转至对应问诊聊天页面（Consultation）
 * - 未登录用户访问自动重定向至登录页
 * - 无记录时显示空状态引导用户去找医生
 *
 * 数据流：
 * 1. 组件挂载时检查登录状态，未登录重定向至登录页
 * 2. 已登录则调用 fetchConsultations 获取当前用户所有问诊记录
 * 3. 切换标签时通过 filteredConsultations 前端过滤显示对应状态的记录
 * 4. 点击卡片 → navigate(/consultation/{id}) 跳转至对应问诊聊天页
 *
 * 依赖：
 * - doctorsAPI: 来自 ../services/api，封装了问诊相关接口
 * - useAuth: 来自 ../contexts/AuthContext，获取 isAuthenticated 判断登录状态
 * - SkeletonGrid: 来自 ../components/SkeletonCard，列表加载骨架屏
 * - framer-motion: 用于标签页底部指示器动画和卡片入场动画
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
    ArrowLeft, MessageCircle, Clock, CheckCircle, XCircle,
    ChevronRight, Stethoscope, Calendar, User, Receipt, Star, Bot
} from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';

/**
 * 我的问诊记录页面组件
 *
 * 状态说明：
 * - consultations: 所有问诊记录列表
 * - loading: 接口请求中状态，控制骨架屏显示
 * - activeTab: 当前筛选标签，'all' | 'active' | 'completed'
 *
 * 筛选逻辑：
 * - 'all'：显示全部记录
 * - 'active'：仅显示状态为 active 的记录
 * - 'completed'：仅显示状态为 completed 的记录
 */
const MyConsultations = () => {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [consultations, setConsultations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all');

    /**
     * 副作用：登录校验 + 数据获取
     *
     * 触发时机：组件首次挂载
     *
     * 逻辑：
     * 1. 未登录：立即重定向至登录页
     * 2. 已登录：调用 fetchConsultations 获取问诊记录
     */
    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        fetchConsultations();
    }, [isAuthenticated]);

    /**
     * 获取当前用户的问诊记录
     *
     * 调用接口：GET /api/doctors/my-consultations
     * 返回数据：{ success: true, data: Consultation[] }
     *
     * 错误处理：接口异常时仅在控制台打印，列表显示为空
     */
    const fetchConsultations = async () => {
        try {
            setLoading(true);
            const res = await doctorsAPI.getMyConsultations();
            if (res.data.success) {
                setConsultations(res.data.data);
            }
        } catch (error) {
            console.error('获取问诊记录失败:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 前端筛选：根据 activeTab 过滤问诊列表
     * 'all' 显示全部，其余按 status 精确匹配
     */
    const filteredConsultations = consultations.filter(c => {
        if (activeTab === 'all') return true;
        return c.status === activeTab;
    });

    /**
     * 根据问诊状态返回对应的展示信息
     *
     * @param {string} status - 问诊状态：'active' | 'completed' | 'cancelled'
     * @returns {Object} { label: 文案, color: 背景色类名, icon: 图标组件 }
     */
    const getStatusInfo = (status) => {
        switch (status) {
            case 'active':
                return { label: '进行中', color: 'bg-green-100 text-green-700', icon: MessageCircle };
            case 'completed':
                return { label: '已结束', color: 'bg-gray-100 text-gray-600', icon: CheckCircle };
            case 'cancelled':
                return { label: '已取消', color: 'bg-red-100 text-red-600', icon: XCircle };
            default:
                return { label: '待处理', color: 'bg-yellow-100 text-yellow-700', icon: Clock };
        }
    };

    /**
     * 格式化日期显示（相对时间）
     *
     * @param {string} dateString - ISO 格式的日期字符串
     * @returns {string} 今天 / 昨天 / N天前 / 缩略日期
     *
     * 规则：
     * - 0 天前 → "今天"
     * - 1 天前 → "昨天"
     * - 2-6 天前 → "N天前"
     * - 7 天及以上 → 格式化为"X月X日"
     */
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return '今天';
        if (diffDays === 1) return '昨天';
        if (diffDays < 7) return `${diffDays}天前`;
        return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
    };

    /** 标签页配置 */
    const tabs = [
        { key: 'all', label: '全部' },
        { key: 'active', label: '进行中' },
        { key: 'completed', label: '已结束' }
    ];

    return (
        <div className="min-h-screen pb-20 bg-gray-50">
            {/* 顶部导航栏 */}
            <div className="bg-white border-b sticky top-0 z-10">
                <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <h1 className="text-lg font-bold">我的问诊</h1>
                    </div>
                    <Link
                        to="/my-orders"
                        className="text-sm text-emerald-600 hover:underline flex items-center gap-1"
                    >
                        <Receipt className="w-4 h-4" />
                        我的订单
                    </Link>
                </div>

                {/* 状态筛选标签页：全部 / 进行中 / 已结束 */}
                <div className="flex border-b">
                    {tabs.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex-1 py-3 text-sm font-medium transition relative ${
                                activeTab === tab.key ? 'text-emerald-600' : 'text-gray-500'
                            }`}
                        >
                            {tab.label}
                            {/* 活动指示器：layoutId 使切换时有滑动动画 */}
                            {activeTab === tab.key && (
                                <motion.div
                                    layoutId="activeTab"
                                    className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-emerald-600 rounded-full"
                                />
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* 问诊记录列表区 */}
            <div className="p-4">
                {loading ? (
                    /* 加载中骨架屏 */
                    <SkeletonGrid count={3} type="horizontal" columns="grid-cols-1" />
                ) : filteredConsultations.length === 0 ? (
                    /* 空列表状态 */
                    <div className="text-center py-16">
                        <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                            <Stethoscope className="w-12 h-12 text-gray-300" />
                        </div>
                        <p className="text-gray-500 mb-4">暂无问诊记录</p>
                        <Link
                            to="/doctors"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition"
                        >
                            去找医生咨询
                            <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>
                ) : (
                    /* 问诊卡片列表 */
                    <div className="space-y-4">
                        {filteredConsultations.map((consultation, index) => {
                            /** 获取当前记录的状态信息和图标 */
                            const statusInfo = getStatusInfo(consultation.status);
                            const StatusIcon = statusInfo.icon;
                            /** 取最新一条消息作为摘要，无消息时显示初始症状 */
                            const lastMessage = consultation.messages?.[consultation.messages.length - 1];

                            return (
                                <motion.div
                                    key={consultation._id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    onClick={() => navigate(`/consultation/${consultation._id}`)}
                                    className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer"
                                >
                                    <div className="flex gap-4">
                                        {/* 医生头像 */}
                                        <img
                                            src={consultation.doctor?.avatar || `https://ui-avatars.com/api/?name=医&background=10b981&color=fff`}
                                            alt=""
                                            className="w-14 h-14 rounded-xl flex-shrink-0"
                                        />

                                        {/* 问诊信息主体 */}
                                        <div className="flex-1 min-w-0">
                                            {/* 医生姓名/职称 + 状态标签 */}
                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className="font-bold text-gray-800">
                                                        {consultation.doctor?.name || '医生'}
                                                    </h3>
                                                    <span className="text-xs text-gray-400">
                                                        {consultation.doctor?.title}
                                                    </span>
                                                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] inline-flex items-center gap-0.5">
                                                        <Bot className="w-3 h-3" />
                                                        AI 预问诊
                                                    </span>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 flex-shrink-0 ${statusInfo.color}`}>
                                                    <StatusIcon className="w-3 h-3" />
                                                    {statusInfo.label}
                                                </span>
                                            </div>

                                            {/* 最后一条消息预览：一行截断 */}
                                            <p className="text-sm text-gray-500 truncate mb-2">
                                                {lastMessage?.content || consultation.symptoms || '暂无消息'}
                                            </p>

                                            {/* 底部：创建时间 + 费用/评价状态 + 箭头指示器 */}
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs text-gray-400 flex items-center gap-1">
                                                        <Calendar className="w-3 h-3" />
                                                        {formatDate(consultation.createdAt)}
                                                    </span>
                                                    <span className="text-xs font-medium text-emerald-600">
                                                        {Number(consultation.fee || 0) === 0
                                                            ? '义诊 ¥0'
                                                            : `¥${Number(consultation.fee).toFixed(2)}`}
                                                    </span>
                                                    {consultation.status === 'completed' && (
                                                        consultation.rating?.ratedAt ? (
                                                            <span className="text-xs text-yellow-600 flex items-center gap-0.5">
                                                                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                                                                {consultation.rating.score}.0
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">
                                                                待评价
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                                <ChevronRight className="w-4 h-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* 底部统计提示：非加载且有数据时显示 */}
            {!loading && filteredConsultations.length > 0 && (
                <div className="text-center py-4 text-sm text-gray-400">
                    共 {filteredConsultations.length} 条问诊记录
                </div>
            )}
        </div>
    );
};

export default MyConsultations;
