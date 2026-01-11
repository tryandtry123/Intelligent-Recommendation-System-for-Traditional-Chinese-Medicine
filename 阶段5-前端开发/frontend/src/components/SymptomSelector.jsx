import React, { useState, useMemo } from 'react';
import { X, Check, Search, ChevronRight, Trash2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// 症状分类数据
const symptomCategories = [
    {
        id: 'quanshen',
        name: '全身症状',
        icon: '🌡️',
        color: 'bg-blue-500',
        symptoms: ['发热', '恶寒', '畏寒', '乏力', '疲劳', '消瘦', '自汗', '盗汗', '畏寒肢冷']
    },
    {
        id: 'toumian',
        name: '头面部',
        icon: '😵',
        color: 'bg-purple-500',
        symptoms: ['头痛', '头晕', '眩晕', '目眩', '耳鸣', '失眠', '多梦', '健忘']
    },
    {
        id: 'xinshen',
        name: '心神症状',
        icon: '💓',
        color: 'bg-rose-500',
        symptoms: ['心悸', '心烦', '心神不安', '烦躁', '精神萎靡', '神疲', '抑郁', '少气懒言']
    },
    {
        id: 'xiaohua',
        name: '消化系统',
        icon: '🍽️',
        color: 'bg-orange-500',
        symptoms: ['食欲不振', '食少', '纳呆', '腹胀', '腹痛', '腹泻', '便溏', '便秘', '恶心', '呕吐', '嗳气', '脘腹胀满']
    },
    {
        id: 'huxi',
        name: '呼吸系统',
        icon: '🌬️',
        color: 'bg-sky-500',
        symptoms: ['咳嗽', '咳痰', '气短', '气喘', '胸闷', '咽痛', '声音嘶哑', '胸膈痞闷']
    },
    {
        id: 'jingu',
        name: '筋骨关节',
        icon: '🦴',
        color: 'bg-amber-500',
        symptoms: ['四肢乏力', '腰膝酸软', '肢体麻木', '关节疼痛', '筋骨痿软', '腰痛脚软']
    },
    {
        id: 'kouqiang',
        name: '口腔症状',
        icon: '👄',
        color: 'bg-pink-500',
        symptoms: ['口干', '口苦', '口淡无味']
    },
    {
        id: 'nvxing',
        name: '女性症状',
        icon: '👩',
        color: 'bg-fuchsia-500',
        symptoms: ['月经不调', '痛经']
    },
    {
        id: 'qita',
        name: '其他症状',
        icon: '📋',
        color: 'bg-slate-500',
        symptoms: ['面色萎黄', '气短乏力', '五心烦热', '潮热', '往来寒热', '尿频']
    }
];

const SymptomSelector = ({ selectedSymptoms, onSymptomsChange }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategoryId, setActiveCategoryId] = useState(symptomCategories[0].id);

    const toggleSymptom = (symptom) => {
        if (selectedSymptoms.includes(symptom)) {
            onSymptomsChange(selectedSymptoms.filter(s => s !== symptom));
        } else {
            onSymptomsChange([...selectedSymptoms, symptom]);
        }
    };

    const clearAll = () => {
        onSymptomsChange([]);
    };

    // 搜索过滤后的所有症状
    const searchResults = useMemo(() => {
        if (!searchQuery) return null;
        const results = [];
        symptomCategories.forEach(cat => {
            cat.symptoms.forEach(s => {
                if (s.includes(searchQuery)) {
                    results.push({ name: s, category: cat.name });
                }
            });
        });
        return results;
    }, [searchQuery]);

    const activeCategory = symptomCategories.find(c => c.id === activeCategoryId);

    return (
        <div className="flex flex-col h-[500px] bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
            {/* 顶部搜索和已选统计 */}
            <div className="p-4 border-b border-gray-50 bg-gray-50/30">
                <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="搜索症状，如：乏力、头痛..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-sm"
                    />
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">已选症状</span>
                        <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-bold rounded-full">
                            {selectedSymptoms.length}
                        </span>
                    </div>
                    {selectedSymptoms.length > 0 && (
                        <button
                            type="button"
                            onClick={clearAll}
                            className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition-colors"
                        >
                            <Trash2 size={12} />
                            清空
                        </button>
                    )}
                </div>
            </div>

            {/* 主体区域：侧边分类 + 内容网格 */}
            <div className="flex flex-1 overflow-hidden">
                {/* 侧边分类栏 */}
                <div className="w-32 bg-gray-50/50 border-r border-gray-50 overflow-y-auto py-2">
                    {symptomCategories.map((category) => {
                        const count = category.symptoms.filter(s => selectedSymptoms.includes(s)).length;
                        const isActive = activeCategoryId === category.id;

                        return (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => {
                                    setActiveCategoryId(category.id);
                                    setSearchQuery('');
                                }}
                                className={`w-full flex flex-col items-center py-4 px-2 transition-all relative ${isActive
                                        ? 'bg-white text-primary'
                                        : 'text-gray-500 hover:bg-white/50'
                                    }`}
                            >
                                <span className="text-xl mb-1">{category.icon}</span>
                                <span className={`text-[11px] font-bold ${isActive ? 'text-gray-800' : 'text-gray-500'}`}>
                                    {category.name}
                                </span>
                                {count > 0 && (
                                    <span className="absolute top-2 right-2 w-4 h-4 bg-primary text-white text-[10px] flex items-center justify-center rounded-full font-bold">
                                        {count}
                                    </span>
                                )}
                                {isActive && (
                                    <motion.div
                                        layoutId="activeCategory"
                                        className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r-full"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* 内容网格 */}
                <div className="flex-1 overflow-y-auto p-4 bg-white">
                    <AnimatePresence mode="wait">
                        {searchQuery ? (
                            <motion.div
                                key="search"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="space-y-4"
                            >
                                <div className="text-xs font-bold text-gray-400 mb-2">搜索结果 ({searchResults.length})</div>
                                <div className="grid grid-cols-2 gap-2">
                                    {searchResults.map((result) => (
                                        <SymptomTag
                                            key={result.name}
                                            name={result.name}
                                            category={result.category}
                                            isSelected={selectedSymptoms.includes(result.name)}
                                            onClick={() => toggleSymptom(result.name)}
                                        />
                                    ))}
                                </div>
                                {searchResults.length === 0 && (
                                    <div className="py-10 text-center text-gray-400">
                                        <Info className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                        <p className="text-sm">未找到相关症状</p>
                                    </div>
                                )}
                            </motion.div>
                        ) : (
                            <motion.div
                                key={activeCategoryId}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                className="space-y-4"
                            >
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="text-2xl">{activeCategory.icon}</span>
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-800">{activeCategory.name}</h3>
                                        <p className="text-[10px] text-gray-400">请选择符合您的症状</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {activeCategory.symptoms.map((symptom) => (
                                        <SymptomTag
                                            key={symptom}
                                            name={symptom}
                                            isSelected={selectedSymptoms.includes(symptom)}
                                            onClick={() => toggleSymptom(symptom)}
                                        />
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* 底部已选展示区 */}
            {selectedSymptoms.length > 0 && (
                <div className="p-3 bg-gray-50 border-t border-gray-100">
                    <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                        {selectedSymptoms.map(symptom => (
                            <motion.span
                                layout
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                key={symptom}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-primary/20 text-primary text-[10px] font-bold rounded-lg shadow-sm"
                            >
                                {symptom}
                                <button
                                    type="button"
                                    onClick={() => toggleSymptom(symptom)}
                                    className="hover:bg-primary/10 rounded-full p-0.5 transition-colors"
                                >
                                    <X size={10} />
                                </button>
                            </motion.span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// 内部组件：症状标签
const SymptomTag = ({ name, category, isSelected, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex flex-col items-start p-3 rounded-xl border-2 transition-all duration-200 text-left ${isSelected
                ? 'border-primary bg-primary/5 shadow-sm'
                : 'border-gray-50 bg-gray-50/30 hover:border-gray-200 hover:bg-white'
            }`}
    >
        <div className="flex items-center justify-between w-full mb-1">
            <span className={`text-xs font-bold ${isSelected ? 'text-primary' : 'text-gray-700'}`}>
                {name}
            </span>
            {isSelected && <Check size={12} className="text-primary" />}
        </div>
        {category && (
            <span className="text-[9px] text-gray-400 font-medium">{category}</span>
        )}
    </button>
);

export default SymptomSelector;
