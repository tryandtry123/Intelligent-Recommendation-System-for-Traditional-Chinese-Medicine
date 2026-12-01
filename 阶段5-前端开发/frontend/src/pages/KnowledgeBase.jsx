/**
 * KnowledgeBase - 中医科普知识库页面
 *
 * 功能说明：
 * - 展示中医科普文章列表，支持分类筛选、关键词搜索、节气专题筛选
 * - 右侧边栏提供热门文章排行、学习路线入口
 * - 文章详情以全屏弹窗展示，支持阅读进度条追踪
 * - 学习路线弹窗包含四个阶段，点击具体主题可跳转搜索对应文章
 * - 支持 URL 参数 `?seasonal=节气名` 跳转至特定节气药膳专题
 *
 * 数据流：
 * 1. 组件挂载时并行调用 /knowledge/categories 和 /knowledge/popular 获取分类和热门文章
 * 2. URL 含 seasonal 参数时自动切换至"时令药膳"分类并设置节气筛选
 * 3. 分类/搜索词/节气筛选变化时重新调用 /knowledge 获取文章列表
 * 4. 点击文章卡片或热门排行项 → 调用 /knowledge/{id} 获取详情 → 展开详情弹窗
 * 5. 点击学习路线中的主题 → 先在当前列表匹配，未找到则调接口搜索，最后打开文章或仅设搜索词
 *
 * 依赖：
 * - api: 来自 ../services/api，封装了知识库相关的所有后端接口
 * - framer-motion: 用于文章卡片动画、弹窗动画、阅读进度条
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search, BookOpen, Clock, Eye, X, Share2,
    ChevronRight, TrendingUp, Bookmark, MessageSquare,
    CheckCircle2, Circle, MapPin
} from 'lucide-react';

/**
 * 中医科普知识库页面组件
 *
 * 状态说明：
 * - articles: 文章列表数据
 * - popularArticles: 热门文章排行数据（用于右侧边栏）
 * - categories: 分类列表数据
 * - selectedCategory: 当前选中的分类（'all' 表示全部）
 * - selectedArticle: 当前查看的文章详情对象，为 null 时关闭详情弹窗
 * - loading: 文章列表加载状态
 * - searchQuery: 搜索关键字
 * - readingProgress: 阅读进度百分比（0-100）
 * - showLearningPath: 学习路线弹窗展开状态
 * - seasonalFilter: 节气筛选条件（来自 URL 参数或用户手动选择）
 */
