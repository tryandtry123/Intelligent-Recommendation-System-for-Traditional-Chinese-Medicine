import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Utensils, Heart, Wind, ChevronLeft, ChevronRight, Sparkles, BookOpen, Stethoscope } from 'lucide-react';
import api from '../services/api';
import SeasonalAnimation from '../components/SeasonalAnimation';
import RecipeModal from '../components/RecipeModal';
import { buildDoctorsConversionUrl } from '../utils/conversion';

/**
 * SeasonalHealth - 节气养生页面
 *
 * 功能说明：
 * - 展示当前节气与二十四节气列表，支持用户切换查看任意节气内容
 * - 结合节气建议展示饮食养生、起居调理、情志调养三大模块
 * - 根据所选节气的推荐食材，从药膳库中智能筛选时令推荐药膳
 * - 支持点击药膳卡片打开 RecipeModal 查看完整食疗详情
 * - 支持跳转知识库并携带 seasonal 参数，联动节气主题学习
 *
 * 数据流：
 * 1. 页面初始化时串行请求：当前节气、全部节气、药膳列表
 * 2. 默认将 selectedTerm 设为当前节气，驱动首屏展示
 * 3. 用户点击节气按钮后更新 selectedTerm，联动更新动画、建议与推荐药膳
 * 4. 通过 selectedTerm.foods 与药膳名称/食材匹配生成 recommendedRecipes
 * 5. 点击药膳卡片设置 selectedRecipe，触发详情弹窗显示
 *
 * 依赖：
 * - api: 来自 ../services/api，封装节气与药膳接口
 * - SeasonalAnimation: 节气动态背景组件
 * - RecipeModal: 药膳详情弹窗组件
 * - framer-motion: 动画与过渡效果
 * - lucide-react: 页面图标
 */
