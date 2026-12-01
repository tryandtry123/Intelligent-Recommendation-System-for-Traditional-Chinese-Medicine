/**
 * Prescriptions - 方剂大全列表页面
 *
 * 功能说明：
 * - 展示系统中所有经典方剂（经典中药配方），支持分类筛选和关键词搜索
 * - 支持用户收藏/取消收藏方剂（需登录）
 * - 点击方剂卡片可展开详情弹窗（PrescriptionModal），查看完整组成、功效、主治等
 * - 支持 URL 参数 ?search=xxx 从外部跳转并自动填入搜索词
 * - 方剂卡片显示：名称、分类、组成（前5味药）、功效预览、收藏按钮
 * - 分类标签由前端从方剂数据中动态提取（去重）
 *
 * 数据流：
 * 1. 组件挂载时并行调用 fetchPrescriptions 和 fetchFavorites（已登录时）
 * 2. URL 含 search 参数时自动设入搜索框
 * 3. 搜索词或分类变化时通过 filteredPrescriptions 前端过滤（无需请求）
 * 4. 点击收藏按钮 → 调用 authAPI.toggleFavorite → 更新本地 favorites 数组
 * 5. 点击方剂卡片 → 设置 selectedPrescription → 展开详情弹窗
 *
 * 依赖：
 * - api: 来自 ../services/api，封装了方剂列表接口
 * - authAPI: 来自 ../services/api，封装了收藏相关接口（含 toggleFavorite 和 getMe）
 * - useAuth: 来自 ../contexts/AuthContext，获取 user 和 updateProfile
 * - PrescriptionModal: 来自 ../components/PrescriptionModal，方剂详情弹窗组件
 * - SkeletonGrid: 来自 ../components/SkeletonCard，列表加载骨架屏
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { authAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, BookOpen, ChevronRight, X, Tag, Heart } from 'lucide-react';
import PrescriptionModal from '../components/PrescriptionModal';
import { SkeletonGrid } from '../components/SkeletonCard';

/**
 * 方剂大全页面组件
 *
 * 状态说明：
 * - prescriptions: 从后端获取的全部方剂原始列表
 * - loading: 接口请求中状态，控制骨架屏显示
 * - searchTerm: 搜索框输入的关键字（前端过滤用）
 * - selectedCategory: 当前选中的分类（'全部' 表示全部）
 * - selectedPrescription: 当前选中的方剂对象，用于展开详情弹窗
 * - favorites: 用户收藏的方剂 ID 数组（由 getMe 接口返回的用户数据中提取）
 *
 * 分类逻辑：
 * - 从所有方剂的 category 字段中提取（取 split('-')[0]），去重后生成
 * - 例：'和解剂-小柴胡汤' → '和解剂'
 */
