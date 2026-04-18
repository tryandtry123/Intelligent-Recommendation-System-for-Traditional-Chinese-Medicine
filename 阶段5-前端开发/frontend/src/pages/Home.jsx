/**
 * Home - 首页（落地页）
 *
 * 功能说明：
 * - 作为网站主落地页，展示品牌形象、核心功能入口和统计数据
 * - Hero 区域：展示系统名称"岐黄薪火 · 智慧传承"、副标题、双 CTA 按钮
 * - 节气卡片：右上角悬浮显示当前节气名称、养生建议、推荐食物，点击可切换预览其他节气
 * - 实时时钟：节气卡片内嵌实时更新的数字时钟
 * - 节气动画背景：根据当前节气（displayTerm.name）渲染对应季节粒子动画
 * - 快速入口区：三个渐变色卡片链接至本草百科、方剂大全、体质辨识
 * - 功能特点区：展示智能辨证、知识图谱、科学准确三大卖点
 * - 底部 CTA 区：引导用户开始体质辨识
 *
 * 数据流：
 * 1. 组件挂载时：调用 /seasonal/current 获取今日节气数据 + 启动每秒时钟更新
 * 2. 用户点击节气名称 → 打开 SolarTermPicker 弹窗选择其他节气
 * 3. 选择节气后 → handleSelectTerm 构建预览对象 → 显示预览节气（previewTerm 非 null）
 * 4. 点击"恢复今日节气" → setPreviewTerm(null) → 恢复显示实际节气
 *
 * 依赖：
 * - SeasonalAnimation: 季节粒子动画组件，接收 solarTermName 和 particleCount
 * - SolarTermPicker: 24 节气选择器弹窗组件
 * - framer-motion: 用于 Hero 内容淡入动画和各卡片入场动画
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Activity, Database, ShieldCheck, BookOpen, Leaf, Heart, Sparkles, Calendar, Clock, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import SeasonalAnimation from '../components/SeasonalAnimation';
import SolarTermPicker, { solarTermsData } from '../components/SolarTermPicker';

/**
 * 首页组件
 *
 * 状态说明：
 * - seasonalData: 从后端 API 获取的当前节气原始数据
 * - currentTime: 实时更新的 Date 对象（每秒刷新），用于节气卡片内嵌时钟
 * - isPickerOpen: 节气选择弹窗的展开状态
 * - previewTerm: 预览模式下的节气对象，为 null 时显示实际节气数据
 *
 * 派生状态：
 * - displayTerm: previewTerm 非 null 时显示预览节气，否则显示 seasonalData
 * - isPreviewMode: previewTerm !== null，表示当前为节气预览模式
 */
