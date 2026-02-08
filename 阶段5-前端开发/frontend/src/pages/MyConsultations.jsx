import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
    ArrowLeft, MessageCircle, Clock, CheckCircle, XCircle,
    ChevronRight, Stethoscope, Calendar, User
} from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';

const MyConsultations = () => {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [consultations, setConsultations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all');

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        fetchConsultations();
    }, [isAuthenticated]);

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

    const filteredConsultations = consultations.filter(c => {
        if (activeTab === 'all') return true;
        return c.status === activeTab;
    });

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

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return '今天';
        if (diffDays === 1) return '昨天';
        if (diffDays < 7) return `${diffDays}天前`;
        return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
    };

    const tabs = [
        { key: 'all', label: '全部' },
        { key: 'active', label: '进行中' },
        { key: 'completed', label: '已结束' }
    ];

    return (
        <div className="min-h-screen pb-20 bg-gray-50">
            {/* 顶部栏 */}
            <div className="bg-white border-b sticky top-0 z-10">
                <div className="flex items-center gap-3 p-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-lg font-bold">我的问诊</h1>
                </div>

                {/* 标签页 */}
                <div className="flex border-b">
                    {tabs.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex-1 py-3 text-sm font-medium transition relative ${activeTab === tab.key ? 'text-emerald-600' : 'text-gray-500'
                                }`}
                        >
                            {tab.label}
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

            {/* 列表 */}
            <div className="p-4">
                {loading ? (
                    <SkeletonGrid count={3} type="horizontal" columns="grid-cols-1" />
                ) : filteredConsultations.length === 0 ? (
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
                    <div className="space-y-4">
                        {filteredConsultations.map((consultation, index) => {
                            const statusInfo = getStatusInfo(consultation.status);
                            const StatusIcon = statusInfo.icon;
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

                                        {/* 信息 */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-bold text-gray-800">
                                                        {consultation.doctor?.name || '医生'}
                                                    </h3>
                                                    <span className="text-xs text-gray-400">
                                                        {consultation.doctor?.title}
                                                    </span>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 ${statusInfo.color}`}>
                                                    <StatusIcon className="w-3 h-3" />
                                                    {statusInfo.label}
                                                </span>
                                            </div>

                                            {/* 最后一条消息 */}
                                            <p className="text-sm text-gray-500 truncate mb-2">
                                                {lastMessage?.content || consultation.symptoms || '暂无消息'}
                                            </p>

                                            {/* 时间和操作 */}
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {formatDate(consultation.createdAt)}
                                                </span>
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

            {/* 底部提示 */}
            {!loading && filteredConsultations.length > 0 && (
                <div className="text-center py-4 text-sm text-gray-400">
                    共 {filteredConsultations.length} 条问诊记录
                </div>
            )}
        </div>
    );
};

export default MyConsultations;
