import React, { useState, useMemo } from 'react';
import {
    X, Check, Search, Trash2, Thermometer, Brain, Heart,
    UtensilsCrossed, Wind, Bone, FileText, Flame
} from 'lucide-react';
import { motion } from 'framer-motion';

const symptomCategories = [
    {
        id: 'hot',
        name: '最常见症状',
        Icon: Flame,
        symptoms: ['乏力', '失眠', '口干', '畏寒', '腹胀', '头痛', '心悸', '腰膝酸软', '盗汗', '食欲不振']
    },
    {
        id: 'quanshen',
        name: '全身精力',
        Icon: Thermometer,
        symptoms: ['发热', '恶寒', '畏寒', '乏力', '疲劳', '消瘦', '自汗', '盗汗']
    },
    {
        id: 'toumian',
        name: '头面睡眠',
        Icon: Brain,
        symptoms: ['头痛', '头晕', '眩晕', '耳鸣', '失眠', '多梦', '健忘']
    },
    {
        id: 'xinshen',
        name: '情绪心神',
        Icon: Heart,
        symptoms: ['心悸', '心烦', '烦躁', '精神萎靡', '抑郁', '少气懒言']
    },
    {
        id: 'xiaohua',
        name: '脾胃消化',
        Icon: UtensilsCrossed,
        symptoms: ['食欲不振', '腹胀', '腹痛', '腹泻', '便秘', '恶心', '呕吐']
    },
    {
        id: 'huxi',
        name: '肺卫咽喉',
        Icon: Wind,
        symptoms: ['咳嗽', '咳痰', '气短', '气喘', '胸闷', '咽痛']
    },
    {
        id: 'jingu',
        name: '筋骨腰膝',
        Icon: Bone,
        symptoms: ['四肢乏力', '腰膝酸软', '肢体麻木', '关节疼痛', '腰痛']
    },
    {
        id: 'qita',
        name: '经血津液',
        Icon: FileText,
        symptoms: ['口干', '口苦', '月经不调', '痛经', '面色萎黄', '潮热', '尿频']
    }
];

/**
 * SymptomSelector - 简洁单页聚焦式症状选择器
 *
 * 优化点：
 * - 每次仅渲染当前分类（默认“最常见症状”）的 8–10 个大号清晰症状按钮，消除多框嵌套与视觉过载
 * - 搜索时直接平铺显示匹配项，所见即所得
 */
const SymptomSelector = ({ selectedSymptoms = [], onSymptomsChange }) => {
    const [activeCategoryId, setActiveCategoryId] = useState('hot');
    const [searchQuery, setSearchQuery] = useState('');

    const toggleSymptom = (symptom) => {
        if (selectedSymptoms.includes(symptom)) {
            onSymptomsChange(selectedSymptoms.filter((s) => s !== symptom));
        } else {
            onSymptomsChange([...selectedSymptoms, symptom]);
        }
    };

    const currentCategory = useMemo(
        () => symptomCategories.find((c) => c.id === activeCategoryId) || symptomCategories[0],
        [activeCategoryId]
    );

    const visibleSymptoms = useMemo(() => {
        const q = searchQuery.trim();
        if (!q) return currentCategory.symptoms;
        const matched = new Set();
        symptomCategories.slice(1).forEach((cat) => {
            cat.symptoms.forEach((s) => {
                if (s.includes(q)) matched.add(s);
            });
        });
        return Array.from(matched);
    }, [searchQuery, currentCategory]);

    return (
        <div className="space-y-4">
            {/* 搜索框 */}
            <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A655D]" />
                <input
                    type="text"
                    placeholder="快速搜索症状，如：失眠、口干、胃痛..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-9 py-3 text-sm bg-white border border-[#234F2D]/18 rounded-xl focus:ring-2 focus:ring-[#234F2D]/20 focus:border-[#234F2D] outline-none transition"
                />
                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* 分类单选标签条 */}
            {!searchQuery && (
                <div className="flex flex-wrap gap-1.5">
                    {symptomCategories.map((cat) => {
                        const count = cat.symptoms.filter((s) => selectedSymptoms.includes(s)).length;
                        const active = activeCategoryId === cat.id;
                        return (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => setActiveCategoryId(cat.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition ${
                                    active
                                        ? 'bg-[#234F2D] text-white border-[#234F2D] shadow-sm'
                                        : 'bg-[#FAF7F0] text-[#5A655D] border-[#234F2D]/12 hover:border-[#234F2D]/35 hover:text-[#234F2D]'
                                }`}
                            >
                                <span>{cat.name}</span>
                                {count > 0 && (
                                    <span className={`px-1.5 py-0 rounded-full text-[10px] ${
                                        active ? 'bg-[#E6C79C] text-[#17351D]' : 'bg-[#234F2D]/15 text-[#234F2D]'
                                    }`}>
                                        {count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* 症状大按钮网格（同屏最多 8-10 个，留白充裕、清晰好点） */}
            {visibleSymptoms.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#5A655D] bg-[#FAF7F0] rounded-2xl border border-dashed border-[#234F2D]/20">
                    未找到“{searchQuery}”，可切换上方「手写症状」直接输入描述
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {visibleSymptoms.map((symptom) => {
                        const isSelected = selectedSymptoms.includes(symptom);
                        return (
                            <button
                                key={symptom}
                                type="button"
                                onClick={() => toggleSymptom(symptom)}
                                className={`px-3.5 py-3 rounded-xl text-sm font-bold border flex items-center justify-between gap-1.5 transition ${
                                    isSelected
                                        ? 'bg-[#234F2D] text-white border-[#234F2D] shadow-md'
                                        : 'bg-white text-[#1B241E] border-[#234F2D]/15 hover:border-[#234F2D]/45 hover:bg-[#FAF7F0]'
                                }`}
                            >
                                <span className="truncate">{symptom}</span>
                                {isSelected && <Check className="w-4 h-4 text-[#E6C79C] flex-shrink-0" />}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* 已选症状汇总条 */}
            {selectedSymptoms.length > 0 && (
                <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-[#9B6C33] mr-1">已选：</span>
                        {selectedSymptoms.map((s) => (
                            <motion.button
                                key={s}
                                layout
                                type="button"
                                onClick={() => toggleSymptom(s)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-semibold hover:bg-rose-50 hover:text-rose-700 transition"
                            >
                                <span>{s}</span>
                                <X className="w-3 h-3" />
                            </motion.button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => onSymptomsChange([])}
                        className="text-xs text-[#5A655D] hover:text-rose-600 flex items-center gap-1"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                        清空
                    </button>
                </div>
            )}
        </div>
    );
};

export default SymptomSelector;