const Home = () => {
    /** 功能特点区配置：图标 + 标题 + 描述 */
    const features = [
        {
            icon: <Activity className="w-8 h-8 text-primary" />,
            title: '智能辨证',
            desc: '基于TransE知识图谱算法，精准分析体质'
        },
        {
            icon: <Database className="w-8 h-8 text-primary" />,
            title: '知识图谱',
            desc: '整合海量中医数据，挖掘深层关联'
        },
        {
            icon: <ShieldCheck className="w-8 h-8 text-primary" />,
            title: '科学准确',
            desc: '遵循中医理论，结合现代AI技术'
        }
    ];

    /** 快速入口区配置：名称 + 描述 + 路径 + emoji + 渐变色 */
    const quickEntries = [
        {
            name: '本草百科',
            desc: '浏览2000+中草药信息',
            path: '/herbs',
            icon: '🌿',
            color: 'from-green-400 to-emerald-500'
        },
        {
            name: '方剂大全',
            desc: '查询经典方剂配伍',
            path: '/prescriptions',
            icon: '📋',
            color: 'from-blue-400 to-cyan-500'
        },
        {
            name: '体质辨识',
            desc: '开始AI智能体质分析',
            path: '/recommend',
            icon: '🔬',
            color: 'from-purple-400 to-pink-500'
        },
    ];

    const [seasonalData, setSeasonalData] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const [previewTerm, setPreviewTerm] = useState(null);

    /** 当前显示的节气：预览模式优先，否则使用后端返回的实际节气 */
    const displayTerm = previewTerm || seasonalData?.solarTerm;
    /** 是否处于预览模式 */
    const isPreviewMode = previewTerm !== null;

    /**
     * 处理节气选择
     *
     * @param {Object|null} term - 选中的节气对象，null 表示恢复今日节气
     *
     * 逻辑：
     * - null：清空预览状态，恢复显示今日实际节气
     * - 有值：构建兼容 API 格式的预览对象，包含 name、advice、foods 三个字段
     */
    const handleSelectTerm = (term) => {
        if (term === null) {
            setPreviewTerm(null);
        } else {
            setPreviewTerm({
                name: term.name,
                advice: getTermAdvice(term.name),
                foods: getTermFoods(term.name),
            });
        }
    };

    /**
     * 根据节气名称获取养生建议
     *
     * 背景：后端 /seasonal/current 接口只返回节气名，养生建议由前端本地化提供
     * 覆盖全部 24 节气，每个节气一条通俗易懂的养生指导
     *
     * @param {string} termName - 节气名称
     * @returns {string} 养生建议文案
     */
    const getTermAdvice = (termName) => {
        const adviceMap = {
            '小寒': '小寒时节，进入三九天，要注意防寒保暖。饮食宜温热。',
            '大寒': '大寒是一年中最冷时期，养生重在温补。宜早睡晚起。',
            '立春': '立春时节，阳气生发，宜舒展筋骨，多去户外散步。',
            '雨水': '雨水节气，湿气渐重，要注意健脾利湿。避免过早减少衣物。',
            '惊蛰': '惊蛰时节，万物复苏，肝气正旺，宜顺肝之性。',
            '春分': '春分平分昼夜，养生要在平字上下功夫，保持寒热均衡。',
            '清明': '清明时节，肝气最旺，要注意降压，舒缓情绪。',
            '谷雨': '谷雨是春季最后一个节气，湿气增加，要注意祛湿健脾。',
            '立夏': '立夏标志着夏季开始，养生重在养心。宜晚睡早起。',
            '小满': '小满时节，农作物颗粒饱满，养生宜清热利湿。',
            '芒种': '芒种时节，饮食宜清淡，多吃瓜果蔬菜，注意防暑。',
            '夏至': '夏至日长之至，养生注意防暑热，多吃苦瓜、西瓜等。',
            '小暑': '小暑天气炎热，要注意防暑降温，饮食清淡。',
            '大暑': '大暑是一年中最热时期，养生重在清热解暑。',
            '立秋': '立秋标志秋季开始，养生重在润肺。早卧早起。',
            '处暑': '处暑暑气渐消，养生宜润燥养阴，多食酸味。',
            '白露': '白露秋意渐浓，要预防秋燥，注意添加衣物。',
            '秋分': '秋分昼夜平分，养生重在阴阳平衡，防止凉燥。',
            '寒露': '寒露气温下降，养生重在保暖，预防感冒。',
            '霜降': '霜降是秋季最后一个节气，养生重在补肺养胃。',
            '立冬': '立冬标志冬季开始，养生重在养肾藏精。',
            '小雪': '小雪时节，天气寒冷，养生宜温补肾阳。',
            '大雪': '大雪时节，万物潜藏，养生重在闭藏。',
            '冬至': '冬至一阳生，是进补的最佳时机。宜温补阳气。',
        };
        return adviceMap[termName] || '顺应天时，调养身心。';
    };

    /**
     * 根据节气名称获取推荐食物列表
     *
     * @param {string} termName - 节气名称
     * @returns {string[]} 3 个推荐食物的数组
     */
    const getTermFoods = (termName) => {
        const foodsMap = {
            '小寒': ['腊八粥', '糯米饭', '板栗'],
            '大寒': ['羊肉', '萝卜', '姜茶'],
            '立春': ['韭菜', '香菜', '萝卜'],
            '雨水': ['山药', '薏米', '红枣'],
            '惊蛰': ['梨', '菠菜', '芹菜'],
            '春分': ['香椿', '豆芽', '蜂蜜'],
            '清明': ['荠菜', '螺蛳', '菊花茶'],
            '谷雨': ['香椿', '菠萝', '赤小豆'],
            '立夏': ['苦瓜', '草莓', '绿豆'],
            '小满': ['冬瓜', '黄瓜', '苦菜'],
            '芒种': ['西瓜', '杨梅', '酸梅汤'],
            '夏至': ['绿豆汤', '西瓜', '荷叶茶'],
            '小暑': ['藕', '绿豆', '冬瓜'],
            '大暑': ['西瓜', '绿豆', '苦瓜'],
            '立秋': ['莲子', '百合', '银耳'],
            '处暑': ['银耳', '百合', '雪梨'],
            '白露': ['山药', '白萝卜', '梨'],
            '秋分': ['芝麻', '核桃', '蜂蜜'],
            '寒露': ['芝麻', '糯米', '粳米'],
            '霜降': ['柿子', '栗子', '鸭肉'],
            '立冬': ['羊肉', '牛肉', '核桃'],
            '小雪': ['黑芝麻', '黑豆', '羊肉'],
            '大雪': ['羊肉', '萝卜', '山药'],
            '冬至': ['饺子', '羊肉', '枸杞'],
        };
        return foodsMap[termName] || ['时令蔬菜', '新鲜水果', '温热食物'];
    };

    /**
     * 副作用：获取节气数据 + 启动时钟定时器
     *
     * 定时器：每秒更新 currentTime（驱动节气卡片内嵌时钟）
     * 清理函数：组件卸载时清除定时器防止内存泄漏
     */
    useEffect(() => {
        const fetchSeasonalData = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL}/seasonal/current`);
                if (response.ok) {
                    const data = await response.json();
                    setSeasonalData(data);
                }
            } catch (err) {
                console.error('Error fetching seasonal data:', err);
            }
        };
        fetchSeasonalData();

        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="space-y-0">
            {/* ================================================
             * Hero 区域：品牌展示 + 节气卡片 + CTA
             * ================================================ */}
            <section className="hero-section relative">
                <div className="hero-bg"></div>
                <div className="hero-overlay"></div>

                {/* 节气粒子动画背景：displayTerm.name 变化时重新渲染 */}
                {displayTerm && (
                    <div className="absolute inset-0 z-0" key={`animation-${displayTerm.name}`}>
                        <SeasonalAnimation solarTermName={displayTerm.name} particleCount={25} />
                    </div>
                )}

                <div className="hero-content container relative z-10">
                    {/* 节气选择弹窗 */}
                    <SolarTermPicker
                        isOpen={isPickerOpen}
                        onClose={() => setIsPickerOpen(false)}
                        currentTerm={displayTerm?.name}
                        onSelectTerm={handleSelectTerm}
                    />

                    {/* ========================================
                     * 右上角节气信息卡片（桌面端 absolute 定位）
                     * ======================================== */}
                    {displayTerm && (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.3 }}
                            className="w-full md:absolute md:top-6 md:right-6 md:w-72 mb-4 md:mb-0 px-4 md:px-0"
                            style={{ maxWidth: '100%' }}
                        >
                            <div className="glass-card-float p-4 rounded-2xl border border-white/30 mx-auto md:mx-0" style={{ maxWidth: '320px' }}>
                                {/* 预览模式标签：仅预览时显示 */}
                                {isPreviewMode && (
                                    <div className="mb-2 px-2 py-1 bg-amber-500/30 rounded-lg text-center">
                                        <span className="text-xs text-amber-200 font-medium">🔍 预览模式</span>
                                    </div>
                                )}

                                {/* 实时时钟区 */}
                                <div className="mb-2 pb-2 border-b border-white/15">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Clock className="w-4 h-4 text-white/60" />
                                        <div className="text-xl font-bold text-white font-mono">
                                            {currentTime.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </div>
                                    </div>
                                    {/* 日期 + 星期 */}
                                    <div className="text-xs text-white/70 pl-6">
                                        {currentTime.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })} {['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][currentTime.getDay()]}
                                    </div>
                                </div>

                                {/* 节气名称（可点击打开选择器） */}
                                <button
                                    onClick={() => setIsPickerOpen(true)}
                                    className="w-full flex items-center gap-2 mb-2 p-2 -mx-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer group"
                                >
                                    <Calendar className="w-4 h-4 text-white/70" />
                                    <div className="text-xs text-white/50">{isPreviewMode ? '预览节气' : '今日节气'}</div>
                                    <div className="text-xl font-bold text-white">{displayTerm.name}</div>
                                    <ChevronDown className="w-4 h-4 text-white/50 ml-auto group-hover:text-white/80 transition-colors" />
                                </button>

                                {/* 养生建议 */}
                                <div className="mb-2 p-2 bg-white/10 rounded-lg">
                                    <p className="text-xs text-white/90 leading-relaxed">{displayTerm.advice}</p>
                                </div>

                                {/* 推荐食物标签（最多显示 3 个） */}
                                <div className="flex flex-wrap gap-1">
                                    {displayTerm.foods.slice(0, 3).map((food, index) => (
                                        <span key={index} className="px-2 py-0.5 bg-white/15 text-white/90 rounded text-xs">
                                            {food}
                                        </span>
                                    ))}
                                </div>

                                {/* 预览模式下显示"恢复今日节气"按钮 */}
                                {isPreviewMode && (
                                    <button
                                        onClick={() => setPreviewTerm(null)}
                                        className="w-full mt-3 py-1.5 bg-green-500/30 hover:bg-green-500/50 rounded-lg text-xs text-green-200 font-medium transition-colors"
                                    >
                                        🔄 恢复今日节气
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* ========================================
                     * 中央主内容区：品牌标题 + 副标题 + 双 CTA
                     * ======================================== */}
                    <div className="flex items-center justify-center min-h-[60vh] md:min-h-[75vh]">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8 }}
                            className="text-center max-w-4xl px-4"
                        >
                            {/* 副标签 */}
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 backdrop-blur-sm rounded-full mb-6">
                                <Sparkles className="w-4 h-4 text-white" />
                                <span className="text-sm font-medium text-white">AI 驱动的中医健康顾问</span>
                            </div>

                            {/* 品牌主标题：渐变色 text + 换行 */}
                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 tracking-tight text-white drop-shadow-2xl">
                                岐黄薪火
                                <br />
                                <span className="bg-gradient-to-r from-green-300 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
                                    智慧传承
                                </span>
                            </h1>

                            {/* 副标题 */}
                            <p className="text-lg sm:text-xl md:text-2xl text-white/90 leading-relaxed mb-10 drop-shadow-lg max-w-2xl mx-auto">
                                融合传统中医智慧与现代人工智能
                                <br />
                                为您提供个性化的健康调理方案
                            </p>

                            {/* 双 CTA 按钮组 */}
                            <div className="flex flex-col sm:flex-row justify-center gap-4">
                                <Link
                                    to="/recommend"
                                    className="btn btn-primary text-lg sm:text-xl px-8 sm:px-10 py-4 sm:py-5 shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all min-h-[56px]"
                                >
                                    开始体质辨识
                                    <ArrowRight className="ml-2 w-5 h-5 sm:w-6 sm:h-6" />
                                </Link>
                                <Link
                                    to="/herbs"
                                    className="btn-glass-custom text-lg px-10 py-4"
                                >
                                    浏览本草百科
                                </Link>
                            </div>
                        </motion.div>
                    </div>
                </div>

                {/* 内联样式：毛玻璃卡片 + 玻璃按钮样式 */}
                <style jsx>{`
                    .glass-card-float {
                        background: linear-gradient(135deg,
                            rgba(255, 255, 255, 0.25) 0%,
                            rgba(255, 255, 255, 0.15) 100%);
                        backdrop-filter: blur(25px) saturate(180%);
                        box-shadow:
                            0 8px 32px rgba(0, 0, 0, 0.3),
                            inset 0 1px 0 rgba(255, 255, 255, 0.5);
                    }

                    .btn-glass-custom {
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        padding: 1rem 2.5rem;
                        border-radius: 0.5rem;
                        font-weight: 600;
                        transition: all 0.3s ease;
                        background: rgba(255, 255, 255, 0.2);
                        backdrop-filter: blur(10px);
                        color: white;
                        border: 2px solid rgba(255, 255, 255, 0.5);
                    }

                    .btn-glass-custom:hover {
                        background: rgba(255, 255, 255, 0.3);
                        transform: scale(1.05);
                        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.2);
                    }
                `}</style>
            </section>

            {/* ================================================
             * 统计数据条：四个核心数据指标
             * ================================================ */}
            <section className="stats-bar">
                <div className="container">
                    <div className="stats-grid">
                        {[
                            { value: '2000+', label: '本草药材' },
                            { value: '500+', label: '经典方剂' },
                            { value: '98%', label: '准确率' },
                            { value: '24/7', label: '在线服务' },
                        ].map((stat, i) => (
                            <div key={i} className="stat-item">
                                <div className="stat-value">{stat.value}</div>
                                <div className="stat-label">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ================================================
             * 快速入口区：三列渐变色卡片
             * ================================================ */}
            <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2>快速入口</h2>
                        <p>选择你感兴趣的功能，开启中医养生之旅</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {quickEntries.map((entry, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                                <Link
                                    to={entry.path}
                                    className={`quick-entry-card bg-gradient-to-br ${entry.color} min-h-[200px]`}
                                >
                                    <div className="text-5xl sm:text-6xl mb-4">{entry.icon}</div>
                                    <h3 className="text-2xl sm:text-3xl font-bold text-white mb-2">{entry.name}</h3>
                                    <p className="text-white/90 text-base sm:text-lg">{entry.desc}</p>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ================================================
             * 功能特点区：三大卖点
             * ================================================ */}
            <section className="py-20">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2>为什么选择我们</h2>
                        <p>传统智慧与现代科技的完美融合</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {features.map((feature, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                className="feature-card group"
                            >
                                <div className="feature-icon">{feature.icon}</div>
                                <h3 className="text-xl font-bold mb-3 text-gray-800">{feature.title}</h3>
                                <p className="text-gray-600">{feature.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ================================================
             * CTA 区域：引导开始体质辨识
             * ================================================ */}
            <section className="py-20 bg-gradient-to-r from-primary to-secondary text-white">
                <div className="container text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                    >
                        <h2 className="text-4xl font-bold mb-6">准备好开始你的中医养生之旅了吗？</h2>
                        <p className="text-xl mb-8 opacity-90">立即体验AI驱动的智能辨证系统</p>
                        <Link
                            to="/recommend"
                            className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-full text-lg font-semibold hover:bg-gray-100 transition-colors shadow-xl"
                        >
                            开始体质辨识
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                    </motion.div>
                </div>
            </section>
        </div>
    );
};

export default Home;
