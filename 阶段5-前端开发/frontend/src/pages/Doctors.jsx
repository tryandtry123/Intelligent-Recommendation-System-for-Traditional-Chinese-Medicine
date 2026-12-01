/**
 * Doctors - 名医问诊列表页面
 *
 * 功能说明：
 * - 展示已通过审核的执业医生列表，支持按擅长领域筛选
 * - 支持按医生姓名、医院、擅长领域进行前端实时搜索过滤
 * - 点击医生卡片可展开详情弹窗，查看完整信息和统计数据
 * - 在线医生可发起问诊；离线医生显示"暂不在线"禁用状态
 * - 未登录用户点击问诊时弹出登录提示弹窗
 * - 页面顶部提供"我的问诊记录"和"医生入驻申请"快捷入口
 *
 * 数据流：
 * 1. 页面加载时调用 fetchDoctors 获取医生列表
 * 2. 切换擅长领域筛选时重新调用 fetchDoctors（后端筛选）
 * 3. 搜索框输入时前端实时过滤 filteredDoctors（无需请求）
 * 4. 点击医生卡片 → 展开详情弹窗（数据已在前端，无需请求）
 * 5. 点击"立即咨询" → 未登录弹出登录提示，已登录跳转 /consultation/new?doctorId=xxx
 *
 * 依赖：
 * - doctorsAPI: 来自 ../services/api，封装了医生列表和查询相关接口
 * - useAuth: 来自 ../contexts/AuthContext，获取当前用户登录状态
 * - SkeletonGrid: 来自 ../components/SkeletonCard，列表加载时的骨架屏占位组件
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { buildConsultationStartUrl, SOURCE_LABELS } from '../utils/conversion';
import {
    Search, Star, MessageCircle, Clock, CheckCircle,
    User, Stethoscope, Award, Filter, ChevronRight,
    Heart, Shield, Sparkles, TrendingUp, History, Receipt, Bot, X
} from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';

/**
 * 名医问诊列表页面组件
 *
 * 状态说明：
 * - doctors: 从后端获取的医生原始列表
 * - loading: 接口请求中状态，控制骨架屏显示
 * - searchTerm: 搜索框输入的关键字（前端过滤用）
 * - selectedSpecialty: 当前选中的擅长领域筛选（空字符串表示"全部"）
 * - showLoginModal: 登录提示弹窗展开状态
 * - selectedDoctor: 当前选中的医生对象，用于展开详情弹窗
 *
 * 预设数据：
 * - specialties: 擅长领域筛选选项（含 emoji 图标）
 */
