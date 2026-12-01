import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ChefHat, Clock, Flame, Heart, Leaf, Stethoscope, Sparkles } from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';
import { buildDoctorsConversionUrl } from '../utils/conversion';

/**
 * Recipes - 药膳食疗列表页面
 *
 * 功能说明：
 * - 展示系统中全部药膳数据，支持关键词搜索、体质筛选、分类筛选
 * - 筛选逻辑在前端完成，支持搜索词 + 体质 + 分类三重叠加过滤
 * - 点击药膳卡片可展开详情弹窗，查看功效、食材、步骤与小贴士
 * - 列表卡片展示分类图标、适合体质、烹饪时长、难度等核心信息
 * - 加载阶段显示骨架屏，筛选无结果时显示空状态提示
 *
 * 数据流：
 * 1. 组件挂载时调用 fetchRecipes 获取药膳列表
 * 2. 用户输入搜索词或切换筛选条件后，通过 filteredRecipes 前端过滤
 * 3. 点击卡片时设置 selectedRecipe，驱动弹窗展示详情
 * 4. 点击遮罩或关闭按钮时清空 selectedRecipe，关闭详情弹窗
 *
 * 依赖：
 * - api: 来自 ../services/api，封装药膳列表接口
 * - SkeletonGrid: 来自 ../components/SkeletonCard，列表骨架屏组件
 * - framer-motion: 用于卡片交互动画与弹窗过渡动画
 * - lucide-react: 页面图标库
 */

// 体质类型列表，用于“按体质筛选”按钮组
const CONSTITUTIONS = [
    '全部', '气虚质', '阳虚质', '阴虚质', '痰湿质',
    '湿热质', '血瘀质', '血虚质', '气郁质', '特禀质', '平和质'
];

// 药膳分类列表，用于“按分类筛选”按钮组
const CATEGORIES = ['全部', '汤品', '粥品', '茶饮', '菜肴', '甜品'];

/**
 * 药膳食疗页面组件
 *
 * 状态说明：
 * - recipes: 后端返回的药膳原始列表
 * - loading: 列表加载状态，控制骨架屏/结果区渲染
 * - searchTerm: 搜索关键词（名称/拼音/功效匹配）
 * - selectedConstitution: 当前选中体质（'全部' 表示不过滤）
 * - selectedCategory: 当前选中分类（'全部' 表示不过滤）
 * - selectedRecipe: 当前选中药膳对象（用于详情弹窗）
 */
