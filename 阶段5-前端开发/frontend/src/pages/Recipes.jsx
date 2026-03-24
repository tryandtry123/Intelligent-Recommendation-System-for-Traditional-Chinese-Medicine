import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ChefHat, Clock, Flame, Heart, Leaf } from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';

// 体质类型列表
const CONSTITUTIONS = [
    '全部', '气虚质', '阳虚质', '阴虚质', '痰湿质',
    '湿热质', '血瘀质', '气郁质', '特禀质', '平和质'
];

// 分类列表
const CATEGORIES = ['全部', '汤品', '粥品', '茶饮', '菜肴', '甜品'];

const Recipes = () => {
    const [recipes, setRecipes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedConstitution, setSelectedConstitution] = useState('全部');
    const [selectedCategory, setSelectedCategory] = useState('全部');
    const [selectedRecipe, setSelectedRecipe] = useState(null);

    useEffect(() => {
        fetchRecipes();
    }, []);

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

    // 过滤逻辑
    const filteredRecipes = recipes.filter(recipe => {
        const matchesSearch = recipe.name.includes(searchTerm) ||
            recipe.pinyin.toLowerCase().includes(searchTerm.toLowerCase()) ||
            recipe.functions.includes(searchTerm);

        const matchesConstitution = selectedConstitution === '全部' ||
            (recipe.targetConstitution && recipe.targetConstitution.includes(selectedConstitution));

        const matchesCategory = selectedCategory === '全部' || recipe.category === selectedCategory;

        return matchesSearch && matchesConstitution && matchesCategory;
    });

    // 获取食材类型图标颜色
    const getIngredientColor = (type) => {
        switch (type) {
            case 'herb': return 'bg-green-100 text-green-700 border-green-200';
            case 'food': return 'bg-orange-100 text-orange-700 border-orange-200';
            case 'seasoning': return 'bg-gray-100 text-gray-600 border-gray-200';
            default: return 'bg-gray-100 text-gray-600';
        }
    };

    // 获取分类图标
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
            {/* 顶部搜索区 */}
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 py-12 mb-8">
                <div className="container text-center">
                    <h1 className="text-4xl font-bold mb-2 text-amber-800">
                        🍲 药膳食疗
                    </h1>
                    <p className="text-amber-600 mb-6">根据体质，科学食补</p>

                    {/* 搜索框 */}
                    <div className="max-w-xl mx-auto relative mb-8">
                        <input
                            type="text"
                            placeholder="搜索药膳（名称、拼音或功效）..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 rounded-full border-none shadow-lg focus:ring-2 focus:ring-amber-400 outline-none text-lg"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
                    </div>

                    {/* 数量统计 */}
                    <div className="flex justify-center items-center gap-4 text-sm mb-6">
                        <div className="bg-white/80 backdrop-blur px-4 py-2 rounded-full shadow-sm border border-amber-200">
                            <span className="text-gray-500">全部药膳：</span>
                            <span className="font-bold text-amber-600">{recipes.length}</span>
                        </div>
                        {(searchTerm || selectedConstitution !== '全部' || selectedCategory !== '全部') && (
                            <div className="bg-amber-100 px-4 py-2 rounded-full border border-amber-200">
                                <span className="text-amber-600">筛选结果：</span>
                                <span className="font-bold text-amber-700">{filteredRecipes.length}</span>
                            </div>
                        )}
                    </div>

                    {/* 体质筛选 */}
                    <div className="mb-4">
                        <div className="text-sm text-amber-700 mb-2 font-medium">按体质筛选</div>
                        <div className="flex flex-wrap justify-center gap-2">
                            {CONSTITUTIONS.map(constitution => (
                                <motion.button
                                    key={constitution}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => setSelectedConstitution(constitution)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${selectedConstitution === constitution
                                        ? 'bg-amber-500 text-white border-amber-500 shadow-md'
                                        : 'bg-white text-gray-600 border-gray-200 hover:border-amber-300'
                                        }`}
                                >
                                    {constitution}
                                </motion.button>
                            ))}
                        </div>
                    </div>

                    {/* 分类筛选 */}
                    <div>
                        <div className="text-sm text-amber-700 mb-2 font-medium">按分类筛选</div>
                        <div className="flex flex-wrap justify-center gap-2">
                            {CATEGORIES.map(category => (
                                <motion.button
                                    key={category}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => setSelectedCategory(category)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${selectedCategory === category
                                        ? 'bg-orange-500 text-white border-orange-500 shadow-md'
                                        : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300'
                                        }`}
                                >
                                    {category !== '全部' && getCategoryIcon(category)} {category}
                                </motion.button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* 药膳列表 */}
            <div className="container">
                {loading ? (
                    <SkeletonGrid count={6} type="card" columns="grid-cols-1 md:grid-cols-2 lg:grid-cols-3" gap="gap-6" />
                ) : filteredRecipes.length === 0 ? (
                    <div className="text-center py-20">
                        <ChefHat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-bold text-gray-400 mb-2">暂无符合条件的药膳</h3>
                        <p className="text-gray-400">试试调整筛选条件或搜索关键词</p>
                    </div>
                ) : (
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
                                {/* 卡片顶部 */}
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

                                {/* 卡片内容 */}
                                <div className="p-4">
                                    {/* 适合体质 */}
                                    <div className="flex flex-wrap gap-1 mb-3">
                                        {recipe.targetConstitution?.map(c => (
                                            <span key={c} className="px-2 py-1 bg-green-50 text-green-700 rounded-full text-xs border border-green-100">
                                                {c}
                                            </span>
                                        ))}
                                    </div>

                                    {/* 功效 */}
                                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                                        <Leaf className="w-4 h-4 inline mr-1 text-green-500" />
                                        {recipe.functions}
                                    </p>

                                    {/* 烹饪信息 */}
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

            {/* 详情弹窗 */}
            <AnimatePresence>
                {selectedRecipe && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedRecipe(null)}
                            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        />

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

                            {/* 头部 */}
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

                            {/* 内容 */}
                            <div className="p-6 space-y-6">
                                {/* 基本信息 */}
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

                                {/* 功效 */}
                                <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                                    <h3 className="font-bold text-green-800 mb-2 flex items-center">
                                        <Leaf className="w-5 h-5 mr-2" />
                                        功效
                                    </h3>
                                    <p className="text-green-700">{selectedRecipe.functions}</p>
                                </div>

                                {/* 食材 */}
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

                                {/* 步骤 */}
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

                                {/* 小贴士 */}
                                {selectedRecipe.tips && (
                                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                                        <h3 className="font-bold text-amber-800 mb-2">💡 小贴士</h3>
                                        <p className="text-amber-700 text-sm">{selectedRecipe.tips}</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Recipes;
