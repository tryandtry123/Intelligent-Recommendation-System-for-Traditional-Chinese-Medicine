/**
 * Home - 首页（落地页）
 *
 * 交互与美学升级：
 * - 双栏沉浸式 Hero（主视觉 + 实时 24 节气时令卡）
 * - 岐黄互动体验舱（Bento Grid）：
 *   1. 每日本草雅签（对接真实中药数据库，支持翻转抽签）
 *   2. 一句话 AI 快速自查（实时调用推荐引擎返回匹配首方并跳转深化）
 *   3. 经络穴位互动微练（常用五穴定位 + 60 秒按揉呼吸节律倒计时）
 * - 六大核心功能矩阵（突出 AI 望舌辨证、知识图谱漫游、智能辨证、名医问诊等）
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    ArrowRight, Activity, Database, ShieldCheck,
    Sparkles, Calendar, Clock, ChevronDown, Leaf,
    RefreshCw, Play, Pause, RotateCcw, Search, ScanLine, Network
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import SeasonalAnimation from '../components/SeasonalAnimation';
import SolarTermPicker from '../components/SolarTermPicker';

const QUICK_SYMPTOM_PRESETS = [
    { label: '最近失眠多梦', constitution: '阴虚质', symptoms: ['失眠', '口干'] },
    { label: '手脚冰凉怕冷', constitution: '阳虚质', symptoms: ['畏寒怕冷', '腰膝酸软'] },
    { label: '饭后胃胀乏力', constitution: '气虚质', symptoms: ['气短乏力', '食少便溏'] },
    { label: '面油长痘口苦', constitution: '湿热质', symptoms: ['口苦', '痤疮'] }
];

const ACUPOINTS_DATA = [
    {
        name: '足三里',
        meridian: '足阳明胃经',
        location: '外膝眼下四横指（3寸），胫骨前嵴外一横指处',
        benefit: '健脾和胃、扶正培元，日常保健第一要穴',
        tip: '拇指指腹垂直按揉，力度以微感酸胀为宜'
    },
    {
        name: '神门',
        meridian: '手少阴心经',
        location: '腕横纹尺侧端，尺侧腕屈肌腱的桡侧凹陷处',
        benefit: '宁心安神、改善入睡困难与多梦心悸',
        tip: '睡前左右手交替轻揉 1 分钟，配合深长呼气'
    },
    {
        name: '合谷',
        meridian: '手阳明大肠经',
        location: '手背第 1、2 掌骨间，第二掌骨桡侧中点处',
        benefit: '疏风解表、行气止痛，缓解头面咽喉不适',
        tip: '按压方向略朝食指骨侧，孕妇不宜重按'
    },
    {
        name: '太冲',
        meridian: '足厥阴肝经',
        location: '足背第 1、2 跖骨结合部之前凹陷中',
        benefit: '疏肝理气、平肝解郁，缓解焦虑急躁情绪',
        tip: '由足背向趾缝方向推揉，有助舒缓情绪压力'
    },
    {
        name: '涌泉',
        meridian: '足少阴肾经',
        location: '足底前部凹陷处，约足底第 2、3 趾跖纹头端与足跟连线前 1/3 处',
        benefit: '滋阴益肾、引火归元，改善手足冰凉或失眠',
        tip: '晚间温水泡脚后搓热掌心擦揉至足底微热'
    }
];

const HERB_FORTUNE_QUOTES = [
    '草木有本心，调养贵在顺应天时与节律。',
    '药补不如食补，食补不如神静，每日少忧多步履。',
    '甘温益气以固本，清润和胃以安澜。',
    '动静相兼，寒温适度，方为久长养生之道。'
];

const Home = () => {
    const navigate = useNavigate();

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
            desc: '内置孕期、过敏与慢病禁忌前置拦截，一键承接 AI 预问诊与名医复核。'
        }
    ];

    const quickEntries = [
        {
            name: 'AI 望舌辨证',
            desc: '上传舌照或体验经典舌象，可视化定位五脏状态',
            path: '/tongue',
            icon: '👅',
            badge: 'NEW · 望诊',
            color: 'from-[#6B2D39] via-[#883E4C] to-[#A65664]'
        },
        {
            name: '知识图谱漫游',
            desc: '点击方剂、药材与症状节点，直观探索中医关系网络',
            path: '/knowledge-graph',
            icon: '🕸️',
            badge: 'NEW · 图谱',
            color: 'from-[#1B3A4B] via-[#265066] to-[#366E8A]'
        },
        {
            name: '智能体质辨识',
            desc: '60 题国标测评 + 人群禁忌风控推荐方案',
            path: '/recommend',
            icon: '☯️',
            badge: 'AI Diagnosis',
            color: 'from-[#1D4E47] via-[#28665D] to-[#3D8479]'
        },
        {
            name: '名医 AI 预问诊',
            desc: 'AI 预问诊梳理主诉，支持模拟下单与评价闭环',
            path: '/doctors',
            icon: '🩺',
            badge: 'Consultation',
            color: 'from-[#3E5232] via-[#4F6840] to-[#6B8759]'
        },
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
        }
    ];

    const [seasonalData, setSeasonalData] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const [previewTerm, setPreviewTerm] = useState(null);

    // 互动 1：每日本草雅签状态
    const [herbsPool, setHerbsPool] = useState([]);
    const [dailyHerbIndex, setDailyHerbIndex] = useState(0);
    const [herbFlipped, setHerbFlipped] = useState(false);

    // 互动 2：AI 一句话快筛状态
    const [quickSymptomText, setQuickSymptomText] = useState('');
    const [quickLoading, setQuickLoading] = useState(false);
    const [quickResult, setQuickResult] = useState(null);

    // 互动 3：穴位呼吸计时器状态
    const [activeAcupointIdx, setActiveAcupointIdx] = useState(0);
    const [timerSeconds, setTimerSeconds] = useState(60);
    const [timerRunning, setTimerRunning] = useState(false);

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
        const fetchInitialData = async () => {
            try {
                const [seasonalRes, herbsRes] = await Promise.all([
                    api.get('/seasonal/current'),
                    api.get('/herbs?limit=30')
                ]);
                if (seasonalRes.data) {
                    setSeasonalData(seasonalRes.data);
                }
                if (herbsRes.data?.success && Array.isArray(herbsRes.data.data)) {
                    const validHerbs = herbsRes.data.data.filter(
                        (h) => h.name && !h.name.includes('?') && h.functions
                    );
                    if (validHerbs.length > 0) {
                        setHerbsPool(validHerbs);
                        setDailyHerbIndex(new Date().getDate() % validHerbs.length);
                    }
                }
            } catch (err) {
                console.error('首页初始化数据失败:', err);
            }
        };
        fetchInitialData();

        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // 穴位倒计时副作用
    useEffect(() => {
        if (!timerRunning) return undefined;
        if (timerSeconds <= 0) {
            setTimerRunning(false);
            return undefined;
        }
        const id = setInterval(() => {
            setTimerSeconds((s) => Math.max(0, s - 1));
        }, 1000);
        return () => clearInterval(id);
    }, [timerRunning, timerSeconds]);

    const handleDrawHerb = () => {
        if (herbsPool.length <= 1) return;
        setHerbFlipped(true);
        setTimeout(() => {
            setDailyHerbIndex((prev) => (prev + 1 + Math.floor(Math.random() * Math.max(1, herbsPool.length - 1))) % herbsPool.length);
            setHerbFlipped(false);
        }, 220);
    };

    const runQuickDiagnosis = async ({ constitution = '气虚质', symptoms = [], label = '' }) => {
        try {
            setQuickLoading(true);
            if (label) setQuickSymptomText(label);
            const res = await api.post('/recommend', { constitution, symptoms });
            if (res.data?.success && res.data.data?.recommendations?.length > 0) {
                setQuickResult({
                    constitution,
                    symptoms,
                    top: res.data.data.recommendations[0]
                });
            }
        } catch (err) {
            console.error('快速辨证预览失败:', err);
        } finally {
            setQuickLoading(false);
        }
    };

    const handleQuickTextSubmit = (e) => {
        e.preventDefault();
        const text = quickSymptomText.trim();
        if (!text) return;
        let guessedConst = '气虚质';
        if (/怕冷|手脚凉|阳虚|畏寒/.test(text)) guessedConst = '阳虚质';
        else if (/失眠|口干|盗汗|心烦|阴虚/.test(text)) guessedConst = '阴虚质';
        else if (/口苦|长痘|湿热|油腻/.test(text)) guessedConst = '湿热质';
        else if (/痰多|沉重|胸闷|胖/.test(text)) guessedConst = '痰湿质';
        else if (/痛经|血瘀|刺痛/.test(text)) guessedConst = '血瘀质';
        else if (/焦虑|抑郁|叹气|气郁/.test(text)) guessedConst = '气郁质';

        runQuickDiagnosis({ constitution: guessedConst, symptoms: text, label: text });
    };

    const currentHerb = herbsPool[dailyHerbIndex] || null;
    const currentAcupoint = ACUPOINTS_DATA[activeAcupointIdx];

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
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.75 }}
                            className="lg:col-span-7 text-center lg:text-left"
                        >
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/12 border border-[#E6C79C]/35 backdrop-blur-md rounded-full mb-6">
                                <Sparkles className="w-4 h-4 text-[#E6C79C]" />
                                <span className="text-xs sm:text-sm font-medium text-[#FAF7F0] tracking-wider">
                                    AI 驱动 · 望闻问切四诊合参健康平台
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
                                融汇知识图谱推理、AI 望舌辨证、九种体质测评与时令食疗，为您打造可交互的中医药健康管理体验。
                            </p>

                            <div className="flex flex-col sm:flex-row flex-wrap justify-center lg:justify-start gap-3.5">
                                <Link
                                    to="/recommend"
                                    className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl text-base sm:text-lg font-bold bg-gradient-to-r from-[#E6C79C] to-[#D4A373] text-[#17351D] shadow-2xl hover:shadow-[#E6C79C]/30 hover:-translate-y-0.5 transition-all min-h-[54px]"
                                >
                                    开始体质辨识
                                    <ArrowRight className="w-5 h-5" />
                                </Link>
                                <Link
                                    to="/tongue"
                                    className="btn-glass-custom text-base sm:text-lg min-h-[54px]"
                                >
                                    <ScanLine className="w-5 h-5 mr-2 text-[#E6C79C]" />
                                    AI 望舌辨证
                                </Link>
                                <Link
                                    to="/knowledge-graph"
                                    className="btn-glass-custom text-base sm:text-lg min-h-[54px]"
                                >
                                    <Network className="w-5 h-5 mr-2 text-[#B8E1B4]" />
                                    知识图谱漫游
                                </Link>
                            </div>
                        </motion.div>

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
                                        <Link to="/seasonal" className="text-xs text-[#E6C79C] hover:underline flex-shrink-0">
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
                            { value: '24/7', label: 'AI 望舌与预问诊' },
                        ].map((stat, i) => (
                            <div key={i} className="stat-item">
                                <div className="stat-value">{stat.value}</div>
                                <div className="stat-label">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 全新：岐黄互动体验舱 (Interactive Bento Showcase) */}
            <section className="py-20 bg-[#FAF7F0]">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2 className="text-3xl md:text-4xl font-bold text-[#234F2D]">岐黄互动体验舱</h2>
                        <p>不必繁琐填表，即刻抽一味本草签、快速自查症状，或开启 60 秒穴位呼吸导引</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* 左卡：每日本草雅签 */}
                        <div className="lg:col-span-5 glass-card p-6 flex flex-col justify-between bg-gradient-to-br from-white via-[#FAF7F0] to-[#F1ECE1] border border-[#C49152]/25">
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-bold">
                                        <Leaf className="w-3.5 h-3.5 text-[#C49152]" />
                                        每日本草雅签
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleDrawHerb}
                                        className="text-xs font-semibold text-[#9B6C33] hover:text-[#234F2D] flex items-center gap-1 transition"
                                    >
                                        <RefreshCw className={`w-3.5 h-3.5 ${herbFlipped ? 'animate-spin' : ''}`} />
                                        换一味药签
                                    </button>
                                </div>

                                <motion.div
                                    animate={{ rotateY: herbFlipped ? 90 : 0, opacity: herbFlipped ? 0.5 : 1 }}
                                    transition={{ duration: 0.22 }}
                                    className="bg-white rounded-2xl p-5 border border-[#234F2D]/10 shadow-sm"
                                >
                                    {currentHerb ? (
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-20 h-20 rounded-2xl bg-[#F4F1EA] overflow-hidden flex-shrink-0 border border-[#234F2D]/10 flex items-center justify-center">
                                                    <img
                                                        src={currentHerb.imageUrl || `/images/herbs/${currentHerb.pinyin}.jpg`}
                                                        alt={currentHerb.name}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            e.target.onerror = null;
                                                            e.target.style.display = 'none';
                                                            e.target.parentNode.innerHTML = `<span class="text-3xl font-serif font-bold text-[#234F2D]">${currentHerb.name.charAt(0)}</span>`;
                                                        }}
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs text-[#9B6C33] font-mono uppercase">{currentHerb.pinyin}</div>
                                                    <h3 className="text-2xl font-bold text-[#234F2D]">{currentHerb.name}</h3>
                                                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                                                        {currentHerb.properties && (
                                                            <span className="px-2 py-0.5 rounded-full bg-[#234F2D]/8 text-[#234F2D] text-[11px] font-medium">
                                                                性味：{currentHerb.properties}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <p className="text-sm text-[#5A655D] leading-relaxed line-clamp-2">
                                                <span className="font-semibold text-[#1B241E]">功效：</span>
                                                {currentHerb.functions}
                                            </p>
                                            <div className="p-3 rounded-xl bg-[#FAF7F0] border border-[#C49152]/20 text-xs text-[#9B6C33] italic">
                                                “{HERB_FORTUNE_QUOTES[dailyHerbIndex % HERB_FORTUNE_QUOTES.length]}”
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="py-10 text-center text-sm text-gray-400">正在抽取本草雅签...</div>
                                    )}
                                </motion.div>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-3">
                                <button
                                    type="button"
                                    onClick={handleDrawHerb}
                                    className="flex-1 py-2.5 rounded-xl bg-[#234F2D] text-white text-sm font-bold hover:bg-[#3E7249] transition flex items-center justify-center gap-1.5"
                                >
                                    <Sparkles className="w-4 h-4 text-[#E6C79C]" />
                                    再抽一签
                                </button>
                                <Link
                                    to="/herbs"
                                    className="px-4 py-2.5 rounded-xl border border-[#234F2D]/20 text-[#234F2D] text-sm font-semibold hover:bg-[#234F2D]/5 transition"
                                >
                                    本草全书 →
                                </Link>
                            </div>
                        </div>

                        {/* 右侧上下双卡 */}
                        <div className="lg:col-span-7 flex flex-col gap-6">
                            {/* 右上：一句话 AI 快速自查 */}
                            <div className="glass-card p-6 border border-[#234F2D]/12">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C49152]/15 text-[#9B6C33] text-xs font-bold">
                                        <Search className="w-3.5 h-3.5" />
                                        AI 一句话快速自查
                                    </span>
                                    <span className="text-xs text-[#5A655D]">实时连接知识图谱匹配经典方</span>
                                </div>

                                <form onSubmit={handleQuickTextSubmit} className="flex flex-col sm:flex-row gap-2.5 mb-3">
                                    <input
                                        type="text"
                                        value={quickSymptomText}
                                        onChange={(e) => setQuickSymptomText(e.target.value)}
                                        placeholder="输入当前最困扰的症状，如：失眠多梦、畏寒、脾胃胀..."
                                        className="flex-1 px-4 py-2.5 rounded-xl border border-[#234F2D]/15 bg-white text-sm outline-none focus:ring-2 focus:ring-[#234F2D]/25"
                                    />
                                    <button
                                        type="submit"
                                        disabled={quickLoading || !quickSymptomText.trim()}
                                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#234F2D] to-[#3E7249] text-white text-sm font-bold disabled:opacity-50 transition flex-shrink-0"
                                    >
                                        {quickLoading ? '分析中...' : '即时匹配'}
                                    </button>
                                </form>

                                <div className="flex flex-wrap gap-1.5">
                                    {QUICK_SYMPTOM_PRESETS.map((preset) => (
                                        <button
                                            key={preset.label}
                                            type="button"
                                            onClick={() => runQuickDiagnosis(preset)}
                                            className="px-3 py-1 rounded-full bg-[#FAF7F0] hover:bg-[#234F2D] hover:text-white border border-[#234F2D]/15 text-xs text-[#5A655D] transition"
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>

                                <AnimatePresence>
                                    {quickResult?.top && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-[#234F2D]/8 to-[#C49152]/10 border border-[#234F2D]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#234F2D] text-white font-semibold">
                                                        倾向：{quickResult.constitution}
                                                    </span>
                                                    <span className="font-bold text-[#234F2D] text-base">
                                                        首推参考：{quickResult.top.prescriptionName}
                                                    </span>
                                                    <span className="text-xs font-bold text-[#9B6C33]">
                                                        匹配度 {quickResult.top.score}%
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#5A655D] mt-1 line-clamp-1">
                                                    {quickResult.top.details?.functions || quickResult.top.reason}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        `/recommend?constitution=${encodeURIComponent(quickResult.constitution)}&symptoms=${encodeURIComponent(
                                                            Array.isArray(quickResult.symptoms)
                                                                ? quickResult.symptoms.join('、')
                                                                : quickResult.symptoms
                                                        )}`
                                                    )
                                                }
                                                className="px-4 py-2 rounded-xl bg-white border border-[#234F2D]/20 text-[#234F2D] text-xs font-bold hover:bg-[#234F2D] hover:text-white transition flex-shrink-0"
                                            >
                                                查看完整辨证 →
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* 右下：中医穴位按揉呼吸伴侣 */}
                            <div className="glass-card p-6 border border-[#234F2D]/12 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-bold">
                                        ✨ 经络穴位互动微练
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {ACUPOINTS_DATA.map((pt, idx) => (
                                            <button
                                                key={pt.name}
                                                type="button"
                                                onClick={() => {
                                                    setActiveAcupointIdx(idx);
                                                    setTimerRunning(false);
                                                    setTimerSeconds(60);
                                                }}
                                                className={`px-2.5 py-1 rounded-full text-xs border transition ${
                                                    activeAcupointIdx === idx
                                                        ? 'bg-[#234F2D] text-white border-[#234F2D] font-semibold'
                                                        : 'bg-white text-[#5A655D] border-gray-200 hover:border-[#234F2D]/40'
                                                }`}
                                            >
                                                {pt.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#FAF7F0] rounded-2xl p-4 border border-[#234F2D]/10">
                                    <div className="space-y-1.5 flex-1">
                                        <div className="flex items-center gap-2">
                                            <h4 className="font-bold text-lg text-[#234F2D]">{currentAcupoint.name}</h4>
                                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#C49152]/15 text-[#9B6C33]">
                                                {currentAcupoint.meridian}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[#1B241E]"><span className="font-semibold">定位：</span>{currentAcupoint.location}</p>
                                        <p className="text-xs text-[#5A655D]"><span className="font-semibold">主治：</span>{currentAcupoint.benefit}（{currentAcupoint.tip}）</p>
                                    </div>

                                    <div className="flex items-center gap-3 flex-shrink-0">
                                        <div className="relative w-16 h-16 rounded-full bg-white border-2 border-[#234F2D]/20 flex items-center justify-center shadow-inner">
                                            {timerRunning && (
                                                <motion.div
                                                    animate={{ scale: [1, 1.18, 1] }}
                                                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                                                    className="absolute inset-0 rounded-full bg-[#84A968]/25"
                                                />
                                            )}
                                            <span className="font-mono font-bold text-base text-[#234F2D] relative z-10">
                                                {timerSeconds}s
                                            </span>
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => setTimerRunning(!timerRunning)}
                                                className="px-3.5 py-1.5 rounded-xl bg-[#234F2D] text-white text-xs font-semibold hover:bg-[#3E7249] transition flex items-center gap-1"
                                            >
                                                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                                                {timerRunning ? '暂停' : timerSeconds === 0 ? '完成' : '开始按揉'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setTimerRunning(false);
                                                    setTimerSeconds(60);
                                                }}
                                                className="px-3.5 py-1 rounded-xl border border-gray-200 bg-white text-gray-500 text-[11px] hover:bg-gray-50 transition flex items-center justify-center gap-1"
                                            >
                                                <RotateCcw className="w-3 h-3" />
                                                重置
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 快速入口区：六大核心沉浸入口 */}
            <section className="py-20 bg-gradient-to-b from-[#F4F1EA]/70 to-[#FAF7F0]">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2 className="text-3xl md:text-4xl font-bold text-[#234F2D]">核心功能矩阵</h2>
                        <p>覆盖 AI 望舌、图谱漫游、智能辨证、在线预问诊与本草典籍检索</p>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {quickEntries.map((entry, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.45, delay: index * 0.06 }}
                            >
                                <Link
                                    to={entry.path}
                                    className={`quick-entry-card bg-gradient-to-br ${entry.color} min-h-[205px] text-white group`}
                                >
                                    <div className="flex items-start justify-between">
                                        <span className="text-4xl sm:text-5xl drop-shadow">{entry.icon}</span>
                                        <span className="text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-white/18 border border-white/25 text-white font-semibold">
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
                            支持 AI 望舌初筛、60 题精准体质测评与 1v1 AI 预问诊咨询
                        </p>
                        <div className="flex flex-wrap justify-center gap-4">
                            <Link
                                to="/tongue"
                                className="inline-flex items-center gap-2 bg-[#E6C79C] text-[#17351D] px-8 py-4 rounded-full text-base sm:text-lg font-bold hover:bg-[#f0d8b6] transition-all shadow-xl hover:-translate-y-0.5"
                            >
                                体验 AI 望舌辨证
                                <ArrowRight className="w-5 h-5" />
                            </Link>
                            <Link
                                to="/knowledge-graph"
                                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/25 px-8 py-4 rounded-full text-base sm:text-lg font-medium transition-all"
                            >
                                探索知识图谱
                            </Link>
                            <Link
                                to="/report"
                                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-[#E6C79C] border border-[#E6C79C]/40 px-8 py-4 rounded-full text-base sm:text-lg font-medium transition-all"
                            >
                                导出调养卷轴
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </section>
        </div>
    );
};

export default Home;
