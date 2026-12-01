/**
 * Consultation - AI 预问诊与模拟下单页面
 *
 * 功能说明：
 * - 新问诊模式（id='new'）：展示医生名片、转化上下文、预填主诉、服务方案选择，下单后唤起模拟收银台支付并进入聊天室
 * - 已有问诊模式（id=问诊ID）：顶部清晰标识 AI 预问诊模式，支持实时消息对话与每 5 秒轮询同步
 * - 结束问诊后支持对本次服务进行 1-5 星评价及标签点评，评价后实时更新医师综合评分
 */

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI, ordersAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatConsultationPrefill, SOURCE_LABELS } from '../utils/conversion';
import PaymentCheckoutModal from '../components/PaymentCheckoutModal';
import {
    ArrowLeft, Send, CheckCircle, Loader2, AlertCircle, Bot,
    Sparkles, ShieldCheck, Star, CreditCard, Receipt
} from 'lucide-react';

const RATING_TAGS = ['回复及时', '辨证思路清晰', '调理建议实用', '指引耐心细致', '流程顺畅'];

const Consultation = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const messagesEndRef = useRef(null);

    const [doctor, setDoctor] = useState(null);
    const [consultation, setConsultation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [showEndModal, setShowEndModal] = useState(false);

    // 新问诊与模拟下单状态
    const [initialSymptoms, setInitialSymptoms] = useState('');
    const [addonCode, setAddonCode] = useState('none');
    const [pendingOrder, setPendingOrder] = useState(null);
    const [showCheckoutModal, setShowCheckoutModal] = useState(false);

    // 服务评价弹窗状态
    const [showRateModal, setShowRateModal] = useState(false);
    const [ratingScore, setRatingScore] = useState(5);
    const [ratingTags, setRatingTags] = useState([]);
    const [ratingComment, setRatingComment] = useState('');
    const [submittingRating, setSubmittingRating] = useState(false);

    const isNewConsultation = id === 'new';
    const doctorId = searchParams.get('doctorId');
    const orderIdParam = searchParams.get('orderId');
    const urlConstitution = searchParams.get('constitution') || '';
    const urlSymptoms = searchParams.get('symptoms') || '';
    const urlContext = searchParams.get('context') || '';
    const urlSource = searchParams.get('source') || 'doctors';

    useEffect(() => {
        if (isNewConsultation && orderIdParam) {
            fetchPendingOrder(orderIdParam);
        } else if (isNewConsultation && doctorId) {
            fetchDoctor(doctorId);
            const prefill = formatConsultationPrefill({
                constitution: urlConstitution,
                symptoms: urlSymptoms,
                context: urlContext
            });
            if (prefill) {
                setInitialSymptoms(prefill);
            }
        } else if (id && id !== 'new') {
            fetchConsultation(id);
        } else {
            setLoading(false);
        }
    }, [id, doctorId, orderIdParam]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        if (consultation && consultation.status === 'active') {
            const interval = setInterval(() => {
                refreshMessages();
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [consultation?._id, consultation?.status]);

    const fetchDoctor = async (targetDoctorId) => {
        try {
            setLoading(true);
            const res = await doctorsAPI.getDoctorById(targetDoctorId);
            if (res.data.success) {
                setDoctor(res.data.data);
            }
        } catch (error) {
            console.error('获取医生信息失败:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPendingOrder = async (targetOrderId) => {
        try {
            setLoading(true);
            const res = await ordersAPI.getOrderById(targetOrderId);
            if (res.data.success) {
                const ord = res.data.data;
                setDoctor(ord.doctor);
                if (ord.status === 'paid' && ord.consultation) {
                    const cId = ord.consultation._id || ord.consultation;
                    navigate(`/consultation/${cId}`, { replace: true });
                    return;
                }
                setInitialSymptoms(ord.symptoms || '');
                setAddonCode(ord.addonCode || 'none');
                setPendingOrder(ord);
                if (ord.status === 'pending') {
                    setShowCheckoutModal(true);
                }
            }
        } catch (error) {
            console.error('获取待支付订单失败:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchConsultation = async (consultationId) => {
        try {
            setLoading(true);
            const res = await doctorsAPI.getConsultationById(consultationId);
            if (res.data.success) {
                setConsultation(res.data.data);
                setDoctor(res.data.data.doctor);
                setMessages(res.data.data.messages || []);
            }
        } catch (error) {
            console.error('获取问诊信息失败:', error);
        } finally {
            setLoading(false);
        }
    };

    const refreshMessages = async () => {
        if (!consultation?._id) return;
        try {
            const res = await doctorsAPI.getConsultationById(consultation._id);
            if (res.data.success) {
                setMessages(res.data.data.messages || []);
                setConsultation(res.data.data);
            }
        } catch (error) {
            console.error('刷新消息失败:', error);
        }
    };

    /**
     * 下单并弹出模拟收银台
     */
    const handleCreateOrderAndPay = async () => {
        if (!initialSymptoms.trim() || !doctor) return;
        try {
            setSending(true);
            const res = await ordersAPI.createOrder({
                doctorId: doctor._id,
                symptoms: initialSymptoms.trim(),
                addonCode,
                source: urlSource
            });
            if (res.data.success) {
                setPendingOrder(res.data.data);
                setShowCheckoutModal(true);
            }
        } catch (error) {
            console.error('创建订单失败:', error);
            alert(error.response?.data?.message || '下单失败，请重试');
        } finally {
            setSending(false);
        }
    };

    const handleOrderPaid = (data) => {
        setShowCheckoutModal(false);
        if (data?.consultation?._id) {
            const newConsultation = data.consultation;
            setConsultation(newConsultation);
            setMessages(newConsultation.messages || []);
            navigate(`/consultation/${newConsultation._id}`, { replace: true });
        }
    };

    const sendMessage = async () => {
        if (!inputMessage.trim() || sending) return;

        const messageContent = inputMessage.trim();
        setInputMessage('');

        const optimisticMessage = {
            sender: 'user',
            content: messageContent,
            type: 'text',
            createdAt: new Date().toISOString()
        };
        setMessages((prev) => [...prev, optimisticMessage]);

        try {
            setSending(true);
            await doctorsAPI.sendMessage(consultation._id, messageContent);
            setTimeout(refreshMessages, 3500);
        } catch (error) {
            console.error('发送消息失败:', error);
        } finally {
            setSending(false);
        }
    };

    const endConsultation = async () => {
        try {
            const res = await doctorsAPI.completeConsultation(consultation._id);
            setConsultation((prev) => ({
                ...prev,
                status: 'completed',
                completedAt: res.data?.data?.completedAt || new Date().toISOString()
            }));
            setShowEndModal(false);
            setShowRateModal(true);
        } catch (error) {
            console.error('结束问诊失败:', error);
        }
    };

    const toggleRatingTag = (tag) => {
        setRatingTags((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
        );
    };

    const submitRating = async () => {
        if (!consultation?._id) return;
        try {
            setSubmittingRating(true);
            const res = await doctorsAPI.rateConsultation(consultation._id, {
                score: ratingScore,
                tags: ratingTags,
                comment: ratingComment
            });
            if (res.data.success) {
                setConsultation((prev) => ({
                    ...prev,
                    rating: res.data.data.rating
                }));
                setShowRateModal(false);
            }
        } catch (error) {
            alert(error.response?.data?.message || '提交评价失败，请重试');
        } finally {
            setSubmittingRating(false);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const formatTime = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    // 分支一：新问诊 - 主诉填写与服务下单页
    if (isNewConsultation && doctor && !consultation) {
        const baseFee = Number(doctor.consultationFee || 0);
        const addonFee = addonCode === 'care_pack' ? 19.9 : 0;
        const totalFee = Number((baseFee + addonFee).toFixed(2));
        const hasConversionContext = Boolean(urlConstitution || urlSymptoms || urlContext);

        return (
            <div className="min-h-screen bg-gray-50 pb-16">
                {/* 顶部导航栏 */}
                <div className="bg-white border-b sticky top-0 z-10">
                    <div className="max-w-3xl mx-auto flex items-center gap-3 p-4">
                        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div className="flex-1">
                            <h1 className="font-bold flex items-center gap-2">
                                向 {doctor.name} {doctor.title} 发起 AI 预问诊
                            </h1>
                            <p className="text-sm text-gray-500">{doctor.hospital} · {doctor.department}</p>
                        </div>
                        <Link to="/my-orders" className="text-xs text-emerald-600 hover:underline flex items-center gap-1">
                            <Receipt className="w-3.5 h-3.5" />
                            我的订单
                        </Link>
                    </div>
                </div>

                <div className="max-w-3xl mx-auto p-4 space-y-4">
                    {/* AI 预问诊模式清晰标识 */}
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                        <Bot className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-amber-900 leading-relaxed">
                            <span className="font-bold">AI 预问诊服务说明：</span>
                            下单后将进入智能预问诊室，由系统 AI 助手先协助整理您的体质与主诉资料并给出日常调护参考；演示环境支付流程为模拟下单，不会发生真实扣款。
                        </div>
                    </div>

                    {/* 医生信息卡片 */}
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                        <div className="flex gap-4 mb-3">
                            <img src={doctor.avatar} alt={doctor.name} className="w-16 h-16 rounded-xl object-cover" />
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-bold text-lg">{doctor.name}</h3>
                                    <span className={`text-xs px-2.5 py-0.5 rounded-full ${
                                        doctor.isOnline
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-gray-100 text-gray-500'
                                    }`}>
                                        {doctor.isOnline ? '在线接诊' : '离线 · 支持 AI 预问诊留单'}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-500">{doctor.title} · {doctor.hospital}</p>
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {doctor.specialties?.slice(0, 4).map((s, i) => (
                                        <span key={i} className="text-xs px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded">
                                            {s}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-3">{doctor.introduction}</p>
                    </div>

                    {/* 转化上下文提示 */}
                    {hasConversionContext && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-sm text-emerald-800 flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <span>
                                已自动带入您在【{SOURCE_LABELS[urlSource] || '站内'}】的相关记录，您可在下方继续补充或微调描述。
                            </span>
                        </div>
                    )}

                    {/* 服务方案选择 */}
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-3">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2">
                            <CreditCard className="w-5 h-5 text-emerald-600" />
                            选择咨询服务方案
                        </h3>

                        <div className="grid sm:grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setAddonCode('none')}
                                className={`p-4 rounded-2xl border-2 text-left transition ${
                                    addonCode === 'none'
                                        ? 'border-emerald-500 bg-emerald-50/40'
                                        : 'border-gray-100 hover:border-gray-200'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-bold text-gray-800">标准 AI 预问诊</span>
                                    <span className="font-bold text-emerald-600">
                                        {baseFee === 0 ? '免费' : `¥${baseFee}`}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500">
                                    包含主诉采集、症状脉络整理及基础养生方向指引
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => setAddonCode('care_pack')}
                                className={`p-4 rounded-2xl border-2 text-left transition relative ${
                                    addonCode === 'care_pack'
                                        ? 'border-amber-500 bg-amber-50/40'
                                        : 'border-gray-100 hover:border-gray-200'
                                }`}
                            >
                                <span className="absolute -top-2.5 right-3 px-2 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold rounded-full">
                                    推荐增值服务
                                </span>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-bold text-gray-800">深度调理方案包</span>
                                    <span className="font-bold text-amber-600">
                                        {baseFee === 0 ? '¥19.9' : `¥${(baseFee + 19.9).toFixed(1)}`}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500">
                                    在预问诊基础上，附带饮食起居重点梳理与完整存档标签（+¥19.9）
                                </p>
                            </button>
                        </div>
                    </div>

                    {/* 症状描述表单 */}
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                        <h3 className="font-bold mb-3 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-emerald-600" />
                            请描述您的症状与诉求
                        </h3>
                        <textarea
                            value={initialSymptoms}
                            onChange={(e) => setInitialSymptoms(e.target.value)}
                            placeholder={'请详细描述您的症状，包括：\n1. 主要不适部位和感受\n2. 症状持续时间\n3. 是否有其他伴随症状及既往体质情况...'}
                            rows={6}
                            className="w-full p-3.5 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none text-sm"
                        />

                        <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <div className="text-xs text-gray-400">订单总额（模拟支付）</div>
                                <div className="text-2xl font-bold text-emerald-600">
                                    {totalFee === 0 ? '¥0.00（限时义诊）' : `¥${totalFee.toFixed(2)}`}
                                </div>
                            </div>
                            <button
                                onClick={handleCreateOrderAndPay}
                                disabled={!initialSymptoms.trim() || sending}
                                className="sm:w-auto w-full px-8 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-bold disabled:bg-gray-300 disabled:from-gray-300 disabled:to-gray-300 flex items-center justify-center gap-2 shadow-lg shadow-emerald-200 hover:shadow-xl transition"
                            >
                                {sending ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        创建订单中...
                                    </>
                                ) : totalFee === 0 ? (
                                    '确认下单并开启问诊'
                                ) : (
                                    `提交订单并去支付 (¥${totalFee.toFixed(2)})`
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <PaymentCheckoutModal
                    isOpen={showCheckoutModal}
                    order={pendingOrder}
                    onClose={() => setShowCheckoutModal(false)}
                    onPaid={handleOrderPaid}
                />
            </div>
        );
    }

    // 分支二：问诊聊天界面
    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            {/* 顶部导航栏 */}
            <div className="bg-white border-b sticky top-0 z-10">
                <div className="max-w-4xl mx-auto flex items-center gap-3 p-4">
                    <button onClick={() => navigate('/doctors')} className="p-2 hover:bg-gray-100 rounded-full">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="flex-1 flex items-center gap-3 min-w-0">
                        <img src={doctor?.avatar} alt="" className="w-10 h-10 rounded-full flex-shrink-0" />
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="font-bold truncate">{doctor?.name} {doctor?.title}</h1>
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800 inline-flex items-center gap-1">
                                    <Bot className="w-3 h-3" />
                                    AI 预问诊
                                </span>
                                {consultation?.addonCode === 'care_pack' && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-700">
                                        深度调理包
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                                {consultation?.status === 'active' ? (
                                    <span className="flex items-center gap-1 text-emerald-600">
                                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                        预问诊进行中
                                    </span>
                                ) : consultation?.status === 'cancelled' ? (
                                    <span className="text-red-500">已退款/取消</span>
                                ) : (
                                    <span className="flex items-center gap-1 text-gray-500">
                                        <CheckCircle className="w-3 h-3 text-gray-400" />
                                        已结束
                                    </span>
                                )}
                                {consultation?.order?.orderNo && (
                                    <span className="text-gray-400 font-mono">· {consultation.order.orderNo}</span>
                                )}
                            </p>
                        </div>
                    </div>
                    {consultation?.status === 'active' && (
                        <button
                            onClick={() => setShowEndModal(true)}
                            className="text-sm px-3 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition"
                        >
                            结束并评价
                        </button>
                    )}
                </div>

                {/* 固定 AI 预问诊安全提示条 */}
                <div className="bg-amber-50/90 border-t border-amber-100 px-4 py-2">
                    <div className="max-w-4xl mx-auto flex items-center gap-2 text-xs text-amber-800">
                        <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0" />
                        <span>
                            当前为 <strong>AI 预问诊辅助演示模式</strong>：由智能助手收集病史与提供日常调护建议，内容仅作健康参考，不替代执业医师线下面诊及处方。
                        </span>
                    </div>
                </div>
            </div>

            {/* 消息列表区域 */}
            <div className="flex-1 overflow-y-auto p-4">
                <div className="max-w-4xl mx-auto space-y-4">
                    {messages.map((message, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div className={`flex gap-2 max-w-[82%] ${message.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                                <img
                                    src={message.sender === 'user'
                                        ? `https://ui-avatars.com/api/?name=${user?.username || 'U'}&background=10b981&color=fff`
                                        : doctor?.avatar
                                    }
                                    alt=""
                                    className="w-8 h-8 rounded-full flex-shrink-0"
                                />
                                <div>
                                    {message.sender === 'doctor' && (
                                        <div className="text-[11px] text-amber-700 font-medium mb-1 flex items-center gap-1">
                                            <Bot className="w-3 h-3" />
                                            AI 预问诊助手（{doctor?.name}）
                                        </div>
                                    )}
                                    <div className={`p-3.5 rounded-2xl ${
                                        message.sender === 'user'
                                            ? 'bg-emerald-600 text-white rounded-br-sm'
                                            : 'bg-white text-gray-800 rounded-bl-sm shadow-sm border border-gray-100'
                                    }`}>
                                        <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
                                    </div>
                                    <p className={`text-xs text-gray-400 mt-1 ${message.sender === 'user' ? 'text-right' : ''}`}>
                                        {formatTime(message.createdAt)}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* 底部区域：输入区 / 结束与评价区 */}
            {consultation?.status === 'active' ? (
                <div className="bg-white border-t p-4">
                    <div className="max-w-4xl mx-auto flex gap-2">
                        <input
                            type="text"
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                            placeholder="补充描述您的症状、持续时间或生活习惯..."
                            className="flex-1 px-4 py-2.5 border rounded-full focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                        />
                        <button
                            onClick={sendMessage}
                            disabled={!inputMessage.trim() || sending}
                            className="p-3 bg-emerald-600 text-white rounded-full disabled:bg-gray-300 hover:bg-emerald-700 transition"
                        >
                            {sending ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Send className="w-5 h-5" />
                            )}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="bg-white border-t p-5">
                    <div className="max-w-4xl mx-auto">
                        {consultation?.status === 'completed' && consultation?.rating?.ratedAt ? (
                            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-bold text-emerald-800 text-sm">您的服务评价</span>
                                        <div className="flex items-center gap-0.5">
                                            {[1, 2, 3, 4, 5].map((s) => (
                                                <Star
                                                    key={s}
                                                    className={`w-4 h-4 ${
                                                        s <= consultation.rating.score
                                                            ? 'fill-yellow-400 text-yellow-400'
                                                            : 'text-gray-300'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                    {consultation.rating.tags?.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 mb-1">
                                            {consultation.rating.tags.map((t, i) => (
                                                <span key={i} className="px-2 py-0.5 bg-white text-emerald-700 text-xs rounded-full border border-emerald-200">
                                                    {t}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    {consultation.rating.comment && (
                                        <p className="text-xs text-gray-600">{consultation.rating.comment}</p>
                                    )}
                                </div>
                                <Link
                                    to="/doctors"
                                    className="px-4 py-2 bg-emerald-600 text-white text-sm rounded-xl font-medium text-center hover:bg-emerald-700 transition"
                                >
                                    返回名医列表
                                </Link>
                            </div>
                        ) : consultation?.status === 'completed' ? (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4">
                                <div>
                                    <p className="font-bold text-amber-900 text-sm">本次 AI 预问诊已结束</p>
                                    <p className="text-xs text-amber-700">欢迎为本次服务打分，帮助我们与医师团队持续改进体验</p>
                                </div>
                                <button
                                    onClick={() => setShowRateModal(true)}
                                    className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-bold rounded-xl shadow hover:shadow-md transition flex items-center gap-1.5"
                                >
                                    <Star className="w-4 h-4" />
                                    立即评价服务
                                </button>
                            </div>
                        ) : (
                            <div className="text-center text-gray-500 text-sm">当前问诊已关闭</div>
                        )}
                    </div>
                </div>
            )}

            {/* 结束问诊确认弹窗 */}
            <AnimatePresence>
                {showEndModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            className="bg-white rounded-2xl p-6 w-full max-w-sm"
                        >
                            <h3 className="text-lg font-bold mb-2">确认结束本次问诊？</h3>
                            <p className="text-gray-600 text-sm mb-4">结束后将保存本次对话记录并进入服务评价环节。</p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowEndModal(false)}
                                    className="flex-1 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                                >
                                    继续沟通
                                </button>
                                <button
                                    onClick={endConsultation}
                                    className="flex-1 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium"
                                >
                                    结束并评价
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 服务评价弹窗 */}
            <AnimatePresence>
                {showRateModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.92, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.92, opacity: 0 }}
                            className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl"
                        >
                            <h3 className="text-xl font-bold text-gray-800 text-center">为本次预问诊服务评分</h3>
                            <p className="text-xs text-gray-500 text-center mt-1">
                                您的评价将同步更新 {doctor?.name} 的平台综合口碑评分
                            </p>

                            {/* 星级选择 */}
                            <div className="flex items-center justify-center gap-2 my-5">
                                {[1, 2, 3, 4, 5].map((score) => (
                                    <button
                                        key={score}
                                        type="button"
                                        onClick={() => setRatingScore(score)}
                                        className="p-1 transition-transform hover:scale-110"
                                    >
                                        <Star
                                            className={`w-9 h-9 ${
                                                score <= ratingScore
                                                    ? 'fill-yellow-400 text-yellow-400'
                                                    : 'text-gray-200'
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>

                            {/* 快捷标签 */}
                            <div className="flex flex-wrap gap-2 justify-center mb-4">
                                {RATING_TAGS.map((tag) => {
                                    const active = ratingTags.includes(tag);
                                    return (
                                        <button
                                            key={tag}
                                            type="button"
                                            onClick={() => toggleRatingTag(tag)}
                                            className={`px-3 py-1 rounded-full text-xs border transition ${
                                                active
                                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-medium'
                                                    : 'bg-gray-50 border-gray-200 text-gray-600'
                                            }`}
                                        >
                                            {tag}
                                        </button>
                                    );
                                })}
                            </div>

                            <textarea
                                value={ratingComment}
                                onChange={(e) => setRatingComment(e.target.value)}
                                placeholder="写下您的使用体验或建议（选填）..."
                                rows={3}
                                className="w-full p-3 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                            />

                            <div className="flex gap-3 mt-5">
                                <button
                                    type="button"
                                    onClick={() => setShowRateModal(false)}
                                    className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm"
                                >
                                    稍后评价
                                </button>
                                <button
                                    type="button"
                                    onClick={submitRating}
                                    disabled={submittingRating}
                                    className="flex-[1.4] py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl text-sm font-bold shadow hover:shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60"
                                >
                                    {submittingRating && <Loader2 className="w-4 h-4 animate-spin" />}
                                    提交评价
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Consultation;
