/**
 * Consultation - 医生在线问诊页面
 *
 * 功能说明：
 * - 支持两种模式：发起新问诊（id='new'）和继续已有问诊（id=问诊ID）
 * - 新问诊模式：选择医生后填写症状描述，发起后进入聊天界面
 * - 已有问诊模式：展示历史消息记录，医生回复后自动刷新
 * - 消息支持乐观更新：用户发送消息时立即显示，后台异步等待医生回复
 * - 问诊状态分为 active（进行中）和 completed（已结束）
 * - 进行中的问诊每 5 秒自动刷新消息列表
 * - 用户可随时结束问诊，结束后不可再发送消息
 *
 * 数据流：
 * 1. id='new' + doctorId 参数 → 获取医生信息 → 显示症状填写页
 * 2. 填写症状并提交 → 创建问诊记录 → URL 更新为真实问诊 ID → 进入聊天页
 * 3. 进入聊天页后：加载问诊详情和消息列表
 * 4. 发送消息：乐观更新 UI → 调用接口 → 4 秒后刷新获取医生回复
 * 5. 问诊 active 状态时：每 5 秒定时调用 refreshMessages 保持同步
 * 6. 结束问诊：调用 completeConsultation → 更新本地状态为 completed
 *
 * 依赖：
 * - doctorsAPI: 来自 ../services/api，封装问诊相关的所有后端接口
 * - useAuth: 来自 ../contexts/AuthContext，获取当前登录用户信息
 * - framer-motion: 用于消息入场动画和结束确认弹窗动画
 */

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
    ArrowLeft, Send, Image, MoreVertical, CheckCircle,
    Clock, User, Loader2, X, AlertCircle
} from 'lucide-react';

/**
 * 在线问诊页面组件
 *
 * 状态说明：
 * - doctor: 当前问诊医生的完整信息
 * - consultation: 当前问诊记录（含状态、消息列表等）
 * - messages: 消息列表数据
 * - inputMessage: 输入框中的消息文本
 * - loading: 初始加载状态
 * - sending: 消息发送中状态（防止重复提交）
 * - showEndModal: 结束问诊确认弹窗
 * - initialSymptoms: 新问诊时用户填写的初始症状描述
 *
 * 路由参数：
 * - id: 'new' 表示新问诊，否则为已有问诊的 ID
 * - searchParams.doctorId: 仅在新问诊时传递，用于获取医生信息
 */