const Doctors = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { isAuthenticated } = useAuth();
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState(searchParams.get('specialty') || '');
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);

    const conversionContext = {
        constitution: searchParams.get('constitution') || '',
        symptoms: searchParams.get('symptoms') || '',
        context: searchParams.get('context') || '',
        source: searchParams.get('source') || 'doctors'
    };
    const hasConversionContext = Boolean(
        conversionContext.constitution || conversionContext.symptoms || conversionContext.context
    );

    /** 擅长领域筛选选项配置：含 emoji 和名称 */
    const specialties = [
        { name: '全部', icon: '🏥' },
        { name: '脾胃病', icon: '🫃' },
        { name: '月经不调', icon: '🌸' },
        { name: '失眠', icon: '😴' },
        { name: '颈椎病', icon: '🦴' },
        { name: '体质调理', icon: '💪' },
        { name: '湿疹', icon: '🩹' },
        { name: '痤疮', icon: '✨' }
    ];

    /**
     * 副作用：擅长领域筛选变化时重新拉取医生列表
     * 搜索词 searchTerm 不加入依赖，因为搜索是纯前端过滤无需请求
     */
    useEffect(() => {
        fetchDoctors();
    }, [selectedSpecialty]);

    /**
     * 获取医生列表
     *
     * 调用接口：GET /api/doctors
     * 查询参数：specialty（可选，传递时后端按该字段筛选）
     * 返回数据：{ success: true, data: Doctor[] }
     *
     * 错误处理：接口异常时仅在控制台打印，列表显示为空
     */
    const fetchDoctors = async () => {
        try {
            setLoading(true);
            const params = {};
            if (selectedSpecialty && selectedSpecialty !== '全部') {
                params.specialty = selectedSpecialty;
            }
            const res = await doctorsAPI.getDoctors(params);
            if (res.data.success) {
                setDoctors(res.data.data);
            }
        } catch (error) {
            console.error('获取医生列表失败:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 前端搜索过滤：对医生姓名、医院、擅长领域进行模糊匹配
     * 不同于筛选，搜索在本地完成，不触发额外请求
     */
    const filteredDoctors = doctors.filter(doctor =>
        doctor.name.includes(searchTerm) ||
        doctor.hospital.includes(searchTerm) ||
        doctor.specialties.some(s => s.includes(searchTerm))
    );

    /**
     * 点击"立即咨询"按钮的处理（权限分流）
     *
     * @param {Object} doctor - 被点击的医生对象
     * @param {Event} e - 原生事件对象，用于阻止事件冒泡
     *
     * 逻辑：
     * - 未登录：弹出登录提示弹窗
     * - 已登录：跳转至 /consultation/new?doctorId={doctor._id}
     */
    const handleConsult = (doctor, e) => {
        e?.stopPropagation();
        if (!isAuthenticated) {
            setShowLoginModal(true);
            return;
        }
        navigate(buildConsultationStartUrl(doctor._id, conversionContext));
    };

    const clearConversionContext = () => {
        const next = new URLSearchParams(searchParams);
        ['constitution', 'symptoms', 'context', 'source'].forEach((k) => next.delete(k));
        setSearchParams(next);
    };

    /** 点击医生卡片：展开详情弹窗（医生数据已在前端，无需额外请求） */
    const viewDoctorDetail = (doctor) => {
        setSelectedDoctor(doctor);
    };

    return (
        <div className="min-h-screen pb-20">
            {/* 页面顶部标题区：松烟深绿 + 琥珀金新中式视觉 */}
            <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-[#16351D] via-[#234F2D] to-[#2F623B]" />
                <div className="absolute inset-0 opacity-30">
                    <div className="absolute top-10 left-10 w-40 h-40 bg-[#E6C79C]/20 rounded-full blur-3xl" />
                    <div className="absolute bottom-10 right-20 w-56 h-56 bg-[#84A968]/25 rounded-full blur-3xl" />
                </div>

                <div className="relative text-white py-12 px-4">
                    <div className="container mx-auto">
                        {/* 快捷入口 */}
                        <div className="flex flex-wrap gap-3 mb-6">
                            {isAuthenticated && (
                                <>
                                    <Link
                                        to="/my-consultations"
                                        className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 hover:bg-white/25 border border-white/20 rounded-full text-sm backdrop-blur-sm transition"
                                    >
                                        <History className="w-4 h-4 text-[#E6C79C]" />
                                        我的问诊记录
                                        <ChevronRight className="w-4 h-4" />
                                    </Link>
                                    <Link
                                        to="/my-orders"
                                        className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 hover:bg-white/25 border border-white/20 rounded-full text-sm backdrop-blur-sm transition"
                                    >
                                        <Receipt className="w-4 h-4 text-[#E6C79C]" />
                                        我的订单
                                        <ChevronRight className="w-4 h-4" />
                                    </Link>
                                </>
                            )}
                            <Link
                                to="/doctor-apply"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#E6C79C] hover:bg-[#f0d8b6] text-[#16351D] rounded-full text-sm font-semibold transition shadow"
                            >
                                <Award className="w-4 h-4" />
                                我是医生，申请入驻
                                <ChevronRight className="w-4 h-4" />
                            </Link>
                        </div>

                        {/* 页面标题 */}
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3.5 bg-white/15 border border-[#E6C79C]/35 rounded-2xl backdrop-blur-sm">
                                <Stethoscope className="w-9 h-9 text-[#E6C79C]" />
                            </div>
                            <div>
                                <h1 className="text-3xl md:text-4xl font-bold !text-white">名医问诊 · AI 预问诊</h1>
                                <p className="text-white/80 text-sm mt-1">支持模拟下单闭环与 AI 预问诊主诉采集，快速匹配对症中医师</p>
                            </div>
                        </div>

                        {/* 顶部统计徽章 */}
                        <div className="flex flex-wrap gap-6 mb-6 text-sm text-white/90">
                            <div className="flex items-center gap-2">
                                <Shield className="w-4 h-4 text-[#E6C79C]" />
                                <span>执业认证</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Bot className="w-4 h-4 text-[#B8E1B4]" />
                                <span>AI 预问诊演示</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Heart className="w-4 h-4 text-[#E6C79C]" />
                                <span>服务评价闭环</span>
                            </div>
                        </div>

                        {/* 搜索框 */}
                        <div className="relative max-w-xl">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="搜索医生姓名、医院或擅长领域..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/95 text-[#1B241E] shadow-xl focus:ring-4 focus:ring-[#E6C79C]/40 outline-none text-base"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* 擅长领域筛选标签栏：横向滚动，底部有 -mt-2 叠压在标题区下方 */}
            <div className="container mx-auto px-4 py-4 -mt-2">
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {specialties.map((specialty) => (
                        <button
                            key={specialty.name}
                            onClick={() => setSelectedSpecialty(specialty.name === '全部' ? '' : specialty.name)}
                            className={`px-4 py-2 rounded-xl text-sm whitespace-nowrap transition flex items-center gap-2 ${(specialty.name === '全部' && !selectedSpecialty) || selectedSpecialty === specialty.name
                                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                                    : 'bg-white text-gray-600 border hover:border-emerald-300 hover:shadow-md'
                                }`}
                        >
                            <span>{specialty.icon}</span>
                            {specialty.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* 医生列表主体区域 */}
            <div className="container mx-auto px-4">
                {hasConversionContext && (
                    <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 text-sm text-emerald-900">
                            <Sparkles className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                            <span>
                                已携带来自「<strong>{SOURCE_LABELS[conversionContext.source] || '站内'}</strong>」的健康记录
                                {conversionContext.constitution && `（体质：${conversionContext.constitution}）`}
                                {conversionContext.context && ` · ${conversionContext.context}`}
                                ，选择下方任意医师即可自动填入主诉下单问诊。
                            </span>
                        </div>
                        <button
                            onClick={clearConversionContext}
                            className="text-xs text-emerald-700 hover:text-emerald-900 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-emerald-100 transition"
                        >
                            <X className="w-3.5 h-3.5" />
                            清除携带信息
                        </button>
                    </div>
                )}
                {loading ? (
                    /* 加载中骨架屏 */
                    <SkeletonGrid count={4} type="card" columns="grid-cols-1 md:grid-cols-2" />
                ) : filteredDoctors.length === 0 ? (
                    /* 搜索/筛选无结果状态 */
                    <div className="text-center py-16">
                        <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                            <User className="w-12 h-12 text-gray-300" />
                        </div>
                        <p className="text-gray-500">暂无符合条件的医生</p>
                        <button
                            onClick={() => setSelectedSpecialty('')}
                            className="mt-4 text-emerald-600 hover:underline"
                        >
                            查看全部医生
                        </button>
                    </div>
                ) : (
                    /* 医生卡片列表：双列网格布局 */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {filteredDoctors.map((doctor, index) => (
                            <motion.div
                                key={doctor._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.08 }}
                                onClick={() => viewDoctorDetail(doctor)}
                                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-xl hover:border-emerald-200 transition-all duration-300 cursor-pointer group"
                            >
                                <div className="flex gap-4">
                                    {/* 头像区：含在线/离线状态标签 */}
                                    <div className="relative flex-shrink-0">
                                        <img
                                            src={doctor.avatar}
                                            alt={doctor.name}
                                            className="w-24 h-24 rounded-2xl object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                        {doctor.isOnline ? (
                                            <span className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-green-500 text-white text-xs rounded-full flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                                                在线
                                            </span>
                                        ) : (
                                            <span className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-gray-400 text-white text-xs rounded-full">
                                                离线
                                            </span>
                                        )}
                                    </div>

                                    {/* 医生基本信息区 */}
                                    <div className="flex-1 min-w-0">
                                        {/* 姓名 + 职称标签 */}
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="text-xl font-bold text-gray-800">{doctor.name}</h3>
                                            <span className="px-2 py-0.5 bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700 text-xs rounded-full font-medium">
                                                {doctor.title}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-500 mb-3 truncate">{doctor.hospital}</p>

                                        {/* 擅长领域标签：最多显示 4 个 */}
                                        <div className="flex flex-wrap gap-1.5 mb-3">
                                            {doctor.specialties.slice(0, 4).map((specialty, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2.5 py-1 bg-gray-50 text-gray-600 text-xs rounded-lg border border-gray-100"
                                                >
                                                    {specialty}
                                                </span>
                                            ))}
                                        </div>

                                        {/* 底部统计数据：评分 + 问诊人次 + 从业年限 */}
                                        <div className="flex items-center gap-4 text-sm">
                                            <span className="flex items-center gap-1 text-yellow-600">
                                                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                                <span className="font-bold">{doctor.rating.toFixed(1)}</span>
                                            </span>
                                            <span className="flex items-center gap-1 text-gray-500">
                                                <MessageCircle className="w-4 h-4" />
                                                {doctor.consultationCount}人问诊
                                            </span>
                                            <span className="flex items-center gap-1 text-gray-500">
                                                <TrendingUp className="w-4 h-4" />
                                                {doctor.experience}年经验
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 底部操作区：问诊费用 + 咨询按钮 */}
                                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                                    <div>
                                        {doctor.consultationFee === 0 ? (
                                            /* 免费问诊标签 */
                                            <div className="flex items-center gap-2">
                                                <span className="text-2xl font-bold text-emerald-600">免费</span>
                                                <span className="text-xs text-gray-400 bg-emerald-50 px-2 py-0.5 rounded">限时优惠</span>
                                            </div>
                                        ) : (
                                            /* 付费问诊价格 */
                                            <div>
                                                <span className="text-sm text-gray-400">问诊费</span>
                                                <span className="text-2xl font-bold text-emerald-600 ml-1">¥{doctor.consultationFee}</span>
                                            </div>
                                        )}
                                    </div>
                                    {/* 咨询按钮：在线立即咨询，离线支持 AI 预问诊预约留单 */}
                                    <button
                                        onClick={(e) => handleConsult(doctor, e)}
                                        className={`px-6 py-3 rounded-xl font-bold transition-all duration-300 ${doctor.isOnline
                                                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:shadow-lg hover:shadow-emerald-200 hover:-translate-y-0.5'
                                                : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                                            }`}
                                    >
                                        {doctor.isOnline ? '立即咨询' : 'AI 预问诊预约'}
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 医生详情弹窗：从底部滑出（移动端）/居中（桌面端） */}
            <AnimatePresence>
                {selectedDoctor && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedDoctor(null)}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ y: 100, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 100, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-t-3xl md:rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
                        >
                            {/* 弹窗头部：渐变 Banner + 头像叠压效果 */}
                            <div className="relative">
                                <div className="h-32 bg-gradient-to-br from-emerald-500 to-teal-600" />
                                <div className="absolute -bottom-12 left-6">
                                    <img
                                        src={selectedDoctor.avatar}
                                        alt={selectedDoctor.name}
                                        className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg"
                                    />
                                </div>
                            </div>

                            {/* 弹窗内容区 */}
                            <div className="pt-14 px-6 pb-6">
                                {/* 姓名 + 职称 + 在线状态 */}
                                <div className="flex items-center gap-2 mb-1">
                                    <h2 className="text-2xl font-bold">{selectedDoctor.name}</h2>
                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-sm rounded-full">
                                        {selectedDoctor.title}
                                    </span>
                                    {selectedDoctor.isOnline && (
                                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                                            在线
                                        </span>
                                    )}
                                </div>
                                <p className="text-gray-500 mb-4">{selectedDoctor.hospital} · {selectedDoctor.department}</p>

                                {/* 三列统计数据：从业年限 / 评分 / 问诊人次 */}
                                <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-2xl">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-emerald-600">{selectedDoctor.experience}</div>
                                        <div className="text-xs text-gray-500">从业年限</div>
                                    </div>
                                    <div className="text-center border-x border-gray-200">
                                        <div className="text-2xl font-bold text-yellow-500">{selectedDoctor.rating}</div>
                                        <div className="text-xs text-gray-500">服务评分</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-blue-500">{selectedDoctor.consultationCount}</div>
                                        <div className="text-xs text-gray-500">问诊人次</div>
                                    </div>
                                </div>

                                {/* 擅长领域 */}
                                <div className="mb-6">
                                    <h3 className="font-bold text-gray-700 mb-2">擅长领域</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedDoctor.specialties.map((s, i) => (
                                            <span key={i} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm">
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* 医生简介 */}
                                <div className="mb-6">
                                    <h3 className="font-bold text-gray-700 mb-2">医生简介</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed">
                                        {selectedDoctor.introduction}
                                    </p>
                                </div>

                                {/* 操作按钮：关闭 + 立即咨询 */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setSelectedDoctor(null)}
                                        className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition"
                                    >
                                        关闭
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            setSelectedDoctor(null);
                                            handleConsult(selectedDoctor, e);
                                        }}
                                        className={`flex-1 py-3 rounded-xl font-bold transition ${selectedDoctor.isOnline
                                                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white'
                                                : 'bg-amber-500 text-white hover:bg-amber-600'
                                            }`}
                                    >
                                        {selectedDoctor.isOnline
                                            ? `立即咨询${selectedDoctor.consultationFee > 0 ? ` (¥${selectedDoctor.consultationFee})` : ''}`
                                            : `AI 预问诊预约${selectedDoctor.consultationFee > 0 ? ` (¥${selectedDoctor.consultationFee})` : ''}`}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 登录提示弹窗：未登录用户点击咨询时显示 */}
            <AnimatePresence>
                {showLoginModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white rounded-3xl p-8 w-full max-w-sm text-center"
                        >
                            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full flex items-center justify-center">
                                <Stethoscope className="w-10 h-10 text-emerald-600" />
                            </div>
                            <h2 className="text-xl font-bold mb-2">请先登录</h2>
                            <p className="text-gray-600 mb-6">登录后即可向专业中医师发起问诊</p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowLoginModal(false)}
                                    className="flex-1 px-4 py-3 text-gray-600 hover:bg-gray-100 rounded-xl transition font-medium"
                                >
                                    取消
                                </button>
                                <button
                                    onClick={() => navigate('/login')}
                                    className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-bold hover:shadow-lg transition"
                                >
                                    去登录
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Doctors;