const Recipes = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const urlConst = searchParams.get('constitution');
    const urlSearch = searchParams.get('search') || '';
    const [recipes, setRecipes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState(urlSearch);
    const [selectedConstitution, setSelectedConstitution] = useState(
        urlConst && CONSTITUTIONS.includes(urlConst) ? urlConst : '全部'
    );
    const [selectedCategory, setSelectedCategory] = useState('全部');
    const [selectedRecipe, setSelectedRecipe] = useState(null);

    useEffect(() => {
        const nextConst = searchParams.get('constitution');
        const nextSearch = searchParams.get('search');
        if (nextConst && CONSTITUTIONS.includes(nextConst)) {
            setSelectedConstitution(nextConst);
        }
        if (nextSearch !== null) {
            setSearchTerm(nextSearch);
        }
    }, [searchParams]);

    /**
     * 副作用：页面首次渲染时拉取药膳列表
     */
    useEffect(() => {
        fetchRecipes();
    }, []);

    /**
     * 获取药膳列表
     *
     * 调用接口：GET /api/recipes
     * 返回数据：{ success: true, data: Recipe[] }
     *
     * 错误处理：请求失败时打印错误并结束 loading
     */
    const fetchRecipes = async () => {
        try {
            const response = await api.get('/recipes');
            if (response.data.success) {
                setRecipes(response.data.data);
            }
        } catch (error) {
            console.error('获取药膳失败:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 前端三重过滤：搜索词 + 体质 + 分类
     *
     * 过滤规则：
     * - matchesSearch: 名称 / 拼音(不区分大小写) / 功效 命中关键词
     * - matchesConstitution: targetConstitution 包含所选体质（全部不过滤）
     * - matchesCategory: category 等于所选分类（全部不过滤）
     * - 三个条件同时满足才会进入展示结果
     */
    const filteredRecipes = recipes.filter(recipe => {
        const matchesSearch = recipe.name.includes(searchTerm) ||
            recipe.pinyin.toLowerCase().includes(searchTerm.toLowerCase()) ||
            recipe.functions.includes(searchTerm);

        const matchesConstitution = selectedConstitution === '全部' ||
            (recipe.targetConstitution && recipe.targetConstitution.includes(selectedConstitution));

        const matchesCategory = selectedCategory === '全部' || recipe.category === selectedCategory;

        return matchesSearch && matchesConstitution && matchesCategory;
    });

    /**
     * 根据食材类型返回对应标签颜色
     *
     * @param {string} type 食材类型（herb / food / seasoning）
     * @returns {string} Tailwind 样式类名
     */
    const getIngredientColor = (type) => {
        switch (type) {
            case 'herb': return 'bg-green-100 text-green-700 border-green-200';
            case 'food': return 'bg-orange-100 text-orange-700 border-orange-200';
            case 'seasoning': return 'bg-gray-100 text-gray-600 border-gray-200';
            default: return 'bg-gray-100 text-gray-600';
        }
    };

    /**
     * 根据药膳分类返回对应 Emoji 图标
     *
     * @param {string} category 药膳分类
     * @returns {string} 分类图标字符
     */
    const getCategoryIcon = (category) => {
        switch (category) {
            case '汤品': return '🍲';
            case '粥品': return '🥣';
            case '茶饮': return '🍵';
            case '菜肴': return '🥗';
            case '甜品': return '🍮';
            default: return '🍽️';
        }
    };

    return (
        <div className="min-h-screen pb-20">
            {/* 页面顶部筛选区：新中式药膳食疗横幅 */}
            <div className="apothecary-header py-12 mb-10">
                <div className="container text-center">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C49152]/15 text-[#9B6C33] text-xs font-semibold tracking-widest uppercase mb-3 border border-[#C49152]/25">
                        Medicated Cuisine · 药食同源
                    </span>
                    <h1 className="text-4xl md:text-5xl font-bold mb-3 text-[#234F2D]">
                        药膳食疗
                    </h1>
                    <p className="text-[#5A655D] mb-6">辨识体质，顺应天时，科学食补调养</p>

                    {/* 搜索框 */}
                    <div className="max-w-xl mx-auto relative mb-6">
                        <input
                            type="text"
                            placeholder="搜索药膳（名称、拼音或功效）..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-12 py-4 rounded-full bg-white/95 border border-[#234F2D]/15 shadow-lg shadow-[#234F2D]/5 focus:ring-2 focus:ring-[#C49152]/30 outline-none text-base sm:text-lg"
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
                    <div className="flex justify-center items-center gap-3 text-sm mb-6">
                        <div className="bg-white/90 backdrop-blur px-4 py-1.5 rounded-full shadow-sm border border-[#234F2D]/10">
                            <span className="text-[#5A655D]">全部药膳：</span>
                            <span className="font-bold text-[#234F2D]">{recipes.length} 道</span>
                        </div>
                        {(searchTerm || selectedConstitution !== '全部' || selectedCategory !== '全部') && (
                            <div className="bg-[#C49152]/15 px-4 py-1.5 rounded-full border border-[#C49152]/30">
                                <span className="text-[#9B6C33]">筛选结果：</span>
                                <span className="font-bold text-[#9B6C33]">{filteredRecipes.length}</span>
                            </div>
                        )}
                    </div>

                    {/* 体质筛选按钮组 */}
                    <div className="mb-4">
                        <div className="text-xs text-[#5A655D] mb-2 font-semibold uppercase tracking-wider">按体质筛选</div>
                        <div className="flex flex-wrap justify-center gap-2">
                            {CONSTITUTIONS.map(constitution => (
                                <motion.button
                                    key={constitution}
                                    whileHover={{ scale: 1.04 }}
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() => setSelectedConstitution(constitution)}
                                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${selectedConstitution === constitution
                                        ? 'bg-[#234F2D] text-white border-[#234F2D] shadow-md shadow-[#234F2D]/20'
                                        : 'bg-white/90 text-[#5A655D] border-[#234F2D]/12 hover:border-[#234F2D]/35 hover:text-[#234F2D]'
                                        }`}
                                >
                                    {constitution}
                                </motion.button>
                            ))}
                        </div>
                    </div>

                    {/* 分类筛选按钮组 */}
                    <div>
                        <div className="text-xs text-[#5A655D] mb-2 font-semibold uppercase tracking-wider">按分类筛选</div>
                        <div className="flex flex-wrap justify-center gap-2">
                            {CATEGORIES.map(category => (
                                <motion.button
                                    key={category}
                                    whileHover={{ scale: 1.04 }}
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() => setSelectedCategory(category)}
                                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${selectedCategory === category
                                        ? 'bg-[#C49152] text-white border-[#C49152] shadow-md shadow-[#C49152]/25'
                                        : 'bg-white/90 text-[#5A655D] border-[#C49152]/20 hover:border-[#C49152]/50 hover:text-[#9B6C33]'
                                        }`}
                                >
                                    {category !== '全部' && getCategoryIcon(category)} {category}
                                </motion.button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* 药膳列表展示区 */}
            <div className="container">
                {loading ? (
                    /* 加载中骨架屏：6 张卡片 */
                    <SkeletonGrid count={6} type="card" columns="grid-cols-1 md:grid-cols-2 lg:grid-cols-3" gap="gap-6" />
                ) : filteredRecipes.length === 0 ? (
                    /* 空结果状态 */
                    <div className="text-center py-20">
                        <ChefHat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-bold text-gray-400 mb-2">暂无符合条件的药膳</h3>
                        <p className="text-gray-400">试试调整筛选条件或搜索关键词</p>
                    </div>
                ) : (
                    /* 药膳卡片网格：响应式两列/三列布局 */
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredRecipes.map((recipe, index) => (
                            <motion.div
                                key={recipe.pinyin}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                whileHover={{ y: -5 }}
                                onClick={() => setSelectedRecipe(recipe)}
                                className="bg-white rounded-2xl shadow-md overflow-hidden cursor-pointer group hover:shadow-xl transition-all border border-amber-100"
                            >
                                {/* 卡片顶部：分类图标 + 名称 + 分类标签 */}
                                <div className="bg-gradient-to-r from-amber-100 to-orange-100 p-4">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <span className="text-2xl mr-2">{getCategoryIcon(recipe.category)}</span>
                                            <h3 className="text-xl font-bold text-gray-800 inline group-hover:text-amber-600 transition-colors">
                                                {recipe.name}
                                            </h3>
                                        </div>
                                        <span className="px-2 py-1 bg-white/80 rounded-full text-xs text-amber-700">
                                            {recipe.category}
                                        </span>
                                    </div>
                                </div>

                                {/* 卡片内容：体质标签 + 功效 + 烹饪信息 */}
                                <div className="p-4">
                                    {/* 适合体质标签 */}
                                    <div className="flex flex-wrap gap-1 mb-3">
                                        {recipe.targetConstitution?.map(c => (
                                            <span key={c} className="px-2 py-1 bg-green-50 text-green-700 rounded-full text-xs border border-green-100">
                                                {c}
                                            </span>
                                        ))}
                                    </div>

                                    {/* 功效预览 */}
                                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                                        <Leaf className="w-4 h-4 inline mr-1 text-green-500" />
                                        {recipe.functions}
                                    </p>

                                    {/* 烹饪信息：时长 + 难度 */}
                                    <div className="flex items-center justify-between text-xs text-gray-500">
                                        <span className="flex items-center">
                                            <Clock className="w-4 h-4 mr-1" />
                                            {recipe.cookingTime}
                                        </span>
                                        <span className="flex items-center">
                                            <Flame className="w-4 h-4 mr-1" />
                                            {recipe.difficulty}
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 药膳详情弹窗 */}
            <AnimatePresence>
                {selectedRecipe && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        {/* 弹窗遮罩层：点击关闭 */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedRecipe(null)}
                            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        />

                        {/* 弹窗主体 */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative z-10"
                        >
                            {/* 关闭按钮 */}
                            <button
                                onClick={() => setSelectedRecipe(null)}
                                className="absolute top-4 right-4 p-2 bg-white/90 rounded-full hover:bg-gray-100 transition-colors z-20 shadow-md"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            {/* 弹窗头部：名称、分类、适合体质 */}
                            <div className="bg-gradient-to-r from-amber-100 to-orange-100 p-6">
                                <div className="flex items-center gap-3 mb-2">
                                    <span className="text-4xl">{getCategoryIcon(selectedRecipe.category)}</span>
                                    <div>
                                        <h2 className="text-2xl font-bold text-gray-800">{selectedRecipe.name}</h2>
                                        <span className="text-sm text-amber-600">{selectedRecipe.category}</span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 mt-4">
                                    {selectedRecipe.targetConstitution?.map(c => (
                                        <span key={c} className="px-3 py-1 bg-white/80 text-green-700 rounded-full text-sm">
                                            适合{c}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* 弹窗内容区 */}
                            <div className="p-6 space-y-6">
                                {/* 基本信息：烹饪时间与难度 */}
                                <div className="flex gap-4">
                                    <div className="flex items-center text-gray-600">
                                        <Clock className="w-5 h-5 mr-2 text-amber-500" />
                                        {selectedRecipe.cookingTime}
                                    </div>
                                    <div className="flex items-center text-gray-600">
                                        <Flame className="w-5 h-5 mr-2 text-orange-500" />
                                        难度：{selectedRecipe.difficulty}
                                    </div>
                                </div>

                                {/* 功效说明 */}
                                <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                                    <h3 className="font-bold text-green-800 mb-2 flex items-center">
                                        <Leaf className="w-5 h-5 mr-2" />
                                        功效
                                    </h3>
                                    <p className="text-green-700">{selectedRecipe.functions}</p>
                                </div>

                                {/* 食材清单 */}
                                <div>
                                    <h3 className="font-bold text-gray-800 mb-3 flex items-center">
                                        <ChefHat className="w-5 h-5 mr-2 text-amber-500" />
                                        食材清单
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedRecipe.ingredients?.map((ing, i) => (
                                            <span
                                                key={i}
                                                className={`px-3 py-1.5 rounded-full text-sm border ${getIngredientColor(ing.type)}`}
                                            >
                                                {ing.name} {ing.amount}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* 制作步骤 */}
                                <div>
                                    <h3 className="font-bold text-gray-800 mb-3">📝 制作步骤</h3>
                                    <ol className="space-y-3">
                                        {selectedRecipe.steps?.map((step, i) => (
                                            <li key={i} className="flex gap-3">
                                                <span className="flex-shrink-0 w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                                                    {i + 1}
                                                </span>
                                                <span className="text-gray-700">{step}</span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>

                                {/* 小贴士（可选字段） */}
                                {selectedRecipe.tips && (
                                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                                        <h3 className="font-bold text-amber-800 mb-2">💡 小贴士</h3>
                                        <p className="text-amber-700 text-sm">{selectedRecipe.tips}</p>
                                    </div>
                                )}

                                {/* 商业转化承接区 */}
                                <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <div className="font-bold text-emerald-900 text-sm">想确认这道药膳是否适合您的体质？</div>
                                        <p className="text-xs text-emerald-700 mt-0.5">可先进行 AI 体质辨识，或携带本食疗方案咨询医师</p>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedRecipe(null);
                                                navigate('/recommend');
                                            }}
                                            className="px-3.5 py-2 bg-white border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold hover:bg-emerald-50 transition flex items-center gap-1"
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            测体质
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const recipe = selectedRecipe;
                                                setSelectedRecipe(null);
                                                navigate(
                                                    buildDoctorsConversionUrl({
                                                        constitution: recipe.targetConstitution?.[0] || '',
                                                        context: `咨询药膳食疗：${recipe.name}`,
                                                        source: 'recipe'
                                                    })
                                                );
                                            }}
                                            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl text-xs font-bold shadow hover:shadow-md transition flex items-center gap-1.5"
                                        >
                                            <Stethoscope className="w-3.5 h-3.5" />
                                            咨询调理医师
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Recipes;
