/**
 * Home - 首页（落地页）
 *
 * 新中式本草雅集设计升级：
 * - 响应式双栏沉浸式 Hero（左栏典雅宋体主视觉 + 双 CTA，右栏悬浮式 24 节气时令卡），避免窄屏重叠
 * - 修复统计栏与特征卡类名映射，统一四列与三列新中式渐变卡片
 * - 修复底部深绿 CTA 标题在暗背景上的对比度问题
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight, Activity, Database, ShieldCheck,
    Sparkles, Calendar, Clock, ChevronDown, Leaf
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';
import SeasonalAnimation from '../components/SeasonalAnimation';
import SolarTermPicker from '../components/SolarTermPicker';

const Home = () => {
    const features = [
        {
            icon: <Activity className="w-8 h-8 text-[#234F2D]" />,
            title: '智能辨证',
            desc: '融合 TransE 知识图谱嵌入与中医九种体质规则，精准评估症状关联。'
        },
        {
            icon: <Database className="w-8 h-8 text-[#234F2D]" />,
            title: '典籍智库',
            desc: '系统整合海量本草性味归经、经典名方君臣佐使与二十四节气食疗数据。'
        },
        {
            icon: <ShieldCheck className="w-8 h-8 text-[#234F2D]" />,
            title: '安全闭环',
            desc: '明晰用药禁忌提示，一键承接 AI 预问诊梳理与对症医师咨询服务。'
        }
    ];

    const quickEntries = [
        {
            name: '本草百科',
            desc: '探索千余味中药性味归经与配伍宜忌',
            path: '/herbs',
            icon: '🌿',
            badge: 'Herbarium',
            color: 'from-[#1C4726] via-[#265A32] to-[#3B7648]'
        },
        {
            name: '方剂大全',
            desc: '研读经典名方与君臣佐使加减化裁',
            path: '/prescriptions',
            icon: '📜',
            badge: 'Formulas',
            color: 'from-[#7E5528] via-[#9C6C36] to-[#C49152]'
        },
        {
            name: '体质辨识',
            desc: '60 题国标测评 + AI 症状匹配推荐',
            path: '/recommend',
            icon: '☯️',
            badge: 'AI Diagnosis',
            color: 'from-[#1D4E47] via-[#28665D] to-[#3D8479]'
        },
        {
            name: '名医问诊',
            desc: 'AI 预问诊梳理主诉，直连专科医师',
            path: '/doctors',
            icon: '🩺',
            badge: 'Consultation',
            color: 'from-[#3E5232] via-[#4F6840] to-[#6B8759]'
        }
    ];

    const [seasonalData, setSeasonalData] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const [previewTerm, setPreviewTerm] = useState(null);

    const displayTerm = previewTerm || seasonalData?.solarTerm;
    const isPreviewMode = previewTerm !== null;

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

    useEffect(() => {
        const fetchSeasonalData = async () => {
            try {
                const res = await api.get('/seasonal/current');
                if (res.data) {
                    setSeasonalData(res.data);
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
            {/* Hero 区域 */}
            <section className="hero-section relative">
                <div className="hero-bg"></div>
                <div className="hero-overlay"></div>

                {displayTerm && (
                    <div className="absolute inset-0 z-0" key={`animation-${displayTerm.name}`}>
                        <SeasonalAnimation solarTermName={displayTerm.name} particleCount={24} />
                    </div>
                )}

                <div className="hero-content container relative z-10 w-full">
                    <SolarTermPicker
                        isOpen={isPickerOpen}
                        onClose={() => setIsPickerOpen(false)}
                        currentTerm={displayTerm?.name}
                        onSelectTerm={handleSelectTerm}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                        {/* 左侧品牌主视觉 */}
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.75 }}
                            className="lg:col-span-7 text-center lg:text-left"
                        >
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/12 border border-[#E6C79C]/35 backdrop-blur-md rounded-full mb-6">
                                <Sparkles className="w-4 h-4 text-[#E6C79C]" />
                                <span className="text-xs sm:text-sm font-medium text-[#FAF7F0] tracking-wider">
                                    AI 驱动的传统中医药健康顾问
                                </span>
                            </div>

                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 tracking-wide !text-white drop-shadow-2xl leading-[1.15]">
                                岐黄薪火
                                <br />
                                <span className="bg-gradient-to-r from-[#B8E1B4] via-[#E6C79C] to-[#F3D8A8] bg-clip-text text-transparent">
                                    智慧传承
                                </span>
                            </h1>

                            <p className="text-base sm:text-lg md:text-xl text-white/85 leading-relaxed mb-9 max-w-xl mx-auto lg:mx-0">
                                融汇千年本草典籍与现代知识图谱算法，为您提供九种体质辨识、经典方剂配伍、时令食疗与在线 AI 预问诊服务。
                            </p>

                            <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-4">
                                <Link
                                    to="/recommend"
                                    className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base sm:text-lg font-bold bg-gradient-to-r from-[#E6C79C] to-[#D4A373] text-[#17351D] shadow-2xl hover:shadow-[#E6C79C]/30 hover:-translate-y-0.5 transition-all min-h-[54px]"
                                >
                                    开始体质辨识
                                    <ArrowRight className="w-5 h-5" />
                                </Link>
                                <Link
                                    to="/herbs"
                                    className="btn-glass-custom text-base sm:text-lg min-h-[54px]"
                                >
                                    <Leaf className="w-5 h-5 mr-2 text-[#E6C79C]" />
                                    浏览本草百科
                                </Link>
                            </div>
                        </motion.div>

                        {/* 右侧悬浮节气卡片 */}
                        {displayTerm && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8, delay: 0.2 }}
                                className="lg:col-span-5 flex justify-center lg:justify-end"
                            >
                                <div className="glass-card-float w-full max-w-[360px] p-6 rounded-3xl border border-[#E6C79C]/30 text-left">
                                    {isPreviewMode && (
                                        <div className="mb-3 px-3 py-1 bg-[#E6C79C]/20 border border-[#E6C79C]/40 rounded-full text-center">
                                            <span className="text-xs text-[#E6C79C] font-medium">🔍 节气预览模式</span>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/15">
                                        <div>
                                            <div className="flex items-center gap-2 text-xs text-white/65 mb-1">
                                                <Clock className="w-3.5 h-3.5 text-[#E6C79C]" />
                                                <span>
                                                    {currentTime.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })} ·{' '}
                                                    {['日', '一', '二', '三', '四', '五', '六'][currentTime.getDay()]}
                                                </span>
                                            </div>
                                            <div className="text-2xl font-bold text-white font-mono tracking-wider">
                                                {currentTime.toLocaleTimeString('zh-CN', {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    second: '2-digit'
                                                })}
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => setIsPickerOpen(true)}
                                            className="px-3.5 py-2 rounded-2xl bg-white/12 hover:bg-white/20 border border-[#E6C79C]/35 transition flex items-center gap-2 group"
                                            title="切换二十四节气"
                                        >
                                            <Calendar className="w-4 h-4 text-[#E6C79C]" />
                                            <span className="font-serif text-xl font-bold text-white">{displayTerm.name}</span>
                                            <ChevronDown className="w-4 h-4 text-white/60 group-hover:text-white transition" />
                                        </button>
                                    </div>

                                    <div className="mb-4 p-3.5 bg-white/10 rounded-2xl border border-white/10">
                                        <div className="text-[11px] uppercase tracking-widest text-[#E6C79C] font-semibold mb-1">
                                            时令调养之道
                                        </div>
                                        <p className="text-sm text-white/90 leading-relaxed">{displayTerm.advice}</p>
                                    </div>

                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex flex-wrap gap-1.5">
                                            {displayTerm.foods.slice(0, 3).map((food, index) => (
                                                <span
                                                    key={index}
                                                    className="px-2.5 py-1 bg-[#E6C79C]/18 text-[#FAF7F0] border border-[#E6C79C]/25 rounded-full text-xs"
                                                >
                                                    {food}
                                                </span>
                                            ))}
                                        </div>
                                        <Link
                                            to="/seasonal"
                                            className="text-xs text-[#E6C79C] hover:underline flex-shrink-0"
                                        >
                                            详情 →
                                        </Link>
                                    </div>

                                    {isPreviewMode && (
                                        <button
                                            onClick={() => setPreviewTerm(null)}
                                            className="w-full mt-4 py-2 bg-[#84A968]/30 hover:bg-[#84A968]/45 border border-[#84A968]/40 rounded-xl text-xs text-white font-medium transition-colors"
                                        >
                                            恢复今日节气
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </div>
                </div>
            </section>

            {/* 统计数据条 */}
            <section className="stats-bar">
                <div className="container">
                    <div className="stats-grid">
                        {[
                            { value: '2000+', label: '本草药材图谱' },
                            { value: '500+', label: '经典传世方剂' },
                            { value: 'TransE', label: '知识图谱嵌入' },
                            { value: '24/7', label: 'AI 预问诊服务' },
                        ].map((stat, i) => (
                            <div key={i} className="stat-item">
                                <div className="stat-value">{stat.value}</div>
                                <div className="stat-label">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 快速入口区：统一新中式四雅板块 */}
            <section className="py-20 bg-gradient-to-b from-[#F4F1EA]/70 to-[#FAF7F0]">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2 className="text-3xl md:text-4xl font-bold text-[#234F2D]">岐黄四雅 · 快速入口</h2>
                        <p>循古籍之理，择时宜之方，开启个性化中医调理之旅</p>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {quickEntries.map((entry, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.45, delay: index * 0.08 }}
                            >
                                <Link
                                    to={entry.path}
                                    className={`quick-entry-card bg-gradient-to-br ${entry.color} min-h-[225px] text-white group`}
                                >
                                    <div className="flex items-start justify-between">
                                        <span className="text-4xl sm:text-5xl drop-shadow">{entry.icon}</span>
                                        <span className="text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-white/90">
                                            {entry.badge}
                                        </span>
                                    </div>
                                    <div className="mt-6">
                                        <h3 className="text-2xl font-bold !text-white mb-1.5 flex items-center justify-between">
                                            <span>{entry.name}</span>
                                            <ArrowRight className="w-5 h-5 opacity-75 group-hover:translate-x-1 transition-transform" />
                                        </h3>
                                        <p className="text-white/85 text-sm leading-relaxed">{entry.desc}</p>
                                    </div>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 功能特点区 */}
            <section className="py-20 bg-[#FAF7F0]">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2 className="text-3xl md:text-4xl font-bold text-[#234F2D]">为什么选择我们</h2>
                        <p>将经典中医辨证思想与现代人工智能深度融合</p>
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
                                <h3 className="text-xl font-bold mb-3 text-[#1B241E]">{feature.title}</h3>
                                <p className="text-[#5A655D] leading-relaxed text-sm sm:text-base">{feature.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 底部 CTA 区域 */}
            <section className="py-20 bg-gradient-to-r from-[#17351D] via-[#234F2D] to-[#2F6842] text-white relative overflow-hidden">
                <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#E6C79C]/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-[#84A968]/15 rounded-full blur-3xl pointer-events-none" />

                <div className="container text-center relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                    >
                        <span className="inline-block px-4 py-1 rounded-full bg-white/10 border border-[#E6C79C]/30 text-[#E6C79C] text-xs tracking-widest uppercase mb-4">
                            Personalized TCM Wellness
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold mb-5 !text-white">
                            准备好开启您的专属中医养生之旅了吗？
                        </h2>
                        <p className="text-lg mb-8 text-white/80 max-w-2xl mx-auto">
                            仅需 3 分钟完成体质辨识，即刻获取知识图谱方剂建议与名医预问诊衔接
                        </p>
                        <div className="flex flex-wrap justify-center gap-4">
                            <Link
                                to="/recommend"
                                className="inline-flex items-center gap-2 bg-[#E6C79C] text-[#17351D] px-8 py-4 rounded-full text-base sm:text-lg font-bold hover:bg-[#f0d8b6] transition-all shadow-xl hover:-translate-y-0.5"
                            >
                                立即开始体质辨识
                                <ArrowRight className="w-5 h-5" />
                            </Link>
                            <Link
                                to="/seasonal"
                                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/25 px-8 py-4 rounded-full text-base sm:text-lg font-medium transition-all"
                            >
                                查看二十四节气养生
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </section>
        </div>
    );
};

export default Home;
