import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
    ArrowLeft, Send, Image, MoreVertical, CheckCircle,
    Clock, User, Loader2, X, AlertCircle
} from 'lucide-react';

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
    const [initialSymptoms, setInitialSymptoms] = useState('');

    const isNewConsultation = id === 'new';
    const doctorId = searchParams.get('doctorId');

    useEffect(() => {
        if (isNewConsultation && doctorId) {
            fetchDoctor(doctorId);
        } else if (id && id !== 'new') {
            fetchConsultation(id);
        }
    }, [id, doctorId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // 定时刷新消息
    useEffect(() => {
        if (consultation && consultation.status === 'active') {
            const interval = setInterval(() => {
                refreshMessages();
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [consultation]);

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
                // 更新 URL
                navigate(`/consultation/${newConsultation._id}`, { replace: true });
            }
        } catch (error) {
            console.error('创建问诊失败:', error);
            alert('创建问诊失败，请重试');
        } finally {
            setSending(false);
        }
    };

    const sendMessage = async () => {
        if (!inputMessage.trim() || sending) return;

        const messageContent = inputMessage.trim();
        setInputMessage('');

        // 乐观更新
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
            // 刷新获取医生回复
            setTimeout(refreshMessages, 4000);
        } catch (error) {
            console.error('发送消息失败:', error);
        } finally {
            setSending(false);
        }
    };

    const endConsultation = async () => {
        try {
            await doctorsAPI.completeConsultation(consultation._id);
            setConsultation(prev => ({ ...prev, status: 'completed' }));
            setShowEndModal(false);
        } catch (error) {
            console.error('结束问诊失败:', error);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const formatTime = (dateString) => {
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

    // 新问诊 - 输入症状
    if (isNewConsultation && doctor && !consultation) {
        return (
            <div className="min-h-screen bg-gray-50">
                {/* 顶部栏 */}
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

                    {/* 症状描述 */}
                    <div className="bg-white rounded-xl p-4 shadow-sm mt-4">
                        <h3 className="font-bold mb-3 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-emerald-600" />
                            请描述您的症状
                        </h3>
                        <textarea
                            value={initialSymptoms}
                            onChange={(e) => setInitialSymptoms(e.target.value)}
                            placeholder="请详细描述您的症状，包括：&#10;1. 主要不适部位和感受&#10;2. 症状持续时间&#10;3. 是否有其他伴随症状..."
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

    // 问诊聊天界面
    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            {/* 顶部栏 */}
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

            {/* 消息列表 */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div className={`flex gap-2 max-w-[80%] ${message.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                            <img
                                src={message.sender === 'user'
                                    ? `https://ui-avatars.com/api/?name=${user?.username || 'U'}&background=10b981&color=fff`
                                    : doctor?.avatar
                                }
                                alt=""
                                className="w-8 h-8 rounded-full flex-shrink-0"
                            />
                            <div>
                                <div className={`p-3 rounded-2xl ${message.sender === 'user'
                                        ? 'bg-emerald-600 text-white rounded-br-sm'
                                        : 'bg-white text-gray-800 rounded-bl-sm shadow-sm'
                                    }`}>
                                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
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

            {/* 输入框 */}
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

            {/* 结束问诊确认 */}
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
