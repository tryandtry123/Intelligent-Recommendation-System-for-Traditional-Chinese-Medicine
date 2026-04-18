import React, { useState, useMemo } from 'react';
import { X, Check, Search, ChevronRight, ChevronLeft, Trash2, Thermometer, Brain, Heart, UtensilsCrossed, Wind, Bone, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * SymptomSelector 组件
 * 
 * 功能描述：
 * 该组件是一个交互式的症状选择器，专门为中医智能推荐系统设计。
 * 它允许用户通过分类浏览或关键词搜索来选择相关的身体症状。
 * 
 * 核心功能：
 * 1. 症状分类展示：将中医常见症状按部位和系统进行专业化分类。
 * 2. 实时搜索：支持用户通过关键词快速定位症状。
 * 3. 选中状态维护：支持多选，并能实时展示已选择的症状列表。
 * 4. 动画交互：利用 framer-motion 提供平滑的切换和动效。
 */

// 专业化的症状分类数据
// 每个分类包含 ID、显示名、图标、背景渐变色、浅背景色以及具体的症状列表
const symptomCategories = [
    {
        id: 'quanshen',
        name: '全身症状',
        Icon: Thermometer,
        color: 'from-slate-600 to-slate-800',
        lightColor: 'bg-slate-100 text-slate-700',
        symptoms: ['发热', '恶寒', '畏寒', '乏力', '疲劳', '消瘦', '自汗', '盗汗']
    },
    {
        id: 'toumian',
        name: '头面五官',
        Icon: Brain,
        color: 'from-slate-600 to-slate-800',
        lightColor: 'bg-slate-100 text-slate-700',
        symptoms: ['头痛', '头晕', '眩晕', '耳鸣', '失眠', '多梦', '健忘']
    },
    {
        id: 'xinshen',
        name: '心神症状',
        Icon: Heart,
        color: 'from-slate-600 to-slate-800',
        lightColor: 'bg-slate-100 text-slate-700',
        symptoms: ['心悸', '心烦', '烦躁', '精神萎靡', '抑郁', '少气懒言']
    },
    {
        id: 'xiaohua',
        name: '消化系统',
        Icon: UtensilsCrossed,
        color: 'from-slate-600 to-slate-800',
        lightColor: 'bg-slate-100 text-slate-700',
        symptoms: ['食欲不振', '腹胀', '腹痛', '腹泻', '便秘', '恶心', '呕吐']
    },
    {
        id: 'huxi',
        name: '呼吸系统',
        Icon: Wind,
        color: 'from-slate-600 to-slate-800',
        lightColor: 'bg-slate-100 text-slate-700',
        symptoms: ['咳嗽', '咳痰', '气短', '气喘', '胸闷', '咽痛']
    },
    {
        id: 'jingu',
        name: '筋骨关节',
        Icon: Bone,
        color: 'from-slate-600 to-slate-800',
        lightColor: 'bg-slate-100 text-slate-700',
        symptoms: ['四肢乏力', '腰膝酸软', '肢体麻木', '关节疼痛', '腰痛']
    },
    {
        id: 'qita',
        name: '其他症状',
        Icon: FileText,
        color: 'from-slate-600 to-slate-800',
        lightColor: 'bg-slate-100 text-slate-700',
        symptoms: ['口干', '口苦', '月经不调', '痛经', '面色萎黄', '潮热', '尿频']
    }
];

/**
 * @param {Array} selectedSymptoms - 当前已选择的症状数组
 * @param {Function} onSymptomsChange - 当症状选择发生变化时的回调函数
 */
const SymptomSelector = ({ selectedSymptoms, onSymptomsChange }) => {
    // 状态管理
    const [activeCategory, setActiveCategory] = useState(null); // 当前选中的分类详情（null表示展示全部分类）
    const [searchQuery, setSearchQuery] = useState('');          // 搜索框的输入文字

    /**
     * 切换症状的选择状态
     * 如果已选则移除，如果未选则添加
     */
    const toggleSymptom = (symptom) => {
        if (selectedSymptoms.includes(symptom)) {
            onSymptomsChange(selectedSymptoms.filter(s => s !== symptom));
        } else {
            onSymptomsChange([...selectedSymptoms, symptom]);
        }
    };

    /**
     * 清空所有选中的症状
     */
    const clearAll = () => {
        onSymptomsChange([]);
    };

    /**
     * 计算并缓存搜索结果
     * 使用 useMemo 提高性能，只有当 searchQuery 变化时才重新计算
     */
    const searchResults = useMemo(() => {
        if (!searchQuery) return null;
        const results = [];
        symptomCategories.forEach(cat => {
            cat.symptoms.forEach(s => {
                if (s.includes(searchQuery)) {
                    results.push({ name: s, category: cat.name, Icon: cat.Icon });
                }
            });
        });
        return results;
    }, [searchQuery]);

    return (
        <div className="space-y-4">
            {/* 1. 已选症状展示区域：以标签形式展示用户勾选的症状，支持快捷移除 */}
            {selectedSymptoms.length > 0 && (
                <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-base font-bold text-primary">
                            已选 {selectedSymptoms.length} 个症状
                        </span>
                        <button
                            type="button"
                            onClick={clearAll}
                            className="text-sm text-gray-400 hover:text-red-500 flex items-center gap-1"
                        >
                            <Trash2 size={14} />
                            清空
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {selectedSymptoms.map(symptom => (
                            <motion.span
                                layout
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                key={symptom}
                                className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-primary/30 text-primary text-sm font-medium rounded-lg shadow-sm"
                            >
                                {symptom}
                                <button
                                    type="button"
                                    onClick={() => toggleSymptom(symptom)}
                                    className="hover:bg-primary/10 rounded-full p-1 transition-colors"
                                >
                                    <X size={14} />
                                </button>
                            </motion.span>
                        ))}
                    </div>
                </div>
            )}

            {/* 2. 搜索框：提供对所有分类下的症状进行全局搜索的能力 */}
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    placeholder="搜索症状..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 text-lg bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                />
            </div>

            {/* 3. 搜索结果展示：仅在用户输入搜索词时显示 */}
            {searchQuery && searchResults && (
                <div className="space-y-2">
                    <div className="text-sm text-gray-500 px-1">
                        找到 {searchResults.length} 个症状
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {searchResults.map((result) => (
                            <button
                                key={result.name}
                                type="button"
                                onClick={() => toggleSymptom(result.name)}
                                className={`p-4 rounded-xl border-2 text-left transition-all ${selectedSymptoms.includes(result.name)
                                    ? 'border-primary bg-primary/5'
                                    : 'border-gray-200 hover:border-primary/50'
                                    }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-base font-bold">{result.name}</span>
                                    {selectedSymptoms.includes(result.name) && (
                                        <Check className="w-5 h-5 text-primary" />
                                    )}
                                </div>
                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                    <result.Icon className="w-3 h-3" />
                                    {result.category}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* 4. 分类卡片列表：当不处于搜索状态且未进入某个特定分类时显示 */}
            {!searchQuery && !activeCategory && (
                <div className="space-y-2">
                    <div className="text-base font-semibold text-gray-700 mb-3">
                        选择症状类别
                    </div>
                    <div className="space-y-3">
                        {symptomCategories.map((category) => {
                            // 计算该分类下已选中的症状数量
                            const count = category.symptoms.filter(s => selectedSymptoms.includes(s)).length;
                            const CategoryIcon = category.Icon;

                            return (
                                <button
                                    key={category.id}
                                    type="button"
                                    onClick={() => setActiveCategory(category)}
                                    className={`w-full p-5 rounded-xl border-2 text-left transition-all group hover:shadow-md ${count > 0 ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/50'
                                        }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            {/* 分类图标容器 */}
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${category.lightColor}`}>
                                                <CategoryIcon className="w-6 h-6" />
                                            </div>
                                            {/* 分类文字信息 */}
                                            <div>
                                                <div className="text-lg font-bold text-gray-800">{category.name}</div>
                                                <div className="text-sm text-gray-500">
                                                    {category.symptoms.length} 个症状
                                                    {count > 0 && (
                                                        <span className="ml-2 text-primary font-medium">
                                                            已选 {count} 个
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-6 h-6 text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 5. 分类详情页：展示特定分类下的所有症状大按钮 */}
            <AnimatePresence>
                {!searchQuery && activeCategory && (
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-4"
                    >
                        {/* 返回按钮 */}
                        <button
                            type="button"
                            onClick={() => setActiveCategory(null)}
                            className="flex items-center gap-2 text-base text-primary font-medium hover:underline"
                        >
                            <ChevronLeft className="w-5 h-5" />
                            返回全部类别
                        </button>

                        {/* 分类具体介绍标题卡片 */}
                        <div className={`p-5 rounded-xl bg-gradient-to-r ${activeCategory.color} text-white`}>
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center">
                                    <activeCategory.Icon className="w-7 h-7" />
                                </div>
                                <div>
                                    <div className="text-xl font-bold">{activeCategory.name}</div>
                                    <div className="text-sm opacity-80">点击选择您的症状</div>
                                </div>
                            </div>
                        </div>

                        {/* 症状网格：展示可选的症状项 */}
                        <div className="grid grid-cols-2 gap-3">
                            {activeCategory.symptoms.map((symptom) => {
                                const isSelected = selectedSymptoms.includes(symptom);
                                return (
                                    <button
                                        key={symptom}
                                        type="button"
                                        onClick={() => toggleSymptom(symptom)}
                                        className={`p-4 rounded-xl border-2 transition-all min-h-[70px] ${isSelected
                                            ? 'border-primary bg-primary text-white shadow-lg'
                                            : 'border-gray-200 bg-white hover:border-primary/50 hover:shadow-md'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className={`text-lg font-bold ${isSelected ? 'text-white' : 'text-gray-800'}`}>
                                                {symptom}
                                            </span>
                                            {isSelected && <Check className="w-6 h-6" />}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* 底部确认操作 */}
                        <button
                            type="button"
                            onClick={() => setActiveCategory(null)}
                            className="w-full py-4 bg-gray-100 text-gray-600 rounded-xl font-medium text-lg hover:bg-gray-200 transition-colors"
                        >
                            完成选择，返回
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SymptomSelector;
