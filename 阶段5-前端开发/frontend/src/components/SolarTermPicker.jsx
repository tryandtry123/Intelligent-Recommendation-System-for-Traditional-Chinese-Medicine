import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

// 24节气数据（包含日期用于前端计算）
const solarTermsData = [
    { name: "小寒", date: "01-06", emoji: "❄️", season: "winter" },
    { name: "大寒", date: "01-20", emoji: "🌨️", season: "winter" },
    { name: "立春", date: "02-04", emoji: "🌸", season: "spring" },
    { name: "雨水", date: "02-19", emoji: "🌧️", season: "spring" },
    { name: "惊蛰", date: "03-06", emoji: "⚡", season: "spring" },
    { name: "春分", date: "03-21", emoji: "🌷", season: "spring" },
    { name: "清明", date: "04-05", emoji: "🌱", season: "spring" },
    { name: "谷雨", date: "04-20", emoji: "🌾", season: "spring" },
    { name: "立夏", date: "05-06", emoji: "☀️", season: "summer" },
    { name: "小满", date: "05-21", emoji: "🌻", season: "summer" },
    { name: "芒种", date: "06-06", emoji: "🌿", season: "summer" },
    { name: "夏至", date: "06-21", emoji: "🔥", season: "summer" },
    { name: "小暑", date: "07-07", emoji: "🌡️", season: "summer" },
    { name: "大暑", date: "07-23", emoji: "🏜️", season: "summer" },
    { name: "立秋", date: "08-08", emoji: "🍂", season: "autumn" },
    { name: "处暑", date: "08-23", emoji: "🌤️", season: "autumn" },
    { name: "白露", date: "09-08", emoji: "💧", season: "autumn" },
    { name: "秋分", date: "09-23", emoji: "🍁", season: "autumn" },
    { name: "寒露", date: "10-08", emoji: "🌫️", season: "autumn" },
    { name: "霜降", date: "10-24", emoji: "🥶", season: "autumn" },
    { name: "立冬", date: "11-08", emoji: "🍃", season: "winter" },
    { name: "小雪", date: "11-22", emoji: "🌨️", season: "winter" },
    { name: "大雪", date: "12-07", emoji: "❄️", season: "winter" },
    { name: "冬至", date: "12-22", emoji: "⛄", season: "winter" },
];

// 季节颜色配置
const seasonColors = {
    spring: { bg: "from-pink-500/20 to-green-500/20", border: "border-pink-300/50", text: "text-pink-200" },
    summer: { bg: "from-yellow-500/20 to-orange-500/20", border: "border-yellow-300/50", text: "text-yellow-200" },
    autumn: { bg: "from-orange-500/20 to-amber-500/20", border: "border-orange-300/50", text: "text-orange-200" },
    winter: { bg: "from-blue-500/20 to-cyan-500/20", border: "border-blue-300/50", text: "text-blue-200" },
};

/**
 * SolarTermPicker - 节气选择器组件
 * 允许用户选择不同节气来预览动画效果
 */
const SolarTermPicker = ({ isOpen, onClose, currentTerm, onSelectTerm }) => {
    const [selectedSeason, setSelectedSeason] = useState('all');

    const seasons = [
        { key: 'all', name: '全部', emoji: '🌐' },
        { key: 'spring', name: '春', emoji: '🌸' },
        { key: 'summer', name: '夏', emoji: '☀️' },
        { key: 'autumn', name: '秋', emoji: '🍂' },
        { key: 'winter', name: '冬', emoji: '❄️' },
    ];

    const filteredTerms = selectedSeason === 'all'
        ? solarTermsData
        : solarTermsData.filter(t => t.season === selectedSeason);

    const handleSelectTerm = (term) => {
        onSelectTerm(term);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    {/* Backdrop */}
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

                    {/* Modal */}
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="relative w-full max-w-2xl bg-gradient-to-br from-gray-900/95 to-gray-800/95 rounded-3xl p-6 border border-white/20 shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-white">选择节气</h2>
                                <p className="text-sm text-white/60 mt-1">点击节气预览对应的动画效果</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                            >
                                <X className="w-6 h-6 text-white/70" />
                            </button>
                        </div>

                        {/* Season Filter */}
                        <div className="flex gap-2 mb-6 flex-wrap">
                            {seasons.map(season => (
                                <button
                                    key={season.key}
                                    onClick={() => setSelectedSeason(season.key)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${selectedSeason === season.key
                                            ? 'bg-white/20 text-white border border-white/40'
                                            : 'bg-white/5 text-white/60 border border-white/10 hover:bg-white/10'
                                        }`}
                                >
                                    {season.emoji} {season.name}
                                </button>
                            ))}
                        </div>

                        {/* Terms Grid */}
                        <div className="grid grid-cols-4 md:grid-cols-6 gap-3 max-h-80 overflow-y-auto pr-2">
                            {filteredTerms.map((term, index) => {
                                const colors = seasonColors[term.season];
                                const isCurrentTerm = term.name === currentTerm;

                                return (
                                    <motion.button
                                        key={term.name}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.02 }}
                                        onClick={() => handleSelectTerm(term)}
                                        className={`relative p-3 rounded-xl transition-all group ${isCurrentTerm
                                                ? `bg-gradient-to-br ${colors.bg} ${colors.border} border-2`
                                                : 'bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/30'
                                            }`}
                                    >
                                        <div className="text-2xl mb-1">{term.emoji}</div>
                                        <div className={`text-sm font-medium ${isCurrentTerm ? colors.text : 'text-white/90'}`}>
                                            {term.name}
                                        </div>
                                        <div className="text-xs text-white/40 mt-0.5">{term.date}</div>

                                        {isCurrentTerm && (
                                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900" />
                                        )}
                                    </motion.button>
                                );
                            })}
                        </div>

                        {/* Reset Button */}
                        <div className="mt-6 flex justify-center">
                            <button
                                onClick={() => {
                                    onSelectTerm(null); // Reset to current date
                                    onClose();
                                }}
                                className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-full text-sm font-medium hover:shadow-lg transition-all"
                            >
                                🔄 恢复今日节气
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default SolarTermPicker;
export { solarTermsData };