const KnowledgeBase = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const seasonalParam = searchParams.get('seasonal');

    const [articles, setArticles] = useState([]);
    const [popularArticles, setPopularArticles] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedArticle, setSelectedArticle] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [readingProgress, setReadingProgress] = useState(0);
    const [showLearningPath, setShowLearningPath] = useState(false);
    const [seasonalFilter, setSeasonalFilter] = useState(seasonalParam || null);

    /**
     * 学习路线配置数据
     * 包含四个阶段：基础理论 → 诊断与经络 → 体质与调理 → 生活实践
     * 每个阶段含图标、标题、描述、颜色和具体主题列表
     */
    const learningPath = [
        {
            stage: '第一阶段：基础理论',
            title: '筑基入门',
            description: '了解中医的核心哲学思想，建立整体观念。',
            icon: '🏮',
            topics: ['什么是阴阳五行', '针灸基础知识', '中医情志调理与心理健康'],
            color: 'from-blue-500 to-cyan-400'
        },
        {
            stage: '第二阶段：诊断与经络',
            title: '察言观色',
            description: '学习中医四诊方法与经络基础，掌握自我观察技能。',
            icon: '🔍',
            topics: ['如何看舌苔', '脉诊入门', '经络疏通的日常方法', '常用保健穴位'],
            color: 'from-emerald-500 to-teal-400'
        },
        {
            stage: '第三阶段：体质与调理',
            title: '因人而异',
            description: '识别个人体质，针对性调理睡眠与慢性病。',
            icon: '🧘',
            topics: ['九种体质简介', '中医与深度睡眠', '冬病夏治原理'],
            color: 'from-amber-500 to-orange-400'
        },
        {
            stage: '第四阶段：生活实践',
            title: '知行合一',
            description: '将食疗、功法、艾灸等中医智慧融入日常生活。',
            icon: '🌿',
            topics: [
                '中医食疗养生基础', '八段锦：古老的健身气功',
                '艾灸疗法的原理与应用', '中医茶疗：喝出健康来',
                '中医眼部养生与视力保护', '中药用药安全', '四季养生要点'
            ],
            color: 'from-rose-500 to-pink-400'
        }
    ];

    /** 分类 emoji 图标映射表 */
    const categoryIcons = {
        '基础理论': '📖',
        '诊断方法': '🔍',
        '体质养生': '🧘',
        '经络穴位': '📍',
        '养生保健': '🌿',
        '时令药膳': '🍲',
        '其他': '📚'
    };

    /**
     * 副作用：组件挂载时并行获取分类和热门文章
     * 使用 Promise.all 同时发起两个请求，减少等待时间
     */
    useEffect(() => {
        const fetchData = async () => {
            try {
                const [catRes, popRes] = await Promise.all([
                    api.get('/knowledge/categories'),
                    api.get('/knowledge/popular')
                ]);
                if (catRes.data.success) setCategories(catRes.data.data);
                if (popRes.data.success) setPopularArticles(popRes.data.data);
            } catch (error) {
                console.error('获取初始数据失败:', error);
            }
        };
        fetchData();
    }, []);

    /**
     * 副作用：URL 的 seasonal 参数变化时自动设置节气筛选
     * 例：从首页节气卡片点击"查看药膳"时透传参数
     */
    useEffect(() => {
        if (seasonalParam) {
            setSeasonalFilter(seasonalParam);
            setSelectedCategory('时令药膳');
        }
    }, [seasonalParam]);

    /** 清除节气筛选：重置筛选状态并清空 URL 参数 */
    const clearSeasonalFilter = () => {
        setSeasonalFilter(null);
        setSelectedCategory('all');
        setSearchParams({});
    };

    /**
     * 副作用：分类/搜索词/节气筛选变化时重新获取文章列表
     * 注意：searchQuery 变化也会触发，搜索在输入时实时过滤
     */
    useEffect(() => {
        const fetchArticles = async () => {
            setLoading(true);
            try {
                const params = { limit: 50 };
                if (selectedCategory !== 'all') params.category = selectedCategory;
                if (searchQuery) params.search = searchQuery;

                const res = await api.get('/knowledge', { params });
                if (res.data.success) {
                    let filteredArticles = res.data.data;
                    if (seasonalFilter) {
                        filteredArticles = filteredArticles.filter(article =>
                            article.seasonalTerm === seasonalFilter ||
                            article.title?.includes(seasonalFilter)
                        );
                    }
                    setArticles(filteredArticles);
                }
            } catch (error) {
                console.error('获取文章失败:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchArticles();
    }, [selectedCategory, searchQuery, seasonalFilter]);

    /**
     * 处理阅读滚动进度计算
     *
     * 计算公式：(滚动偏移 / 可滚动总高度) × 100
     * 滚动条位于顶部时 progress=0，滚动到底部时 progress=100
     *
     * @param {Event} e - 原生滚动事件
     */
    const handleScroll = (e) => {
        const element = e.target;
        const totalHeight = element.scrollHeight - element.clientHeight;
        const progress = (element.scrollTop / totalHeight) * 100;
        setReadingProgress(progress);
    };

    /**
     * 获取文章详情
     *
     * 调用接口：GET /api/knowledge/{id}
     * 返回数据：{ success: true, data: Article }
     *
     * 成功后重置 readingProgress 为 0（从头开始阅读）
     */
    const fetchArticleDetail = async (id) => {
        try {
            const res = await api.get(`/knowledge/${id}`);
            if (res.data.success) {
                setSelectedArticle(res.data.data);
                setReadingProgress(0);
            }
        } catch (error) {
            console.error('获取文章详情失败:', error);
        }
    };

    /**
     * 点击学习路线中的具体主题
     *
     * 查找逻辑（优先级递减）：
     * 1. 先在当前已加载文章列表中精确匹配标题
     * 2. 未找到则调接口搜索，取第一个结果
     * 3. 实在没有匹配文章则仅设搜索词，让用户自行查看结果
     *
     * 注意：不关闭路线弹窗，让用户可在阅读文章时参考路线
     */
    const handleTopicClick = async (topic) => {
        try {
            const localMatch = articles.find(a => a.title === topic || a.title.includes(topic));
            if (localMatch) {
                fetchArticleDetail(localMatch._id);
                return;
            }

            const res = await api.get('/knowledge', { params: { search: topic } });
            if (res.data.success && res.data.data.length > 0) {
                const exactMatch = res.data.data.find(a => a.title === topic);
                const articleToOpen = exactMatch || res.data.data[0];
                fetchArticleDetail(articleToOpen._id);
            } else {
                setSearchQuery(topic);
            }
        } catch (error) {
            console.error('跳转文章失败:', error);
            setSearchQuery(topic);
        }
    };

    /**
     * 获取难度等级对应的 Tailwind 颜色类名
     *
     * @param {string} difficulty - 难度等级：'入门' | '进阶' | '专业'
     * @returns {string} 对应的颜色类名字符串
     */
    const getDifficultyColor = (difficulty) => {
        switch (difficulty) {
            case '入门': return 'bg-green-100 text-green-700';
            case '进阶': return 'bg-yellow-100 text-yellow-700';
            case '专业': return 'bg-red-100 text-red-700';
            default: return 'bg-blue-100 text-blue-700';
        }
    };

    return (
        <div className="min-h-screen pb-20">
            {/* 页面顶部横幅：新中式科普横幅 */}
            <div className="apothecary-header py-14 mb-8">
                <div className="container text-center">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-semibold tracking-widest uppercase mb-3 border border-[#234F2D]/15">
                        TCM Wisdom · 岐黄文库
                    </span>
                    <motion.h1
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-5xl font-bold mb-4 gradient-text font-serif"
                    >
                        中医科普知识库
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="text-[#5A655D] text-lg max-w-2xl mx-auto"
                    >
                        探索千年智慧，掌握科学养生。从基础理论到日常实践，为您提供专业的中医科普内容。
                    </motion.p>
                </div>
            </div>

            <div className="container grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* 左侧主要内容区（占 3/4 宽度） */}
                <div className="lg:col-span-3 space-y-8">
                    {/* 节气筛选提示横幅：有节气筛选时显示，可一键清除 */}
                    {seasonalFilter && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between"
                        >
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">🍃</span>
                                <div>
                                    <span className="text-emerald-800 font-medium">正在查看：</span>
                                    <span className="text-emerald-600 font-bold ml-1">{seasonalFilter}节气药膳</span>
                                </div>
                            </div>
                            <button
                                onClick={clearSeasonalFilter}
                                className="px-3 py-1 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-lg text-sm transition-colors"
                            >
                                × 清除筛选
                            </button>
                        </motion.div>
                    )}

                    {/* 搜索框 + 分类标签筛选栏 */}
                    <div className="glass-card p-6 space-y-6">
                        {/* 搜索输入框 */}
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="搜索您感兴趣的中医知识..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-primary/30 transition-all outline-none"
                            />
                        </div>

                        {/* 分类标签横向排列 */}
                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={() => setSelectedCategory('all')}
                                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                    selectedCategory === 'all'
                                        ? 'bg-primary text-white shadow-lg shadow-primary/30'
                                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-100'
                                }`}
                            >
                                全部内容
                            </button>
                            {categories.map(cat => (
                                <button
                                    key={cat.name}
                                    onClick={() => setSelectedCategory(cat.name)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                        selectedCategory === cat.name
                                            ? 'bg-primary text-white shadow-lg shadow-primary/30'
                                            : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-100'
                                    }`}
                                >
                                    {categoryIcons[cat.name]} {cat.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 文章列表区 */}
                    {loading ? (
                        /* 加载中状态：居中旋转加载图标 */
                        <div className="flex justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
                        </div>
                    ) : (
                        /* 文章卡片网格：双列响应式布局 */
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <AnimatePresence mode="popLayout">
                                {articles.map((article, index) => (
                                    <motion.div
                                        key={article._id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ delay: index * 0.05 }}
                                        onClick={() => fetchArticleDetail(article._id)}
                                        className="glass-card group cursor-pointer hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 overflow-hidden"
                                    >
                                        {/* 文章封面图 */}
                                        <div className="aspect-video bg-gray-100 relative overflow-hidden">
                                            <img
                                                src={article.imageUrl || `/api/placeholder/400/225`}
                                                alt={article.title}
                                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                                onError={(e) => {
                                                    // 图片加载失败时使用 ui-avatars 生成首字母占位图
                                                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(article.title)}&background=random&size=400`;
                                                }}
                                            />
                                            {/* 分类标签叠压 */}
                                            <div className="absolute top-3 left-3">
                                                <span className="px-3 py-1 bg-black/50 backdrop-blur-md text-white text-xs rounded-full">
                                                    {article.category}
                                                </span>
                                            </div>
                                        </div>

                                        {/* 文章信息区 */}
                                        <div className="p-5 space-y-3">
                                            {/* 难度等级 + 阅读时间 + 浏览量 */}
                                            <div className="flex justify-between items-center">
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${getDifficultyColor(article.difficulty)}`}>
                                                    {article.difficulty}
                                                </span>
                                                <div className="flex items-center gap-3 text-gray-400 text-xs">
                                                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {article.readTime}min</span>
                                                    <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {article.viewCount || 0}</span>
                                                </div>
                                            </div>
                                            {/* 标题：hover 时变为主题色 */}
                                            <h3 className="text-xl font-bold text-gray-800 group-hover:text-primary transition-colors line-clamp-1">
                                                {article.title}
                                            </h3>
                                            {/* 摘要：最多两行截断 */}
                                            <p className="text-gray-500 text-sm line-clamp-2 leading-relaxed">
                                                {article.summary}
                                            </p>
                                            {/* 标签 + 箭头指示器 */}
                                            <div className="pt-2 flex items-center justify-between">
                                                <div className="flex gap-2">
                                                    {article.tags?.slice(0, 2).map(tag => (
                                                        <span key={tag} className="text-[10px] text-primary/60 bg-primary/5 px-2 py-0.5 rounded">#{tag}</span>
                                                    ))}
                                                </div>
                                                <ChevronRight className="w-5 h-5 text-primary opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {/* 右侧边栏（占 1/4 宽度） */}
                <div className="space-y-8">
                    {/* 热门文章排行 */}
                    <div className="glass-card p-6">
                        <div className="flex items-center gap-2 mb-6">
                            <TrendingUp className="w-5 h-5 text-primary" />
                            <h3 className="font-bold text-gray-800">热门文章</h3>
                        </div>
                        <div className="space-y-4">
                            {popularArticles.map((article, index) => (
                                <div
                                    key={article._id}
                                    onClick={() => fetchArticleDetail(article._id)}
                                    className="flex gap-3 group cursor-pointer"
                                >
                                    {/* 排名数字：前3名高亮 */}
                                    <span className={`flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-lg text-xs font-bold ${
                                        index < 3 ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-400'
                                    }`}>
                                        {index + 1}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-medium text-gray-700 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                                            {article.title}
                                        </h4>
                                        <span className="text-[10px] text-gray-400">{article.viewCount} 次阅读</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* 学习路线卡片 */}
                    <div className="glass-card p-6 bg-gradient-to-br from-primary to-primary-dark text-white relative overflow-hidden group">
                        <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                        <h3 className="font-bold mb-4 flex items-center gap-2 relative z-10">
                            <Bookmark className="w-5 h-5" /> 学习路线
                        </h3>
                        <p className="text-white/80 text-xs mb-4 leading-relaxed relative z-10">
                            建议从"基础理论"开始，逐步深入了解诊断方法和体质养生。
                        </p>
                        <button
                            onClick={() => setShowLearningPath(true)}
                            className="w-full py-2 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-xl text-sm font-medium transition-all relative z-10 border border-white/10"
                        >
                            查看详细路线
                        </button>
                    </div>

                    {/* 互动入口卡片 */}
                    <div className="glass-card p-6 text-center space-y-4">
                        <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center mx-auto text-secondary">
                            <MessageSquare className="w-6 h-6" />
                        </div>
                        <h4 className="font-bold text-gray-800">有疑问？</h4>
                        <p className="text-gray-500 text-xs">加入我们的中医爱好者社区，与专家和同好交流。</p>
                        <button className="text-primary text-sm font-bold hover:underline">立即加入 →</button>
                    </div>
                </div>
            </div>

            {/* ================================================
             * 文章详情弹窗
             * ================================================ */}
            <AnimatePresence>
                {selectedArticle && (
                    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-8">
                        {/* 遮罩层 */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedArticle(null)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden relative z-10 flex flex-col"
                        >
                            {/* 阅读进度条：固定在弹窗顶部 */}
                            <div className="absolute top-0 left-0 w-full h-1 bg-gray-100 z-50">
                                <motion.div
                                    className="h-full bg-primary"
                                    style={{ width: `${readingProgress}%` }}
                                />
                            </div>

                            {/* 顶部工具栏：难度标签 + 阅读时间 + 分享/关闭按钮 */}
                            <div className="flex items-center justify-between p-4 border-b border-gray-50 sticky top-0 bg-white/80 backdrop-blur-md z-40">
                                <div className="flex items-center gap-4">
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${getDifficultyColor(selectedArticle.difficulty)}`}>
                                        {selectedArticle.difficulty}
                                    </span>
                                    <span className="text-gray-400 text-xs flex items-center gap-1">
                                        <Clock className="w-3 h-3" /> {selectedArticle.readTime} 分钟阅读
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
                                        <Share2 className="w-5 h-5" />
                                    </button>
                                    <button
                                        onClick={() => setSelectedArticle(null)}
                                        className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            {/* 文章正文：可滚动，滚动时触发 handleScroll 更新进度条 */}
                            <div
                                className="flex-1 overflow-y-auto p-6 md:p-12"
                                onScroll={handleScroll}
                            >
                                <header className="mb-10 text-center">
                                    <span className="text-primary font-bold text-sm tracking-widest uppercase mb-2 block">
                                        {selectedArticle.category}
                                    </span>
                                    <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-6 font-serif leading-tight">
                                        {selectedArticle.title}
                                    </h2>
                                    <div className="flex items-center justify-center gap-6 text-gray-400 text-sm">
                                        <span className="flex items-center gap-1"><Eye className="w-4 h-4" /> {selectedArticle.viewCount} 次阅读</span>
                                        <span>发布于：{new Date(selectedArticle.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </header>

                                {/* 文章主体内容： dangerouslySetInnerHTML 渲染后端返回的 HTML */}
                                <div className="prose prose-lg prose-primary max-w-none">
                                    <div
                                        className="article-content leading-relaxed text-gray-700 space-y-6"
                                        dangerouslySetInnerHTML={{ __html: selectedArticle.content }}
                                    />
                                </div>

                                <footer className="mt-12 pt-8 border-t border-gray-100">
                                    {/* 标签组 */}
                                    <div className="flex flex-wrap gap-2 mb-8">
                                        {selectedArticle.tags?.map(tag => (
                                            <span key={tag} className="px-4 py-1.5 bg-gray-50 text-gray-500 rounded-full text-sm">
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>

                                    {/* 分享引导卡片 */}
                                    <div className="bg-primary/5 rounded-2xl p-6 text-center">
                                        <h4 className="font-bold text-primary mb-2">觉得有帮助吗？</h4>
                                        <p className="text-gray-600 text-sm mb-4">分享给您的家人和朋友，一起传播中医智慧。</p>
                                        <div className="flex justify-center gap-4">
                                            <button className="btn btn-primary px-6 py-2 rounded-xl text-sm">
                                                分享文章
                                            </button>
                                            <button className="px-6 py-2 bg-white border border-primary/20 text-primary rounded-xl text-sm font-bold hover:bg-primary/5 transition-all">
                                                收藏本文
                                            </button>
                                        </div>
                                    </div>
                                </footer>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ================================================
             * 学习路线弹窗
             * 四阶段垂直时间轴布局
             * ================================================ */}
            <AnimatePresence>
                {showLearningPath && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-8">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowLearningPath(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden relative z-10 flex flex-col"
                        >
                            {/* 弹窗头部：图标 + 标题 + 关闭按钮 */}
                            <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                        <MapPin className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-800">中医学习进阶路线</h3>
                                        <p className="text-xs text-gray-500">循序渐进，系统掌握中医智慧</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowLearningPath(false)}
                                    className="p-2 hover:bg-gray-200 rounded-full text-gray-400 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* 四阶段时间轴内容区 */}
                            <div className="flex-1 overflow-y-auto p-6 md:p-8">
                                {/* 时间轴竖线：伪元素实现，连接各阶段圆点 */}
                                <div className="relative space-y-8 before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100">
                                    {learningPath.map((item, index) => (
                                        <motion.div
                                            key={index}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.1 }}
                                            className="relative pl-12"
                                        >
                                            {/* 阶段圆点：渐变色圆形图标 */}
                                            <div className={`absolute left-0 top-0 w-10 h-10 rounded-full border-4 border-white shadow-lg flex items-center justify-center text-white bg-gradient-to-br ${item.color} z-10`}>
                                                <span className="text-lg">{item.icon}</span>
                                            </div>

                                            {/* 阶段内容卡片 */}
                                            <div className="glass-card p-5 hover:shadow-md transition-shadow border-l-4 border-l-transparent hover:border-l-primary">
                                                <span className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1 block">
                                                    {item.stage}
                                                </span>
                                                <h4 className="text-lg font-bold text-gray-800 mb-2">{item.title}</h4>
                                                <p className="text-sm text-gray-500 mb-4 leading-relaxed">
                                                    {item.description}
                                                </p>
                                                {/* 具体主题按钮组：点击可跳转搜索 */}
                                                <div className="flex flex-wrap gap-2">
                                                    {item.topics.map(topic => (
                                                        <button
                                                            key={topic}
                                                            onClick={() => handleTopicClick(topic)}
                                                            className="px-3 py-1 bg-gray-50 hover:bg-primary/5 text-gray-600 hover:text-primary rounded-lg text-xs transition-colors flex items-center gap-1 border border-gray-100"
                                                        >
                                                            <CheckCircle2 className="w-3 h-3" />
                                                            {topic}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </div>

                            {/* 弹窗底部提示 */}
                            <div className="p-6 bg-gray-50 border-t border-gray-100 text-center">
                                <p className="text-xs text-gray-400">
                                    提示：点击具体主题可直接搜索相关文章
                                </p>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default KnowledgeBase;
