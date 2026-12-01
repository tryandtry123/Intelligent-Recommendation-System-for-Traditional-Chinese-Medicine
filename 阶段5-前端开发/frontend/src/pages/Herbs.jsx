/**
 * Herbs - 中药材百科列表页面
 *
 * 功能说明：
 * - 展示系统中的中药材列表，支持按名称或拼音搜索
 * - 药材卡片支持悬停交互和点击展开详情弹窗
 * - 详情弹窗展示药材的完整信息：性味归经、功效主治、用法用量、使用禁忌
 * - 图片加载失败时优雅降级：显示草药名首字作为占位图
 * - 数据标准化：taste/indications/meridians 等字段可能为字符串或数组，统一通过 ensureArray 处理
 *
 * 数据流：
 * 1. 页面加载时调用 fetchHerbs 获取所有药材（limit=100）
 * 2. 搜索框输入时前端实时过滤 filteredHerbs（无需请求）
 * 3. 点击药材卡片 → 展开详情弹窗（数据已在前端）
 * 4. 过滤逻辑同时剔除无效数据（如 name 含"???"等乱码）
 *
 * 依赖：
 * - api: 来自 ../services/api，封装了所有后端接口（含 herbs 相关）
 * - framer-motion: 用于卡片悬停动画和弹窗动画
 * - SkeletonGrid: 来自 ../components/SkeletonCard，列表加载时的骨架屏
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, X } from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';

/**
 * 中药材百科页面组件
 *
 * 状态说明：
 * - herbs: 从后端获取的全部药材原始列表
 * - loading: 接口请求中状态，控制骨架屏显示
 * - searchTerm: 搜索框输入的关键字（前端过滤用）
 * - selectedHerb: 当前选中的药材对象，用于展开详情弹窗
 */
