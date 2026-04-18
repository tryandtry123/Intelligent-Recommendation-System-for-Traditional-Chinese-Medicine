/**
 * History - 辨证历史记录页面
 *
 * 功能说明：
 * - 展示用户过往的智能辨证分析记录（体质判定 + 症状 + 推荐方剂）
 * - 支持分页浏览，每页 10 条记录
 * - 每条记录展示：分析时间、识别体质、输入症状、Top 2 推荐方剂（含匹配度）
 * - 点击推荐方剂卡片可展开 PrescriptionModal 详情弹窗
 * - 无历史记录时显示空状态引导用户去进行首次分析
 *
 * 数据流：
 * 1. 页面加载时调用 fetchHistory 获取第一页记录
 * 2. 切换分页时重新调用 fetchHistory
 * 3. 点击方剂"查看详情" → 设置 selectedPrescription → 展开弹窗
 * 4. 关闭弹窗 → 清空 selectedPrescription
 *
 * 依赖：
 * - api: 来自 ../services/api，封装了所有后端接口（含 recommend/history）
 * - PrescriptionModal: 来自 ../components/PrescriptionModal，方剂详情弹窗组件
 * - framer-motion: 用于历史记录卡片入场动画和弹窗动画
 */

import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { History as HistoryIcon, Calendar, ChevronRight, Loader2, AlertCircle, ClipboardList } from 'lucide-react';
import PrescriptionModal from '../components/PrescriptionModal';

/**
 * 辨证历史记录页面组件
 *
 * 状态说明：
 * - history: 历史记录列表数据
 * - loading: 接口请求中状态，控制全屏加载指示器显示
 * - error: 错误提示文案，为 null 时隐藏
 * - selectedPrescription: 当前选中的方剂对象，用于展开详情弹窗
 * - page / totalPages / total: 分页相关状态
 * - PAGE_SIZE: 每页记录数常量，固定为 10
 */
const History = () => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const PAGE_SIZE = 10;

    /**
     * 副作用：分页页码变化时重新拉取历史记录
     */
    useEffect(() => {
        fetchHistory(page);
    }, [page]);

    /**
     * 获取辨证历史记录（分页）
     *
     * 调用接口：GET /api/recommend/history?page={page}&limit=10
     * 返回数据：{ success: true, data: HistoryRecord[], totalPages: number, total: number }
     *
     * 错误处理：
     * - 接口返回 success=false 时设置 error 状态
     * - 网络异常时设置通用错误提示
     */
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

    /**
     * 格式化日期时间显示
     * @param {string} dateString - ISO 格式的日期字符串
     * @returns {string} 格式化为 YYYY/MM/DD HH:mm 的中文格式字符串
     */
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

    /** 加载中状态：居中显示旋转加载图标 */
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
            {/* 页面标题区：标题 + 副标题 + 总记录数徽章 */}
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

            {/* 错误提示区：有错误时显示红色提示卡片 */}
            {error && (
                <div className="glass-card p-4 bg-red-50 text-red-600 mb-6 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5" />
                    {error}
                </div>
            )}

            {/* 空列表状态：无记录时显示引导入口 */}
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
                /* 历史记录卡片列表 */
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
                                {/* 卡片头部：日期 + 体质标签 + 标题 */}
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

                                {/* 输入症状标签组 */}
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

                                {/* 推荐方剂区域：最多显示 2 个 */}
                                <div className="border-t border-gray-100 pt-6">
                                    <div className="text-sm font-medium text-gray-500 mb-4">推荐方剂：</div>
                                    <div className="grid sm:grid-cols-2 gap-4">
                                        {record.recommendations.slice(0, 2).map((rec) => (
                                            <div
                                                key={rec._id}
                                                className="bg-gray-50/50 border border-gray-100 rounded-xl p-4 hover:border-primary/30 transition-colors group"
                                            >
                                                {/* 方剂名称 + 匹配度 */}
                                                <div className="flex justify-between items-center mb-2">
                                                    <span className="font-bold text-gray-800">{rec.prescriptionName}</span>
                                                    <span className="text-xs text-primary font-bold">匹配度 {rec.score}%</span>
                                                </div>
                                                {/* 推荐理由：一行截断 */}
                                                <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                                                    {rec.reason}
                                                </p>
                                                {/* 查看详情按钮：hover 时 ChevronRight 图标间距增加 */}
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

            {/* 分页导航：仅在总页数大于 1 时渲染 */}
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

            {/* 方剂详情弹窗 */}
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
