import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
    ArrowLeft, CheckCircle, XCircle, Clock, User, Building2,
    Award, Phone, Mail, FileText, Loader2, Search, Filter
} from 'lucide-react';

const AdminDoctors = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const [selectedApp, setSelectedApp] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [reviewNote, setReviewNote] = useState('');

    useEffect(() => {
        if (user?.role !== 'admin') {
            navigate('/');
            return;
        }
        fetchApplications();
    }, [filter, user]);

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

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending':
                return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs flex items-center gap-1"><Clock className="w-3 h-3" />待审核</span>;
            case 'approved':
                return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs flex items-center gap-1"><CheckCircle className="w-3 h-3" />已通过</span>;
            case 'rejected':
                return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs flex items-center gap-1"><XCircle className="w-3 h-3" />已拒绝</span>;
            default:
                return null;
        }
    };

    const filters = [
        { key: 'pending', label: '待审核' },
        { key: 'approved', label: '已通过' },
        { key: 'rejected', label: '已拒绝' },
        { key: 'all', label: '全部' }
    ];

    return (
        <div className="min-h-screen pb-20 bg-gray-50">
            {/* 顶部 */}
            <div className="bg-white border-b sticky top-0 z-10">
                <div className="flex items-center gap-3 p-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-lg font-bold">医生入驻审核</h1>
                </div>

                {/* 筛选 */}
                <div className="flex border-b">
                    {filters.map(f => (
                        <button
                            key={f.key}
                            onClick={() => setFilter(f.key)}
                            className={`flex-1 py-3 text-sm font-medium transition relative ${filter === f.key ? 'text-emerald-600' : 'text-gray-500'
                                }`}
                        >
                            {f.label}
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

            {/* 列表 */}
            <div className="p-4">
                {loading ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                    </div>
                ) : applications.length === 0 ? (
                    <div className="text-center py-16">
                        <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p className="text-gray-500">暂无申请记录</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {applications.map((app, index) => (
                            <motion.div
                                key={app._id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={() => setSelectedApp(app)}
                                className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-bold text-lg">{app.name}</h3>
                                            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{app.title}</span>
                                        </div>
                                        <p className="text-sm text-gray-500">{app.hospital} · {app.department}</p>
                                    </div>
                                    {getStatusBadge(app.status)}
                                </div>

                                <div className="flex flex-wrap gap-1.5 mb-3">
                                    {app.specialties.slice(0, 4).map((s, i) => (
                                        <span key={i} className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs rounded">
                                            {s}
                                        </span>
                                    ))}
                                </div>

                                <div className="flex items-center gap-4 text-sm text-gray-400">
                                    <span>{app.experience}年经验</span>
                                    <span>{app.phone}</span>
                                    <span className="text-xs">{new Date(app.createdAt).toLocaleDateString()}</span>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 详情弹窗 */}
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
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xl font-bold">申请详情</h2>
                                    {getStatusBadge(selectedApp.status)}
                                </div>

                                {/* 基本信息 */}
                                <div className="space-y-4 mb-6">
                                    <div className="flex items-center gap-3">
                                        <User className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">姓名 / 职称</p>
                                            <p className="font-medium">{selectedApp.name} · {selectedApp.title}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Building2 className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">工作单位</p>
                                            <p className="font-medium">{selectedApp.hospital} · {selectedApp.department}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Award className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">从业年限 / 执业证号</p>
                                            <p className="font-medium">{selectedApp.experience}年 · {selectedApp.licenseNumber}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Phone className="w-5 h-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">联系方式</p>
                                            <p className="font-medium">{selectedApp.phone} · {selectedApp.email}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* 擅长领域 */}
                                <div className="mb-4">
                                    <p className="text-sm text-gray-500 mb-2">擅长领域</p>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedApp.specialties.map((s, i) => (
                                            <span key={i} className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-sm">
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

                                {/* 审核操作 */}
                                {selectedApp.status === 'pending' && (
                                    <>
                                        <div className="mb-4">
                                            <label className="text-sm text-gray-500 mb-2 block">审核备注（可选）</label>
                                            <textarea
                                                value={reviewNote}
                                                onChange={(e) => setReviewNote(e.target.value)}
                                                placeholder="填写拒绝原因或通过备注..."
                                                className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                                                rows="2"
                                            />
                                        </div>
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => handleReview(selectedApp._id, 'rejected')}
                                                disabled={processing}
                                                className="flex-1 py-3 border border-red-200 text-red-600 rounded-xl font-medium hover:bg-red-50 transition disabled:opacity-50"
                                            >
                                                拒绝
                                            </button>
                                            <button
                                                onClick={() => handleReview(selectedApp._id, 'approved')}
                                                disabled={processing}
                                                className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                            >
                                                {processing ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                                                通过
                                            </button>
                                        </div>
                                    </>
                                )}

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