const Consultation = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    /** 用于自动滚动到底部的 DOM 引用 */
    const messagesEndRef = useRef(null);

    const [doctor, setDoctor] = useState(null);
    const [consultation, setConsultation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [showEndModal, setShowEndModal] = useState(false);
    const [initialSymptoms, setInitialSymptoms] = useState('');

    /** 判断是否为发起新问诊的场景（id 为字符串 'new'） */
    const isNewConsultation = id === 'new';
    /** 从 URL 查询参数中获取医生 ID */
    const doctorId = searchParams.get('doctorId');

    /**
     * 副作用：初始化数据获取
     *
     * 路由组合逻辑：
     * - isNewConsultation + doctorId → 获取医生信息（显示症状填写页）
     * - id 存在且不为 'new' → 获取已有问诊详情（显示聊天页）
     */
    useEffect(() => {
        if (isNewConsultation && doctorId) {
            fetchDoctor(doctorId);
        } else if (id && id !== 'new') {
            fetchConsultation(id);
        }
    }, [id, doctorId]);

    /**
     * 副作用：消息列表变化时自动滚动到底部
     * 每次 messages 数组更新时都将滚动区域定位到最新消息
     */
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    /**
     * 副作用：定时刷新消息（仅对 active 状态的问诊生效）
     *
     * 轮询机制：
     * - 每 5 秒调用 refreshMessages 拉取最新消息
     * - 问诊结束后（status !== 'active'）自动清除定时器
     * - 避免对已结束的会话浪费网络请求
     */
    useEffect(() => {
        if (consultation && consultation.status === 'active') {
            const interval = setInterval(() => {
                refreshMessages();
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [consultation]);

    /**
     * 获取医生信息（用于新问诊场景）
     *
     * 调用接口：GET /api/doctors/{doctorId}
     * 返回数据：{ success: true, data: Doctor }
     */
    const fetchDoctor = async (doctorId) => {
        try {
            const res = await doctorsAPI.getDoctorById(doctorId);
            if (res.data.success) {
                setDoctor(res.data.data);
            }
        } catch (error) {
            console.error('获取医生信息失败:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 获取已有问诊详情（用于继续问诊场景）
     *
     * 调用接口：GET /api/consultations/{consultationId}
     * 返回数据：{ success: true, data: { doctor, messages, status, ... } }
     *
     * 同时设置 doctor、consultation 和 messages 三个状态
     */
    const fetchConsultation = async (consultationId) => {
        try {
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

    /**
     * 刷新消息列表（用于轮询和发送后更新）
     * 仅在 consultation 存在时调用，避免无效请求
     */
    const refreshMessages = async () => {
        if (!consultation?._id) return;
        try {
            const res = await doctorsAPI.getConsultationById(consultation._id);
            if (res.data.success) {
                setMessages(res.data.data.messages || []);
            }
        } catch (error) {
            console.error('刷新消息失败:', error);
        }
    };

    /**
     * 发起新问诊
     *
     * 前置条件：initialSymptoms 不为空
     * 调用接口：POST /api/consultations
     * 请求体：{ doctorId, symptoms: initialSymptoms }
     *
     * 成功后：
     * 1. 将新建的问诊记录存入状态
     * 2. 更新 URL 为 /consultation/{newId}（replace 模式不产生历史记录）
     * 3. 进入聊天界面
     */
    const startConsultation = async () => {
        if (!initialSymptoms.trim()) return;
        try {
            setSending(true);
            const res = await doctorsAPI.createConsultation({
                doctorId,
                symptoms: initialSymptoms
            });
            if (res.data.success) {
                const newConsultation = res.data.data;
                setConsultation(newConsultation);
                setMessages(newConsultation.messages || []);
                navigate(`/consultation/${newConsultation._id}`, { replace: true });
            }
        } catch (error) {
            console.error('创建问诊失败:', error);
            alert('创建问诊失败，请重试');
        } finally {
            setSending(false);
        }
    };

    /**
     * 发送消息（支持乐观更新）
     *
     * 流程：
     * 1. 立即清空输入框，将待发送消息加入消息列表（乐观更新）
     * 2. 调用接口 POST /api/consultations/{id}/messages
     * 3. 4 秒后调用 refreshMessages 获取医生回复
     *
     * 乐观更新优点：用户感知延迟小，消息"秒发"
     */
    const sendMessage = async () => {
        if (!inputMessage.trim() || sending) return;

        const messageContent = inputMessage.trim();
        setInputMessage('');

        /** 构造乐观消息：发送时立即显示，后端返回后会被刷新覆盖 */
        const optimisticMessage = {
            sender: 'user',
            content: messageContent,
            type: 'text',
            createdAt: new Date().toISOString()
        };
        setMessages(prev => [...prev, optimisticMessage]);

        try {
            setSending(true);
            await doctorsAPI.sendMessage(consultation._id, messageContent);
            /** 等待 4 秒后刷新，以获取医生的异步回复 */
            setTimeout(refreshMessages, 4000);
        } catch (error) {
            console.error('发送消息失败:', error);
        } finally {
            setSending(false);
        }
    };

    /**
     * 结束问诊
     *
     * 调用接口：PUT /api/consultations/{id}/complete
     * 成功后：将本地问诊状态更新为 completed，关闭确认弹窗
     */
    const endConsultation = async () => {
        try {
            await doctorsAPI.completeConsultation(consultation._id);
            setConsultation(prev => ({ ...prev, status: 'completed' }));
            setShowEndModal(false);
        } catch (error) {
            console.error('结束问诊失败:', error);
        }
    };

    /** 将消息滚动区域自动定位到底部 */
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    /**
     * 格式化时间显示
     * @param {string} dateString - ISO 格式的日期字符串
     * @returns {string} 格式化为 HH:mm 的时间字符串
     */
    const formatTime = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    };

    /** 初始加载中状态 */
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    /**
     * 分支一：新问诊 - 症状填写页
     *
     * 显示医生信息卡片 + 症状描述表单
     * 用户填写症状后点击"开始问诊"触发 startConsultation
     */
    if (isNewConsultation && doctor && !consultation) {
        return (
            <div className="min-h-screen bg-gray-50">
                {/* 顶部导航栏 */}
                <div className="bg-white border-b sticky top-0 z-10">
                    <div className="flex items-center gap-3 p-4">
                        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div className="flex-1">
                            <h1 className="font-bold">向 {doctor.name} {doctor.title} 问诊</h1>
                            <p className="text-sm text-gray-500">{doctor.hospital}</p>
                        </div>
                    </div>
                </div>

                {/* 医生信息卡片 */}
                <div className="p-4">
                    <div className="bg-white rounded-xl p-4 shadow-sm">
                        <div className="flex gap-4 mb-4">
                            <img src={doctor.avatar} alt={doctor.name} className="w-16 h-16 rounded-xl" />
                            <div>
                                <h3 className="font-bold text-lg">{doctor.name}</h3>
                                <p className="text-sm text-gray-500">{doctor.title} · {doctor.hospital}</p>
                                {/* 擅长领域标签，最多显示 3 个 */}
                                <div className="flex gap-2 mt-2">
                                    {doctor.specialties.slice(0, 3).map((s, i) => (
                                        <span key={i} className="text-xs px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded">
                                            {s}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-3">{doctor.introduction}</p>
                    </div>

                    {/* 症状描述表单 */}
                    <div className="bg-white rounded-xl p-4 shadow-sm mt-4">
                        <h3 className="font-bold mb-3 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-emerald-600" />
                            请描述您的症状
                        </h3>
                        <textarea
                            value={initialSymptoms}
                            onChange={(e) => setInitialSymptoms(e.target.value)}
                            placeholder={"请详细描述您的症状，包括：\n1. 主要不适部位和感受\n2. 症状持续时间\n3. 是否有其他伴随症状..."}
                            rows={6}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                        />
                        <button
                            onClick={startConsultation}
                            disabled={!initialSymptoms.trim() || sending}
                            className="w-full mt-4 py-3 bg-emerald-600 text-white rounded-lg font-medium disabled:bg-gray-300 flex items-center justify-center gap-2"
                        >
                            {sending ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    发起中...
                                </>
                            ) : (
                                '开始问诊'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    /**
     * 分支二：问诊聊天界面
     *
     * 包含：顶部状态栏、消息列表、输入框、结束确认弹窗
     */
    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            {/* 顶部导航栏：返回按钮 + 医生信息 + 结束按钮 */}
            <div className="bg-white border-b sticky top-0 z-10">
                <div className="flex items-center gap-3 p-4">
                    <button onClick={() => navigate('/doctors')} className="p-2 hover:bg-gray-100 rounded-full">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="flex-1 flex items-center gap-3">
                        <img src={doctor?.avatar} alt="" className="w-10 h-10 rounded-full" />
                        <div>
                            <h1 className="font-bold">{doctor?.name} {doctor?.title}</h1>
                            <p className="text-xs text-gray-500 flex items-center gap-1">
                                {consultation?.status === 'active' ? (
                                    <>
                                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                        问诊中
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="w-3 h-3 text-gray-400" />
                                        已结束
                                    </>
                                )}
                            </p>
                        </div>
                    </div>
                    {/* 仅 active 状态显示结束按钮 */}
                    {consultation?.status === 'active' && (
                        <button
                            onClick={() => setShowEndModal(true)}
                            className="text-sm text-gray-500 hover:text-red-500"
                        >
                            结束问诊
                        </button>
                    )}
                </div>
            </div>

            {/* 消息列表区域 */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div className={`flex gap-2 max-w-[80%] ${message.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                            {/* 头像：用户使用 ui-avatars 生成，医生使用实际头像 */}
                            <img
                                src={message.sender === 'user'
                                    ? `https://ui-avatars.com/api/?name=${user?.username || 'U'}&background=10b981&color=fff`
                                    : doctor?.avatar
                                }
                                alt=""
                                className="w-8 h-8 rounded-full flex-shrink-0"
                            />
                            <div>
                                {/* 消息气泡：用户消息绿色居右，医生消息白色居左 */}
                                <div className={`p-3 rounded-2xl ${
                                    message.sender === 'user'
                                        ? 'bg-emerald-600 text-white rounded-br-sm'
                                        : 'bg-white text-gray-800 rounded-bl-sm shadow-sm'
                                }`}>
                                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                                </div>
                                {/* 时间戳 */}
                                <p className={`text-xs text-gray-400 mt-1 ${message.sender === 'user' ? 'text-right' : ''}`}>
                                    {formatTime(message.createdAt)}
                                </p>
                            </div>
                        </div>
                    </motion.div>
                ))}
                {/* 滚动定位锚点 */}
                <div ref={messagesEndRef} />
            </div>

            {/* 输入框区域：仅 active 状态显示输入框，否则显示结束提示 */}
            {consultation?.status === 'active' ? (
                <div className="bg-white border-t p-4">
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                            placeholder="输入消息..."
                            className="flex-1 px-4 py-2 border rounded-full focus:ring-2 focus:ring-emerald-500 outline-none"
                        />
                        <button
                            onClick={sendMessage}
                            disabled={!inputMessage.trim() || sending}
                            className="p-3 bg-emerald-600 text-white rounded-full disabled:bg-gray-300"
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
                <div className="bg-gray-200 p-4 text-center text-gray-500">
                    问诊已结束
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
                            <h3 className="text-lg font-bold mb-2">确认结束问诊？</h3>
                            <p className="text-gray-600 mb-4">结束后将无法继续发送消息</p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowEndModal(false)}
                                    className="flex-1 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                                >
                                    取消
                                </button>
                                <button
                                    onClick={endConsultation}
                                    className="flex-1 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                                >
                                    确认结束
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
