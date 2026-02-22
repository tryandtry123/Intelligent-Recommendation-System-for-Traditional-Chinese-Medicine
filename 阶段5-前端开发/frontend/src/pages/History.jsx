import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { History as HistoryIcon, Calendar, ChevronRight, Loader2, AlertCircle, ClipboardList } from 'lucide-react';
import PrescriptionModal from '../components/PrescriptionModal';

const History = () => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const PAGE_SIZE = 10;

    useEffect(() => {
        fetchHistory(page);
    }, [page]);

    const fetchHistory = async (currentPage) => {
        try {
            setLoading(true);
            const response = await api.get(`/recommend/history?page=${currentPage}&limit=${PAGE_SIZE}`);
            if (response.data.success) {
                setHistory(response.data.data);
                setTotalPages(response.data.totalPages || 1);
                setTotal(response.data.total || 0);
            } else {
                setError(response.data.message || '获取历史记录失败');
            }
        } catch (err) {
            console.error('获取历史记录失败:', err);
            setError(err.response?.data?.message || '网络请求失败，请稍后重试');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
                <p className="text-gray-500">正在加载历史记录...</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <HistoryIcon className="w-8 h-8 text-primary" />
                        辨证历史
                    </h1>
                    <p className="text-gray-500 mt-2">查看您过去的智能辨证分析与方剂推荐记录</p>
                </div>
                <div className="bg-primary/10 px-4 py-2 rounded-full text-primary font-medium text-sm">
                    共 {total} 条记录
                </div>
            </div>

            {error && (
                <div className="glass-card p-4 bg-red-50 text-red-600 mb-6 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5" />
                    {error}
                </div>
            )}

            {history.length === 0 ? (
                <div className="glass-card p-16 text-center">
                    <ClipboardList className="w-20 h-20 mx-auto mb-6 text-gray-200" />
                    <h3 className="text-xl font-bold text-gray-800 mb-2">暂无历史记录</h3>
                    <p className="text-gray-500 mb-8">您还没有进行过智能辨证分析</p>
                    <a href="/recommend" className="btn btn-primary px-8 py-3">
                        立即开始分析
                    </a>
                </div>
            ) : (
                <div className="space-y-6">
                    {history.map((record, index) => (
                        <motion.div
                            key={record._id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="glass-card overflow-hidden hover:shadow-lg transition-shadow"
                        >
                            <div className="p-6">
                                <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                            <Calendar className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-400 mb-1">{formatDate(record.createdAt)}</div>
                                            <div className="flex items-center gap-2">
                                                <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded font-bold">
                                                    {record.constitution}
                                                </span>
                                                <h3 className="font-bold text-gray-800">辨证记录</h3>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-6">
                                    <div className="text-sm font-medium text-gray-500 mb-2">输入症状：</div>
                                    <div className="flex flex-wrap gap-2">
                                        {record.symptoms.map((s, i) => (
                                            <span key={i} className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 pt-6">
                                    <div className="text-sm font-medium text-gray-500 mb-4">推荐方剂：</div>
                                    <div className="grid sm:grid-cols-2 gap-4">
                                        {record.recommendations.slice(0, 2).map((rec) => (
                                            <div
                                                key={rec._id}
                                                className="bg-gray-50/50 border border-gray-100 rounded-xl p-4 hover:border-primary/30 transition-colors group"
                                            >
                                                <div className="flex justify-between items-center mb-2">
                                                    <span className="font-bold text-gray-800">{rec.prescriptionName}</span>
                                                    <span className="text-xs text-primary font-bold">匹配度 {rec.score}%</span>
                                                </div>
                                                <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                                                    {rec.reason}
                                                </p>
                                                {rec.prescription && (
                                                    <button
                                                        onClick={() => setSelectedPrescription(rec.prescription)}
                                                        className="text-primary text-xs font-medium flex items-center gap-1 group-hover:gap-2 transition-all"
                                                    >
                                                        查看详情 <ChevronRight className="w-3 h-3" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}

            {/* 分页导航 */}
            {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-8">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-primary/10 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                    >
                        上一页
                    </button>
                    <span className="text-sm text-gray-500">
                        第 <strong className="text-primary">{page}</strong> / {totalPages} 页
                    </span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-4 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-primary/10 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                    >
                        下一页
                    </button>
                </div>
            )}

            <AnimatePresence>
                {selectedPrescription && (
                    <PrescriptionModal
                        prescription={selectedPrescription}
                        onClose={() => setSelectedPrescription(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default History;