const SeasonalHealth = () => {
    /**
     * 页面核心状态
     * - currentTerm: 当前真实节气（后端返回）
     * - allTerms: 二十四节气完整列表
     * - selectedTerm: 当前页面选中的节气
     * - recipes: 全部药膳列表
     * - loading: 首屏数据加载状态
     * - error: 数据请求失败提示
     * - selectedRecipe: 当前选中的药膳（用于详情弹窗）
     */
    const [currentTerm, setCurrentTerm] = useState(null);
    const [allTerms, setAllTerms] = useState([]);
    const [selectedTerm, setSelectedTerm] = useState(null);
    const [recipes, setRecipes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedRecipe, setSelectedRecipe] = useState(null);

    /**
     * 副作用：初始化页面数据
     *
     * 请求顺序：
     * 1. 获取当前节气 /seasonal/current
     * 2. 获取二十四节气 /seasonal/all
     * 3. 获取药膳列表 /recipes（供节气匹配使用）
     */
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                // 获取当前节气，并设置为默认选中节气
                const currentRes = await api.get('/seasonal/current');
                if (currentRes.data) {
                    setCurrentTerm(currentRes.data.solarTerm);
                    setSelectedTerm(currentRes.data.solarTerm);
                }

                // 获取二十四节气完整列表（用于顶部切换）
                const allRes = await api.get('/seasonal/all');
                if (allRes.data) {
                    setAllTerms(allRes.data);
                }

                // 获取药膳列表（用于后续按节气食材匹配）
                const recipesRes = await api.get('/recipes');
                if (recipesRes.data.success) {
                    setRecipes(recipesRes.data.data);
                }
            } catch (err) {
                console.error('获取节气数据失败:', err);
                setError('无法获取节气信息，请稍后再试');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    /**
     * 根据当前选中节气筛选推荐药膳
     *
     * 匹配规则：
     * - 若 recipe.name 包含节气推荐食材，判定命中
     * - 或 recipe.ingredients 中任一食材名称包含推荐食材，判定命中
     * - 最终仅展示前 3 条，作为节气推荐位
     */
    const recommendedRecipes = recipes.filter(recipe => {
        if (!selectedTerm) return false;
        return selectedTerm.foods.some(food =>
            recipe.name.includes(food) ||
            recipe.ingredients.some(ing => ing.name.includes(food))
        );
    }).slice(0, 3);

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-stone-50">
                <div className="relative">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-emerald-600"></div>
                    <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-500 w-6 h-6" />
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen bg-stone-50 text-red-600 p-4 text-center">
                <div className="text-6xl mb-4">⚠️</div>
                <h2 className="text-2xl font-bold mb-2">{error}</h2>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-4 px-6 py-2 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 transition-colors"
                >
                    重试
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FAF7F0] pb-20 font-serif">
            {/* 首屏英雄区：节气动态背景 + 当前节气名称 + 摘要文案 */}
            <section className="relative h-[64vh] pt-16 flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <SeasonalAnimation
                        key={selectedTerm?.name}
                        solarTermName={selectedTerm?.name || '立春'}
                        particleCount={40}
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#132919]/60 via-[#1b3a23]/35 to-[#FAF7F0]"></div>
                </div>

                <div className="container relative z-10 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={selectedTerm?.name}
                        transition={{ duration: 0.8 }}
                    >
                        <span className="inline-block px-4 py-1 bg-white/20 backdrop-blur-md rounded-full text-[#FAF7F0] text-sm mb-4 border border-[#E6C79C]/40 font-sans">
                            {selectedTerm?.name === currentTerm?.name ? '✨ 今日节气' : '🔍 节气预览'}
                        </span>
                        <h1 className="text-7xl md:text-9xl font-bold !text-white mb-4 tracking-widest" style={{ textShadow: '0 4px 20px rgba(0,0,0,0.45), 0 2px 6px rgba(0,0,0,0.3)' }}>
                            {selectedTerm?.name}
                        </h1>
                        <p className="text-xl md:text-2xl text-white/95 max-w-2xl mx-auto drop-shadow-lg italic">
                            "{selectedTerm?.advice.split('。')[0]}。"
                        </p>
                    </motion.div>
                </div>

                {/* 底部渐变遮罩：衔接首屏与正文背景 */}
                <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-[#FAF7F0] to-transparent"></div>
            </section>

            {/* 节气选择区：横向滚动展示二十四节气按钮 */}
            <section className="container -mt-16 relative z-20 mb-16">
                <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl p-6 border border-white/50 overflow-hidden">
                    <div className="flex items-center justify-between mb-6 px-4">
                        <h2 className="text-2xl font-bold text-stone-800 flex items-center">
                            <Calendar className="w-6 h-6 mr-2 text-emerald-600" />
                            二十四节气
                        </h2>
                        <div className="text-sm text-stone-500">点击探索不同时节的养生智慧</div>
                    </div>

                    <div className="flex overflow-x-auto pb-4 gap-4 scrollbar-hide px-2">
                        {allTerms.map((term) => (
                            <motion.button
                                key={term.name}
                                whileHover={{ y: -5 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setSelectedTerm(term)}
                                className={`flex-shrink-0 w-20 h-28 rounded-2xl flex flex-col items-center justify-center transition-all border ${selectedTerm?.name === term.name
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-200'
                                    : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-emerald-300 hover:bg-emerald-50'
                                    }`}
                            >
                                <span className="text-2xl font-bold mb-2">{term.name[0]}</span>
                                <span className="text-2xl font-bold">{term.name[1]}</span>
                                <span className="text-[10px] mt-1 opacity-60">{term.date_approx}</span>
                            </motion.button>
                        ))}
                    </div>
                </div>
            </section>

            {/* 养生建议区：饮食 / 起居 / 情志 三栏内容 */}
            <section className="container grid md:grid-cols-3 gap-8 mb-16">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    className="bg-white p-8 rounded-3xl shadow-xl border border-stone-100 relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                    <Utensils className="w-10 h-10 text-emerald-600 mb-6 relative z-10" />
                    <h3 className="text-2xl font-bold text-stone-800 mb-4 relative z-10">饮食养生</h3>
                    <div className="space-y-4 relative z-10">
                        <p className="text-stone-600 leading-relaxed">
                            {selectedTerm?.advice.includes('饮食')
                                ? selectedTerm.advice.split('饮食')[1].split('。')[0]
                                : '建议饮食清淡，顺应时令，多食新鲜蔬果。'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {selectedTerm?.foods.map(food => (
                                <span key={food} className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-sm border border-emerald-100">
                                    {food}
                                </span>
                            ))}
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.1 }}
                    className="bg-white p-8 rounded-3xl shadow-xl border border-stone-100 relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                    <Wind className="w-10 h-10 text-amber-600 mb-6 relative z-10" />
                    <h3 className="text-2xl font-bold text-stone-800 mb-4 relative z-10">起居调理</h3>
                    <div className="space-y-4 relative z-10">
                        <p className="text-stone-600 leading-relaxed">
                            {selectedTerm?.advice.includes('起居')
                                ? selectedTerm.advice.split('起居')[1].split('。')[0]
                                : '顺应天时，早睡晚起，注意保暖与通风。'}
                        </p>
                        <p className="text-stone-500 text-sm italic">
                            "春生、夏长、秋收、冬藏，此天道之大经也。"
                        </p>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 }}
                    className="bg-white p-8 rounded-3xl shadow-xl border border-stone-100 relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                    <Heart className="w-10 h-10 text-rose-600 mb-6 relative z-10" />
                    <h3 className="text-2xl font-bold text-stone-800 mb-4 relative z-10">情志调养</h3>
                    <div className="space-y-4 relative z-10">
                        <p className="text-stone-600 leading-relaxed">
                            保持心情舒畅，避免大喜大悲。静心养气，调和阴阳。
                        </p>
                        <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100 text-stone-500 text-sm">
                            💡 建议：每日冥想10分钟，或进行深呼吸练习。
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* 时令推荐药膳区：基于所选节气与食材关键词匹配 */}
            <section className="container mb-16">
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-3xl font-bold text-stone-800 flex items-center">
                        <Utensils className="w-8 h-8 mr-3 text-emerald-600" />
                        时令推荐药膳
                    </h2>
                    <Link
                        to={`/knowledge?seasonal=${encodeURIComponent(selectedTerm?.name || '')}`}
                        className="text-emerald-600 hover:text-emerald-700 font-medium flex items-center transition-colors"
                    >
                        查看更多 <ChevronRight className="w-4 h-4 ml-1" />
                    </Link>
                </div>

                {recommendedRecipes.length > 0 ? (
                    <div className="grid md:grid-cols-3 gap-8">
                        {recommendedRecipes.map((recipe, index) => (
                            <motion.div
                                key={recipe.name}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                                onClick={() => setSelectedRecipe(recipe)}
                                className="bg-white rounded-3xl shadow-lg overflow-hidden border border-stone-100 group cursor-pointer hover:shadow-2xl transition-all"
                            >
                                <div className="h-48 bg-stone-200 relative overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10"></div>
                                    <div className="absolute bottom-4 left-4 z-20">
                                        <span className="px-2 py-1 bg-emerald-600 text-white text-[10px] rounded-md mb-2 inline-block">
                                            {recipe.category}
                                        </span>
                                        <h4 className="text-xl font-bold text-white">{recipe.name}</h4>
                                    </div>
                                    {/* 占位插图：当前版本未接入真实药膳封面图 */}
                                    <div className="absolute inset-0 flex items-center justify-center text-stone-400 text-4xl">
                                        🍲
                                    </div>
                                </div>
                                <div className="p-6">
                                    <p className="text-sm text-stone-600 line-clamp-2 mb-4">
                                        {recipe.functions}
                                    </p>
                                    <div className="flex items-center justify-between text-xs text-stone-400">
                                        <span>⏱️ {recipe.cookingTime}</span>
                                        <span>🔥 {recipe.difficulty}</span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-stone-100/50 rounded-3xl p-12 text-center border-2 border-dashed border-stone-200">
                        <BookOpen className="w-12 h-12 text-stone-300 mx-auto mb-4" />
                        <p className="text-stone-500">暂无该节气的专属推荐，建议参考通用养生药膳。</p>
                    </div>
                )}
            </section>

            {/* 节气个性化调理导流区：打通"节气内容 -> 体质辨识/名医问诊"商业闭环 */}
            <section className="container mb-12">
                <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 rounded-[2.5rem] p-8 md:p-10 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs mb-3 font-sans">
                            <Sparkles className="w-3.5 h-3.5" />
                            时令定制 · 治未病服务
                        </span>
                        <h3 className="text-2xl md:text-3xl font-bold mb-2">
                            顺应【{selectedTerm?.name || '当季'}】节气 · 定制您的个人调理方案
                        </h3>
                        <p className="text-emerald-100 text-sm md:text-base font-sans">
                            不同体质在同节气下的进补侧重点各异，先完成体质辨识或直接携带当前节气向中医师发起 AI 预问诊。
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3 font-sans flex-shrink-0">
                        <Link
                            to="/recommend"
                            className="px-6 py-3.5 bg-white/15 hover:bg-white/25 text-white border border-white/30 rounded-xl font-semibold transition flex items-center gap-2"
                        >
                            <Sparkles className="w-4 h-4" />
                            先测体质匹配方案
                        </Link>
                        <Link
                            to={buildDoctorsConversionUrl({
                                context: `${selectedTerm?.name || '当季'}节气养生调理`,
                                source: 'seasonal'
                            })}
                            className="px-6 py-3.5 bg-white text-emerald-700 hover:bg-emerald-50 rounded-xl font-bold shadow-lg transition flex items-center gap-2"
                        >
                            <Stethoscope className="w-4 h-4" />
                            咨询节气养生医师
                        </Link>
                    </div>
                </div>
            </section>

            {/* 知识库联动区：引导用户深入学习中医四季养生理论 */}
            <section className="container">
                <div className="bg-stone-800 rounded-[3rem] p-12 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full -ml-32 -mb-32 blur-3xl"></div>

                    <div className="max-w-2xl relative z-10">
                        <h2 className="text-4xl font-bold mb-6 !text-white">深入了解中医养生</h2>
                        <p className="text-stone-300 text-lg mb-8 leading-relaxed">
                            中医养生讲究“天人合一”，通过顺应自然界的阴阳消长，调理人体的气血运行。
                            想要了解更多关于四季养生的理论基础？
                        </p>
                        <Link to="/knowledge" className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold transition-all transform hover:scale-105 shadow-xl shadow-emerald-900/20 inline-block">
                            前往知识库探索 📚
                        </Link>
                    </div>
                </div>
            </section>

            {/* 药膳详情弹窗：点击推荐药膳卡片时显示 */}
            <AnimatePresence>
                {selectedRecipe && (
                    <RecipeModal
                        recipe={selectedRecipe}
                        onClose={() => setSelectedRecipe(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default SeasonalHealth;