const Prescriptions = () => {
    const [searchParams] = useSearchParams();
    const { user, updateProfile } = useAuth();
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
    const [selectedCategory, setSelectedCategory] = useState('全部');

    useEffect(() => {
        const q = searchParams.get('search');
        if (q !== null) setSearchTerm(q);
    }, [searchParams]);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [favorites, setFavorites] = useState([]);

    /**
     * 分类标签动态生成
     * 从 prescriptions 列表的 category 字段中提取并去重
     * category 格式如 '和解剂-小柴胡汤'，取 split('-')[0] 部分
     */
    const categories = ['全部', ...new Set(prescriptions.map(p => p.category.split('-')[0]))];

    /**
     * 副作用：初始数据获取
     *
     * 并行策略：
     * - fetchPrescriptions：获取全部方剂列表（固定 limit=500）
     * - fetchFavorites：仅在 user 存在时调用，获取用户收藏列表
     */
    useEffect(() => {
        fetchPrescriptions();
        if (user) {
            fetchFavorites();
        }
    }, [user]);

    /**
     * 副作用：监听 URL search 参数变化
     *
     * 用于从其他页面（如首页推荐结果）通过 ?search=xxx 跳转过来时
     * 自动填入搜索词
     */
    useEffect(() => {
        const query = searchParams.get('search');
        if (query) {
            setSearchTerm(query);
        }
    }, [searchParams]);

    /**
     * 获取方剂列表
     *
     * 调用接口：GET /api/prescriptions?limit=500
     * 返回数据：{ success: true, data: Prescription[] }
     *
     * 错误处理：接口异常时仅在控制台打印，列表显示为空
     */
    const fetchPrescriptions = async () => {
        try {
            const response = await api.get('/prescriptions?limit=500');
            if (response.data.success) {
                setPrescriptions(response.data.data);
            }
        } catch (error) {
            console.error('获取方剂失败:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 获取用户收藏列表
     *
     * 调用接口：GET /api/auth/me
     * 返回数据：{ success: true, data: User }，含 favorites 字段
     *
     * favorites: 用户收藏的方剂 ID 数组
     */
    const fetchFavorites = async () => {
        try {
            const res = await authAPI.getMe();
            if (res.data.success) {
                setFavorites(res.data.data.favorites || []);
            }
        } catch (error) {
            console.error('获取收藏失败:', error);
        }
    };

    /**
     * 切换收藏状态（收藏/取消收藏）
     *
     * @param {Event} e - 原生事件对象，用于阻止事件冒泡
     * @param {string} prescriptionId - 方剂 ID
     *
     * 事件阻止：stopPropagation 防止触发卡片点击事件
     *
     * 调用接口：POST /api/auth/favorites/{prescriptionId}/toggle
     * 返回数据：{ success: true, favorites: string[] }（更新后的收藏 ID 数组）
     */
    const toggleFavorite = async (e, prescriptionId) => {
        e.stopPropagation();
        if (!user) {
            alert('请先登录');
            return;
        }

        try {
            const res = await authAPI.toggleFavorite(prescriptionId);
            if (res.data.success) {
                setFavorites(res.data.favorites);
            }
        } catch (error) {
            console.error('操作失败:', error);
        }
    };

    /**
     * 前端双重过滤：搜索词 + 分类
     *
     * 过滤规则：
     * - matchesSearch：方剂名称或拼音（含不区分大小写）匹配 searchTerm
     * - matchesCategory：category 以 selectedCategory 开头（'全部' 时始终为 true）
     * - 两个条件同时满足才保留
     */
    const filteredPrescriptions = prescriptions.filter(p => {
        const matchesSearch = p.name.includes(searchTerm) || p.pinyin.includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === '全部' || p.category.startsWith(selectedCategory);
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="min-h-screen pb-20">
            {/* 页面顶部搜索区：新中式方剂典籍横幅 */}
            <div className="apothecary-header py-12 mb-10">
                <div className="container text-center">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C49152]/15 text-[#9B6C33] text-xs font-semibold tracking-widest uppercase mb-3 border border-[#C49152]/25">
                        Classic Formulas · 传世名方
                    </span>
                    <h1 className="text-4xl md:text-5xl font-bold mb-6 text-[#234F2D]">方剂大全</h1>
                    <div className="max-w-xl mx-auto relative mb-6">
                        <input
                            type="text"
                            placeholder="搜索方剂（名称或拼音）..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-12 py-4 rounded-full bg-white/95 border border-[#234F2D]/15 shadow-lg shadow-[#234F2D]/5 focus:ring-2 focus:ring-[#234F2D]/25 focus:border-[#234F2D]/40 outline-none text-base sm:text-lg transition"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A655D] w-5 h-5" />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    {/* 数量统计 */}
                    <div className="mb-7 flex justify-center items-center gap-3 text-sm">
                        <div className="bg-white/90 backdrop-blur px-4 py-1.5 rounded-full shadow-sm border border-[#234F2D]/10">
                            <span className="text-[#5A655D]">全部方剂：</span>
                            <span className="font-bold text-[#234F2D]">{prescriptions.length} 首</span>
                        </div>
                        {searchTerm && (
                            <div className="bg-[#234F2D]/10 px-4 py-1.5 rounded-full border border-[#234F2D]/20">
                                <span className="text-[#234F2D]/80">匹配结果：</span>
                                <span className="font-bold text-[#234F2D]">{filteredPrescriptions.length}</span>
                            </div>
                        )}
                    </div>

                    {/* 分类标签栏 */}
                    <div className="flex flex-wrap justify-center gap-2.5 max-w-4xl mx-auto px-4">
                        {categories.map(cat => (
                            <motion.button
                                key={cat}
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-4 py-2 rounded-full text-sm font-semibold tracking-wide transition-all border ${
                                    selectedCategory === cat
                                        ? 'bg-[#234F2D] text-white border-[#234F2D] shadow-md shadow-[#234F2D]/25'
                                        : 'bg-white/90 text-[#5A655D] border-[#234F2D]/12 hover:border-[#234F2D]/35 hover:text-[#234F2D]'
                                }`}
                            >
                                {cat}
                            </motion.button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 方剂列表展示区 */}
            <div className="container">
                {loading ? (
                    /* 加载中骨架屏：9 个卡片，3 列布局 */
                    <SkeletonGrid count={9} type="card" columns="grid-cols-1 md:grid-cols-2 lg:grid-cols-3" gap="gap-6" />
                ) : filteredPrescriptions.length === 0 ? (
                    /* 空列表状态 */
                    <div className="text-center py-20">
                        <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-bold text-gray-400 mb-2">未找到相关方剂</h3>
                        <p className="text-gray-400">试试其他关键词或切换分类</p>
                    </div>
                ) : (
                    /* 方剂卡片网格：响应式双列/三列布局 */
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredPrescriptions.map((prescription, index) => {
                            /** 当前方剂是否已被收藏，用于渲染红心状态 */
                            const isFavorited = favorites.includes(prescription._id);

                            return (
                                <motion.div
                                    key={prescription._id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    whileHover={{ y: -5 }}
                                    onClick={() => setSelectedPrescription(prescription)}
                                    className="glass-card p-6 cursor-pointer group hover:shadow-xl transition-all border-l-4 border-l-transparent hover:border-l-primary relative"
                                >
                                    {/* 卡片头部：名称 + 分类 + 收藏/详情按钮 */}
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-800 group-hover:text-primary transition-colors">
                                                {prescription.name}
                                            </h3>
                                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded mt-1 inline-block">
                                                {prescription.category}
                                            </span>
                                        </div>
                                        <div className="flex gap-2">
                                            {/* 收藏按钮：stopPropagation 防止触发卡片点击 */}
                                            <motion.button
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={(e) => toggleFavorite(e, prescription._id)}
                                                className={`p-2 rounded-full transition-colors ${
                                                    isFavorited ? 'text-red-500 bg-red-50' : 'text-gray-300 hover:text-red-400 hover:bg-red-50'
                                                }`}
                                            >
                                                <Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} />
                                            </motion.button>
                                            <BookOpen className="w-5 h-5 text-gray-300 group-hover:text-primary transition-colors mt-2" />
                                        </div>
                                    </div>

                                    {/* 方剂组成：最多显示 5 味药，超出显示"等" */}
                                    <div className="mb-4">
                                        <div className="text-sm text-gray-500 mb-1">组成：</div>
                                        <div className="flex flex-wrap gap-1">
                                            {prescription.composition.slice(0, 5).map((item, i) => (
                                                <span key={i} className="text-sm font-medium text-gray-700">
                                                    {item.herbName}
                                                    {i < prescription.composition.length - 1 && i < 4 ? '、' : ''}
                                                </span>
                                            ))}
                                            {prescription.composition.length > 5 && <span className="text-sm text-gray-400">等</span>}
                                        </div>
                                    </div>

                                    {/* 功效预览：一行截断 */}
                                    <div className="text-sm text-gray-600 line-clamp-2 bg-primary/5 p-3 rounded">
                                        <span className="font-bold text-primary/80">功效：</span>
                                        {prescription.functions}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* 方剂详情弹窗：PrescriptionModal 组件 */}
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

export default Prescriptions;