const Herbs = () => {
    const [searchParams] = useSearchParams();
    const [herbs, setHerbs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
    const [selectedHerb, setSelectedHerb] = useState(null);

    useEffect(() => {
        const q = searchParams.get('search');
        if (q !== null) setSearchTerm(q);
    }, [searchParams]);

    /**
     * 副作用：组件挂载时获取药材列表
     * 无需依赖项，页面加载时一次性拉取
     */
    useEffect(() => {
        fetchHerbs();
    }, []);

    /**
     * 获取中药材列表
     *
     * 调用接口：GET /api/herbs?limit=100
     * 返回数据：{ success: true, data: Herb[] }
     *
     * 错误处理：接口异常时仅在控制台打印，列表显示为空
     */
    const fetchHerbs = async () => {
        try {
            const response = await api.get('/herbs?limit=100');
            if (response.data.success) {
                setHerbs(response.data.data);
            }
        } catch (error) {
            console.error('获取中药材失败:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 前端搜索过滤
     *
     * 过滤规则：
     * 1. 排除无效数据：name 为空或含"???"或为"??"的记录
     * 2. 按名称或拼音（不区分大小写）匹配 searchTerm
     */
    const filteredHerbs = herbs.filter(herb => {
        if (!herb.name || herb.name.includes('???') || herb.name === '??') return false;
        return herb.name.includes(searchTerm) ||
            (herb.pinyin && herb.pinyin.toLowerCase().includes(searchTerm.toLowerCase()));
    });

    /**
     * 获取药材图片 URL
     *
     * 优先级：
     * 1. 优先使用数据库中的 imageUrl 字段
     * 2. 回退方案：使用拼音构造本地静态资源路径 /images/herbs/{pinyin}.jpg
     * 3. 若无拼音则返回空字符串
     *
     * @param {Object} herb - 药材对象
     * @returns {string} 图片 URL
     */
    const getHerbImage = (herb) => {
        if (herb.imageUrl) {
            return herb.imageUrl;
        }
        if (!herb.pinyin) return '';
        return `/images/herbs/${herb.pinyin}.jpg`;
    };

    /**
     * 数据标准化辅助函数
     *
     * 背景：后端返回的 taste/indications/meridians 等字段可能是字符串或数组
     *       （字符串通常是逗号/中文顿号分隔的列表）
     * 作用：统一转为字符串数组，过滤空值
     *
     * @param {any} data - 原始数据（可能是字符串、数组或空值）
     * @returns {string[]} 标准化后的字符串数组
     */
    const ensureArray = (data) => {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        if (typeof data === 'string') {
            return data.split(/[,，、]/).map(item => item.trim()).filter(Boolean);
        }
        return [String(data)];
    };

    return (
        <div className="min-h-screen pb-20">
            {/* 页面顶部搜索区：新中式本草横幅 */}
            <div className="apothecary-header py-12 mb-10">
                <div className="container text-center">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-semibold tracking-widest uppercase mb-3 border border-[#234F2D]/15">
                        Materia Medica · 本草图鉴
                    </span>
                    <h1 className="text-4xl md:text-5xl font-bold mb-6 text-[#234F2D]">本草百科</h1>
                    <div className="max-w-xl mx-auto relative mb-6">
                        <input
                            type="text"
                            placeholder="搜索中药材（名称或拼音）..."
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

                    {/* 数量统计：全部药材数 + 搜索结果数（仅搜索时显示） */}
                    <div className="flex justify-center items-center gap-3 text-sm">
                        <div className="bg-white/90 backdrop-blur px-4 py-1.5 rounded-full shadow-sm border border-[#234F2D]/10">
                            <span className="text-[#5A655D]">收录本草：</span>
                            <span className="font-bold text-[#234F2D]">{herbs.length} 味</span>
                        </div>
                        {searchTerm && (
                            <div className="bg-[#234F2D]/10 px-4 py-1.5 rounded-full border border-[#234F2D]/20">
                                <span className="text-[#234F2D]/80">匹配结果：</span>
                                <span className="font-bold text-[#234F2D]">{filteredHerbs.length}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 药材列表展示区 */}
            <div className="container">
                {loading ? (
                    /* 加载中骨架屏 */
                    <SkeletonGrid
                        count={12}
                        type="horizontal"
                        columns="grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6"
                    />
                ) : (
                    /* 药材卡片网格：响应式 2/3/5/6 列 */
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {filteredHerbs.map((herb, index) => (
                            <motion.div
                                key={herb._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                whileHover={{ y: -3 }}
                                onClick={() => setSelectedHerb(herb)}
                                className="bg-white/90 rounded-2xl border border-[#234F2D]/10 hover:border-[#234F2D]/30 shadow-sm hover:shadow-xl transition-all overflow-hidden cursor-pointer group flex flex-row items-center p-2.5 gap-3"
                            >
                                {/* 左侧药材图片：小尺寸 */}
                                <div className="w-16 h-16 flex-shrink-0 bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg overflow-hidden relative">
                                    <img
                                        src={getHerbImage(herb)}
                                        alt={herb.name}
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                        loading="lazy"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            // 图片加载失败时：隐藏 img，改为显示草药名首字的占位背景
                                            e.target.style.display = 'none';
                                            e.target.parentNode.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-200"><span class="text-2xl font-bold text-green-700">${herb.name.charAt(0)}</span></div>`;
                                        }}
                                    />
                                </div>

                                {/* 右侧药材简要信息 */}
                                <div className="flex-1 min-w-0">
                                    {/* 药材名称 */}
                                    <h3 className="text-sm font-bold text-gray-800 mb-0.5 truncate">{herb.name}</h3>
                                    {/* 属性标签行：药性 + 药味（最多显示1个） */}
                                    <div className="flex flex-wrap gap-1 mb-0.5">
                                        <span className="text-[10px] px-1.5 py-0.5 bg-green-50 text-green-700 rounded-full border border-green-100">
                                            {herb.properties}
                                        </span>
                                        {ensureArray(herb.taste).slice(0, 1).map(f => (
                                            <span key={f} className="text-[10px] px-1.5 py-0.5 bg-yellow-50 text-yellow-700 rounded-full border border-yellow-100">
                                                {f}
                                            </span>
                                        ))}
                                    </div>
                                    {/* 功效一行截断 */}
                                    <p className="text-[10px] text-gray-500 line-clamp-1">
                                        {herb.functions}
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 药材详情弹窗 */}
            <AnimatePresence>
                {selectedHerb && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        {/* 遮罩层 */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedHerb(null)}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />

                        {/* 弹窗主体 */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative z-10"
                        >
                            {/* 关闭按钮：粘性定位始终可见 */}
                            <button
                                onClick={() => setSelectedHerb(null)}
                                className="sticky top-4 float-right p-2 bg-white/90 rounded-full hover:bg-gray-100 transition-colors z-20 shadow-md"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            {/* 顶部大图展示区 */}
                            <div className="w-full h-64 bg-gradient-to-br from-green-50 to-emerald-100 relative" id="herb-detail-img-container">
                                <img
                                    src={getHerbImage(selectedHerb)}
                                    alt={selectedHerb.name}
                                    className="w-full h-full object-contain"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.style.display = 'none';
                                        // 图片加载失败时显示草药名大字水印
                                        e.target.parentNode.innerHTML = `<div class="w-full h-full flex items-center justify-center"><span class="text-8xl font-bold text-green-600/30">${selectedHerb.name}</span></div>`;
                                    }}
                                />
                            </div>

                            {/* 详情内容区 */}
                            <div className="w-full p-6">
                                {/* 药材名称 + 拼音 */}
                                <div className="mb-6">
                                    <h2 className="text-3xl font-bold text-primary mb-2">{selectedHerb.name}</h2>
                                    <p className="text-gray-500 italic font-serif">拼音：{selectedHerb.pinyin}</p>
                                </div>

                                {/* 详细信息分块 */}
                                <div className="space-y-6">
                                    {/* 性味 + 归经：两列布局 */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-green-50 p-4 rounded-lg">
                                            <span className="block text-xs text-green-600 mb-1">性味</span>
                                            <span className="font-bold text-gray-800">
                                                {selectedHerb.properties}，{ensureArray(selectedHerb.taste).join('、')}
                                            </span>
                                        </div>
                                        <div className="bg-yellow-50 p-4 rounded-lg">
                                            <span className="block text-xs text-yellow-600 mb-1">归经</span>
                                            <span className="font-bold text-gray-800">
                                                {ensureArray(selectedHerb.meridians).join('、')}
                                            </span>
                                        </div>
                                    </div>

                                    {/* 功效与主治 */}
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-800 mb-2 border-l-4 border-primary pl-3">
                                            功效与主治
                                        </h3>
                                        <p className="text-gray-600 leading-relaxed mb-4">
                                            <span className="font-bold text-gray-700">功效：</span>
                                            {selectedHerb.functions}
                                        </p>
                                        {/* 主治标签组 */}
                                        <div className="flex flex-wrap gap-2">
                                            {ensureArray(selectedHerb.indications).map((ind, i) => (
                                                <span key={i} className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
                                                    {ind}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* 用法用量 */}
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-800 mb-2 border-l-4 border-primary pl-3">
                                            用法用量
                                        </h3>
                                        <p className="text-gray-600">
                                            {selectedHerb.dosage}
                                        </p>
                                    </div>

                                    {/* 使用禁忌：可选字段，仅存在时显示 */}
                                    {selectedHerb.contraindications && (
                                        <div className="bg-red-50 p-4 rounded-lg border border-red-100">
                                            <h4 className="text-red-800 font-bold mb-1 flex items-center text-sm">
                                                <Filter className="w-4 h-4 mr-2" />
                                                使用禁忌
                                            </h4>
                                            <p className="text-red-700 text-sm">
                                                {selectedHerb.contraindications}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Herbs;
