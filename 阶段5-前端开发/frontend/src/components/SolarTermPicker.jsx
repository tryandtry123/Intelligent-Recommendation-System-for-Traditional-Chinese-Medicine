import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * 24节气静态数据
 * 每个对象包含：
 * - name: 节气名称
 * - date: 节气大约发生的日期（月-日）
 * - emoji: 对应的表情符号
 * - season: 所属季节（用于色彩渲染和分类）
 */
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

/**
 * 季节颜色配置对象
 * 根据 season 字段动态应用 Tailwind CSS 类名
 * bg: 渐变背景颜色
 * border: 边框颜色
 * text: 文本高亮颜色
 */
const seasonColors = {
    spring: { bg: "from-pink-500/20 to-green-500/20", border: "border-pink-300/50", text: "text-pink-200" },
    summer: { bg: "from-yellow-500/20 to-orange-500/20", border: "border-yellow-300/50", text: "text-yellow-200" },
    autumn: { bg: "from-orange-500/20 to-amber-500/20", border: "border-orange-300/50", text: "text-orange-200" },
    winter: { bg: "from-blue-500/20 to-cyan-500/20", border: "border-blue-300/50", text: "text-blue-200" },
};

/**
 * SolarTermPicker - 节气选择器弹窗组件
 * 
 * @param {boolean} isOpen - 弹窗是否开启
 * @param {function} onClose - 关闭弹窗的回调函数
 * @param {string} currentTerm - 当前选中的节气名称
 * @param {function} onSelectTerm - 选择节气时的回调函数
 */
const SolarTermPicker = ({ isOpen, onClose, currentTerm, onSelectTerm }) => {
    // 选中的季节过滤状态
    const [selectedSeason, setSelectedSeason] = useState('all');

    // 季节过滤选项配置
    const seasons = [
        { key: 'all', name: '全部', emoji: '🌐' },
        { key: 'spring', name: '春', emoji: '🌸' },
        { key: 'summer', name: '夏', emoji: '☀️' },
        { key: 'autumn', name: '秋', emoji: '🍂' },
        { key: 'winter', name: '冬', emoji: '❄️' },
    ];

    // 根据选中的季节过滤节气列表
    const filteredTerms = selectedSeason === 'all'
        ? solarTermsData
        : solarTermsData.filter(t => t.season === selectedSeason);

    /**
     * 处理节气选择
     * @param {object} term - 被选中的节气数据对象
     */
    const handleSelectTerm = (term) => {
        onSelectTerm(term);
        onClose(); // 选择后自动关闭弹窗
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    onClick={onClose} // 点击背景处关闭弹窗
                >
                    {/* 半透明背景蒙层 */}
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

                    {/* 弹窗主体 */}
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="relative w-full max-w-2xl bg-gradient-to-br from-gray-900/95 to-gray-800/95 rounded-3xl p-6 border border-white/20 shadow-2xl"
                        onClick={e => e.stopPropagation()} // 阻止点击弹窗内容冒泡导致关闭
                    >
                        {/* 头部区域：标题与关闭按钮 */}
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

                        {/* 季节过滤器：Tabs按钮 */}
                        <div className="flex gap-2 mb-6 flex-wrap">
                            {seasons.map(season => (
                                <button
                                    key={season.key}
                                    onClick={() => setSelectedSeason(season.key)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${selectedSeason === season.key
                                            ? 'bg-white/20 text-white border border-white/40' // 选中样式
                                            : 'bg-white/5 text-white/60 border border-white/10 hover:bg-white/10' // 未选中样式
                                        }`}
                                >
                                    {season.emoji} {season.name}
                                </button>
                            ))}
                        </div>

                        {/* 节气网格列表 */}
                        <div className="grid grid-cols-4 md:grid-cols-6 gap-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                            {filteredTerms.map((term, index) => {
                                const colors = seasonColors[term.season];
                                const isCurrentTerm = term.name === currentTerm;

                                return (
                                    <motion.button
                                        key={term.name}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.02 }} // 交错动画效果
                                        onClick={() => handleSelectTerm(term)}
                                        className={`relative p-3 rounded-xl transition-all group ${isCurrentTerm
                                                ? `bg-gradient-to-br ${colors.bg} ${colors.border} border-2` // 当前选中项的高亮样式
                                                : 'bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/30'
                                            }`}
                                    >
                                        <div className="text-2xl mb-1">{term.emoji}</div>
                                        <div className={`text-sm font-medium ${isCurrentTerm ? colors.text : 'text-white/90'}`}>
                                            {term.name}
                                        </div>
                                        <div className="text-xs text-white/40 mt-0.5">{term.date}</div>

                                        {/* 选中标识小圆点 */}
                                        {isCurrentTerm && (
                                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900" />
                                        )}
                                    </motion.button>
                                );
                            })}
                        </div>

                        {/* 底部重置按钮：根据今天日期恢复节气 */}
                        <div className="mt-6 flex justify-center">
                            <button
                                onClick={() => {
                                    onSelectTerm(null); // 传 null 通知父组件重置回今日节气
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
