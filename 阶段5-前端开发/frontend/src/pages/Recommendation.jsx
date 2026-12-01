import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2, AlertCircle, CheckCircle2, ChevronRight, ChevronDown, Sparkles, List, Tags, Heart, Activity, Zap, Brain, Stethoscope, HelpCircle, ClipboardList, X, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import ConstitutionQuestionnaire from '../components/ConstitutionQuestionnaire';
import PrescriptionModal from '../components/PrescriptionModal';
import RecommendationModal from '../components/RecommendationModal';
import SymptomSelector from '../components/SymptomSelector';
import { buildDoctorsConversionUrl } from '../utils/conversion';

/**
 * Recommendation - 智能辨证推荐页面
 *
 * 功能说明：
 * - 提供中医体质 + 症状输入，生成个性化方剂推荐结果
 * - 支持两种体质输入方式：问卷自测 / 已知体质直接选择
 * - 支持两种症状输入方式：标签选择 / 文本输入
 * - 推荐成功后支持弹窗总览与卡片详情查看
 * - 支持查看单个方剂完整详情（PrescriptionModal）
 *
 * 数据流：
 * 1. 用户选择体质、录入症状后提交表单
 * 2. 组件将输入整理为 API 所需结构并请求 /recommend
 * 3. 成功后写入 result，并打开推荐结果弹窗
 * 4. 用户可在结果区查看推荐卡片并打开方剂详情弹窗
 * 5. 体质自测完成后回填到 formData.constitution
 *
 * 依赖：
 * - api: 来自 ../services/api，封装推荐请求接口
 * - ConstitutionQuestionnaire: 体质自测问卷组件
 * - SymptomSelector: 症状标签选择组件
 * - RecommendationModal: 推荐结果汇总弹窗组件
 * - PrescriptionModal: 方剂详情弹窗组件
 * - framer-motion / lucide-react: 动画与图标
 */
const CHRONIC_OPTIONS = ['高血压', '心脏病', '糖尿病', '肝肾功能不全', '胃溃疡'];

const Recommendation = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();

    /**
     * 页面核心状态
     * - formData: 表单基础数据（体质、文本症状）
     * - selectedSymptomTags: 标签模式下已选择症状
     * - symptomInputMode: 症状输入模式（tags/text）
     * - loading: 推荐请求加载状态
     * - result: 推荐结果对象
     * - error: 提交失败提示信息
     * - showQuestionnaire: 体质问卷显示开关
     * - showConstitutionPicker: 已知体质选择面板开关
     * - selectedPrescription: 当前打开详情的方剂
     * - showResultModal: 推荐结果弹窗开关
     * - showGuide: 首次引导弹窗开关
     */
    const questionnaireRef = useRef(null);
    const [formData, setFormData] = useState({
        constitution: '',
        symptoms: ''
    });
    const [selectedSymptomTags, setSelectedSymptomTags] = useState([]);
    const [symptomInputMode, setSymptomInputMode] = useState('tags'); // 'tags' or 'text'
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [showQuestionnaire, setShowQuestionnaire] = useState(false);
    const [showConstitutionPicker, setShowConstitutionPicker] = useState(false);  // 体质选择器展开状态
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [showResultModal, setShowResultModal] = useState(false);
    const [showGuide, setShowGuide] = useState(true);
    const [showSafetyPanel, setShowSafetyPanel] = useState(false);
    const [hideBlocked, setHideBlocked] = useState(false);
    const [safetyProfile, setSafetyProfile] = useState({
        isPregnant: false,
        isLactating: false,
        chronicConditions: [],
        allergies: ''
    });

    useEffect(() => {
        const paramConstitution = searchParams.get('constitution');
        const paramSymptoms = searchParams.get('symptoms');
        if (paramConstitution || paramSymptoms) {
            setFormData((prev) => ({
                constitution: paramConstitution || prev.constitution,
                symptoms: paramSymptoms || prev.symptoms
            }));
            if (paramSymptoms) {
                setSymptomInputMode('text');
            }
            setShowGuide(false);
        }
    }, [searchParams]);

    useEffect(() => {
        if (user?.healthProfile) {
            setSafetyProfile({
                isPregnant: Boolean(user.healthProfile.isPregnant),
                isLactating: Boolean(user.healthProfile.isLactating),
                chronicConditions: Array.isArray(user.healthProfile.chronicConditions)
                    ? user.healthProfile.chronicConditions
                    : [],
                allergies: Array.isArray(user.healthProfile.allergies)
                    ? user.healthProfile.allergies.join('、')
                    : ''
            });
        }
    }, [user]);

    const toggleSafetyChronic = (cond) => {
        setSafetyProfile((prev) => ({
            ...prev,
            chronicConditions: prev.chronicConditions.includes(cond)
                ? prev.chronicConditions.filter((c) => c !== cond)
                : [...prev.chronicConditions, cond]
        }));
    };

    const activeSafetyCount =
        (safetyProfile.isPregnant ? 1 : 0) +
        (safetyProfile.isLactating ? 1 : 0) +
        safetyProfile.chronicConditions.length +
        (safetyProfile.allergies.trim() ? 1 : 0);

    /**
     * 关闭首次引导弹窗。
     */
    const closeGuide = () => {
        setShowGuide(false);
    };

    /**
     * 接收问卷识别到的体质，并回填到表单中。
     *
     * @param {string} constitution 识别得到的体质名称
     */
    const handleConstitutionDetected = (constitution) => {
        setFormData({ ...formData, constitution });
        setShowQuestionnaire(false);
        // 滚动到顶部显示结果
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    /**
     * 打开体质问卷并滚动到问卷区域。
     */
    const handleStartQuestionnaire = () => {
        setShowQuestionnaire(true);
        setTimeout(() => {
            questionnaireRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    // 体质选项配置：用于“已知体质”选择器和已选体质展示
    const constitutions = [
        { name: '平和质', emoji: '☯️', color: 'from-emerald-400 to-teal-500', desc: '阴阳平衡' },
        { name: '气虚质', emoji: '💨', color: 'from-sky-400 to-blue-500', desc: '元气不足' },
        { name: '阳虚质', emoji: '❄️', color: 'from-cyan-400 to-blue-400', desc: '阳气虚衰' },
        { name: '阴虚质', emoji: '🔥', color: 'from-orange-400 to-red-500', desc: '阴液亏少' },
        { name: '痰湿质', emoji: '💧', color: 'from-slate-400 to-gray-500', desc: '痰湿凝聚' },
        { name: '湿热质', emoji: '🌡️', color: 'from-amber-400 to-orange-500', desc: '湿热内蕴' },
        { name: '血瘀质', emoji: '🩸', color: 'from-rose-400 to-red-600', desc: '血行不畅' },
        { name: '血虚质', emoji: '🌺', color: 'from-red-400 to-rose-500', desc: '血液亏虚' },
        { name: '气郁质', emoji: '😔', color: 'from-violet-400 to-purple-500', desc: '气机郁滞' },
        { name: '特禀质', emoji: '🌸', color: 'from-pink-400 to-rose-500', desc: '先天特禀' }
    ];

    /**
     * 提交辨证请求并获取推荐结果。
     *
     * @param {React.FormEvent<HTMLFormElement>} e 表单提交事件
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.constitution) {
            setError('请选择体质类型');
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);

        try {
            // 根据症状输入模式整理请求参数
            let symptomList;
            if (symptomInputMode === 'tags') {
                symptomList = selectedSymptomTags;
            } else {
                symptomList = formData.symptoms
                    .split(/[,，\s]+/)
                    .filter(s => s.trim().length > 0);
            }

            const response = await api.post('/recommend', {
                constitution: formData.constitution,
                symptoms: symptomList,
                safetyProfile: {
                    isPregnant: safetyProfile.isPregnant,
                    isLactating: safetyProfile.isLactating,
                    chronicConditions: safetyProfile.chronicConditions,
                    allergies: safetyProfile.allergies
                        .split(/[,，、\s]+/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    ...(user?.profile?.age ? { age: user.profile.age } : {})
                }
            });

            if (response.data.success) {
                setResult(response.data.data);
                setShowResultModal(true);
            } else {
                setError(response.data.message || '获取推荐失败');
            }
        } catch (err) {
            console.error('推荐请求失败:', err);
            setError(err.response?.data?.message || '网络请求失败，请稍后重试');
        } finally {
            setLoading(false);
        }
    };

    // 当前选中的体质对象（用于展示样式和文本）
    const selectedConstitution = constitutions.find(c => c.name === formData.constitution);

    return (
        <div className="min-h-screen w-full overflow-x-hidden">
            {/* 首次访问引导弹窗：介绍智能辨证使用步骤 */}
            <AnimatePresence>
                {showGuide && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                        onClick={() => closeGuide(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* 关闭按钮 */}
                            <button
                                onClick={() => closeGuide(false)}
                                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-400" />
                            </button>

                            {/* 图标 */}
                            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center">
                                <Stethoscope className="w-8 h-8 text-white" />
                            </div>

                            {/* 标题 */}
                            <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">
                                欢迎使用智能辨证
                            </h2>
                            <p className="text-center text-gray-500 mb-6">
                                只需3步，获取个性化方剂推荐
                            </p>

                            {/* 步骤说明 */}
                            <div className="space-y-4 mb-6">
                                <div className="flex items-start gap-4 p-3 bg-gray-50 rounded-xl">
                                    <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm shrink-0">1</div>
                                    <div>
                                        <div className="font-bold text-gray-800">选择您的体质</div>
                                        <div className="text-sm text-gray-500">不确定可点击"体质自测"</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4 p-3 bg-gray-50 rounded-xl">
                                    <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm shrink-0">2</div>
                                    <div>
                                        <div className="font-bold text-gray-800">添加当前症状</div>
                                        <div className="text-sm text-gray-500">选择或输入您的不适症状</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4 p-3 bg-gray-50 rounded-xl">
                                    <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm shrink-0">3</div>
                                    <div>
                                        <div className="font-bold text-gray-800">获取推荐方剂</div>
                                        <div className="text-sm text-gray-500">AI将为您匹配经典方剂</div>
                                    </div>
                                </div>
                            </div>

                            {/* 按钮 */}
                            <button
                                onClick={closeGuide}
                                className="w-full py-4 bg-gradient-to-r from-primary to-emerald-500 text-white rounded-xl font-bold text-lg hover:shadow-lg transition-all"
                            >
                                我知道了，开始使用
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 页面顶部标题区：产品标识、主标题和说明文案 */}
            <div className="text-center mb-8 px-2">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#234F2D]/10 border border-[#C49152]/30 mb-3"
                >
                    <Stethoscope className="w-4 h-4 text-[#234F2D]" />
                    <span className="text-sm font-medium text-[#234F2D]">AI 智能辨证推荐系统</span>
                </motion.div>
                <motion.h1
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 gradient-text"
                >
                    智能辨证推荐
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-sm sm:text-base text-[#5A655D] max-w-xl mx-auto px-4"
                >
                    基于中医体质辨识理论与 TransE 知识图谱，为您匹配最契合的经典调理方案
                </motion.p>
            </div>

            <div className="w-full max-w-7xl mx-auto grid lg:grid-cols-5 gap-4 md:gap-6 lg:gap-8 px-0">
                {/* 左侧输入区：体质选择 + 症状录入 + 提交操作 */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="lg:col-span-2"
                >
                    <div className="glass-card p-6 sticky top-24 border border-gray-100/50 shadow-xl shadow-gray-100/50">
                        {/* 表单头部 */}
                        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center shadow-lg shadow-primary/20">
                                <Brain className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-gray-800">辨证参数</h2>
                                <p className="text-xs text-gray-400">填写信息获取个性化推荐</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* 体质选择区：问卷自测入口 + 已知体质入口 */}
                            <div>
                                <label className="text-base font-semibold text-gray-700 flex items-center gap-2 mb-4">
                                    <Heart className="w-5 h-5 text-rose-500" />
                                    体质类型 <span className="text-red-500">*</span>
                                </label>

                                {/* 已选择的体质展示 */}
                                {selectedConstitution ? (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className={`p-4 rounded-xl bg-gradient-to-r ${selectedConstitution.color} text-white mb-4`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <span className="text-3xl">{selectedConstitution.emoji}</span>
                                                <div>
                                                    <div className="text-lg font-bold">{selectedConstitution.name}</div>
                                                    <div className="text-sm opacity-80">{selectedConstitution.desc}</div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, constitution: '' })}
                                                className="text-white/80 hover:text-white text-sm underline"
                                            >
                                                重新选择
                                            </button>
                                        </div>
                                    </motion.div>
                                ) : (
                                    /* 未选择体质时展示两个入口卡片 */
                                    <div className="space-y-3">
                                        {/* 体质自测入口 */}
                                        <button
                                            type="button"
                                            onClick={handleStartQuestionnaire}
                                            className="w-full p-5 rounded-xl bg-gradient-to-r from-primary to-emerald-500 text-white text-left hover:shadow-lg transition-all group"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                                                        <ClipboardList className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <div className="text-lg font-bold">体质自测</div>
                                                        <div className="text-sm opacity-80">不确定体质？回答几个问题即可</div>
                                                    </div>
                                                </div>
                                                <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        </button>

                                        {/* 已知体质入口 */}
                                        <button
                                            type="button"
                                            onClick={() => setShowConstitutionPicker(!showConstitutionPicker)}
                                            className="w-full p-5 rounded-xl bg-gray-50 border-2 border-gray-200 text-left hover:border-primary hover:bg-primary/5 transition-all group"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-full bg-gray-200 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                                                        <HelpCircle className="w-6 h-6 text-gray-600 group-hover:text-primary" />
                                                    </div>
                                                    <div>
                                                        <div className="text-lg font-bold text-gray-800">我已知道体质</div>
                                                        <div className="text-sm text-gray-500">直接选择您的体质类型</div>
                                                    </div>
                                                </div>
                                                <ChevronDown className={`w-6 h-6 text-gray-400 transition-transform ${showConstitutionPicker ? 'rotate-180' : ''}`} />
                                            </div>
                                        </button>

                                        {/* 已知体质下拉选择面板 */}
                                        <AnimatePresence>
                                            {showConstitutionPicker && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="grid grid-cols-3 gap-2 p-3 bg-gray-50 rounded-xl">
                                                        {constitutions.map(c => (
                                                            <button
                                                                key={c.name}
                                                                type="button"
                                                                onClick={() => {
                                                                    setFormData({ ...formData, constitution: c.name });
                                                                    setShowConstitutionPicker(false);
                                                                }}
                                                                className="p-3 rounded-lg bg-white border border-gray-200 hover:border-primary hover:shadow-md text-center transition-all"
                                                            >
                                                                <div className="text-2xl mb-1">{c.emoji}</div>
                                                                <div className="text-sm font-medium text-gray-700">{c.name}</div>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                )}
                            </div>

                            {/* 症状输入区：标签模式与文本模式可切换 */}
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                        <Zap className="w-4 h-4 text-amber-500" />
                                        主要症状
                                    </label>
                                    <div className="flex bg-gray-100 rounded-lg p-0.5">
                                        <button
                                            type="button"
                                            onClick={() => setSymptomInputMode('tags')}
                                            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${symptomInputMode === 'tags'
                                                ? 'bg-white text-primary shadow-sm'
                                                : 'text-gray-500 hover:text-gray-700'
                                                }`}
                                        >
                                            <Tags size={12} />
                                            标签
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSymptomInputMode('text')}
                                            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${symptomInputMode === 'text'
                                                ? 'bg-white text-primary shadow-sm'
                                                : 'text-gray-500 hover:text-gray-700'
                                                }`}
                                        >
                                            <List size={12} />
                                            文字
                                        </button>
                                    </div>
                                </div>

                                <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100">
                                    {symptomInputMode === 'tags' ? (
                                        <SymptomSelector
                                            selectedSymptoms={selectedSymptomTags}
                                            onSymptomsChange={setSelectedSymptomTags}
                                        />
                                    ) : (
                                        <>
                                            <textarea
                                                value={formData.symptoms}
                                                onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                                                placeholder="例如：乏力，食欲不振，失眠..."
                                                rows="4"
                                                className="w-full p-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none bg-white"
                                            />
                                            <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                                                <AlertCircle className="w-3 h-3" />
                                                多个症状请用逗号或空格分隔
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* 用药安全与人群禁忌筛查（前置风控） */}
                            <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => setShowSafetyPanel(!showSafetyPanel)}
                                    className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-amber-50/70 transition"
                                >
                                    <div className="flex items-center gap-2">
                                        <ShieldAlert className="w-4 h-4 text-amber-600" />
                                        <span className="text-sm font-semibold text-amber-900">用药安全与禁忌筛查</span>
                                        {activeSafetyCount > 0 && (
                                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                                                已启用 {activeSafetyCount} 项
                                            </span>
                                        )}
                                    </div>
                                    <ChevronDown className={`w-4 h-4 text-amber-700 transition-transform ${showSafetyPanel ? 'rotate-180' : ''}`} />
                                </button>
                                <AnimatePresence>
                                    {showSafetyPanel && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="px-4 pb-4 space-y-3 border-t border-amber-100"
                                        >
                                            <div className="flex flex-wrap gap-2 pt-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setSafetyProfile((p) => ({ ...p, isPregnant: !p.isPregnant }))}
                                                    className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                                                        safetyProfile.isPregnant
                                                            ? 'bg-rose-500 text-white border-rose-500 font-semibold'
                                                            : 'bg-white text-gray-600 border-gray-200'
                                                    }`}
                                                >
                                                    🤰 孕期
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setSafetyProfile((p) => ({ ...p, isLactating: !p.isLactating }))}
                                                    className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                                                        safetyProfile.isLactating
                                                            ? 'bg-amber-600 text-white border-amber-600 font-semibold'
                                                            : 'bg-white text-gray-600 border-gray-200'
                                                    }`}
                                                >
                                                    🤱 哺乳期
                                                </button>
                                                {CHRONIC_OPTIONS.map((cond) => {
                                                    const active = safetyProfile.chronicConditions.includes(cond);
                                                    return (
                                                        <button
                                                            key={cond}
                                                            type="button"
                                                            onClick={() => toggleSafetyChronic(cond)}
                                                            className={`px-2.5 py-1.5 rounded-lg text-xs border transition ${
                                                                active
                                                                    ? 'bg-[#234F2D] text-white border-[#234F2D] font-semibold'
                                                                    : 'bg-white text-gray-600 border-gray-200'
                                                            }`}
                                                        >
                                                            {cond}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <input
                                                type="text"
                                                value={safetyProfile.allergies}
                                                onChange={(e) => setSafetyProfile((p) => ({ ...p, allergies: e.target.value }))}
                                                placeholder="过敏药物/药材（如：附子、川芎、花粉，逗号分隔）"
                                                className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary"
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* 错误提示区：展示接口失败原因 */}
                            <AnimatePresence>
                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="p-4 bg-red-50 text-red-600 text-sm rounded-xl flex items-start border border-red-100"
                                    >
                                        <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
                                        <div>
                                            <div className="font-medium">操作失败</div>
                                            <div className="text-red-500">{error}</div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* 提交按钮：发起智能辨证推荐 */}
                            <button
                                type="submit"
                                disabled={loading || !formData.constitution}
                                className={`w-full py-5 rounded-xl font-bold text-lg text-white flex items-center justify-center gap-2 transition-all duration-300 shadow-lg min-h-[60px] ${loading || !formData.constitution
                                    ? 'bg-gray-300 cursor-not-allowed shadow-none'
                                    : 'bg-gradient-to-r from-primary to-emerald-500 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5'
                                    }`}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        <span>智能分析中...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-5 h-5" />
                                        <span>开始智能辨证</span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </motion.div>

                {/* 右侧展示区：问卷区 / 空状态 / 推荐结果区 */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                    className="lg:col-span-3 space-y-6"
                >
                    {/* 问卷区域：显示体质问卷组件（带滚动定位 ref） */}
                    <AnimatePresence>
                        {showQuestionnaire && (
                            <motion.div
                                ref={questionnaireRef}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="glass-card p-6 border border-gray-100/50 shadow-xl"
                            >
                                <ConstitutionQuestionnaire onConstitutionDetected={handleConstitutionDetected} />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* 空状态：尚未开始辨证时的引导占位 */}
                    {!showQuestionnaire && !result && !loading && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="glass-card p-16 text-center border-2 border-dashed border-gray-200 bg-gradient-to-br from-gray-50/50 to-white"
                        >
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary/10 to-emerald-100 flex items-center justify-center">
                                <Stethoscope className="w-10 h-10 text-primary/40" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-400 mb-2">开始您的智能辨证之旅</h3>
                            <p className="text-gray-400 max-w-md mx-auto leading-relaxed">
                                在左侧选择您的体质类型，并选择相关症状，<br />
                                系统将为您推荐最适合的经典方剂
                            </p>
                            <div className="mt-8 flex items-center justify-center gap-4">
                                <div className="flex items-center gap-2 text-sm text-gray-400">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                        <span className="text-primary font-bold">1</span>
                                    </div>
                                    选择体质
                                </div>
                                <ChevronRight className="w-4 h-4 text-gray-300" />
                                <div className="flex items-center gap-2 text-sm text-gray-400">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                        <span className="text-primary font-bold">2</span>
                                    </div>
                                    添加症状
                                </div>
                                <ChevronRight className="w-4 h-4 text-gray-300" />
                                <div className="flex items-center gap-2 text-sm text-gray-400">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                        <span className="text-primary font-bold">3</span>
                                    </div>
                                    获取推荐
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* 推荐结果卡片列表 */}
                    <AnimatePresence>
                        {result && result.recommendations.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-5 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                                <div>
                                    <div className="text-xs text-emerald-100 font-medium mb-1">
                                        AI 辨证后一站式服务承接
                                    </div>
                                    <h3 className="font-bold text-lg">
                                        需要针对「{result.constitution}」做个性化调方或食疗评估？
                                    </h3>
                                    <p className="text-xs text-emerald-100 mt-1">
                                        一键将本次体质、症状与推荐方剂带入名医 AI 预问诊，免去重复输入
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            buildDoctorsConversionUrl({
                                                constitution: result.constitution,
                                                symptoms: result.normalizedSymptoms,
                                                context: `智能推荐方剂：${result.recommendations
                                                    .slice(0, 2)
                                                    .map((r) => r.prescriptionName)
                                                    .join('、')}`,
                                                source: 'recommend'
                                            })
                                        )
                                    }
                                    className="px-5 py-3 bg-white text-emerald-700 font-bold rounded-xl shadow hover:bg-emerald-50 transition flex items-center justify-center gap-2 flex-shrink-0 text-sm"
                                >
                                    <Stethoscope className="w-4 h-4" />
                                    带入结果咨询医师
                                </button>
                            </motion.div>
                        )}
                        {result && result.safetySummary?.hasWarnings && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                    result.safetySummary.blockedCount > 0
                                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                                        : 'bg-amber-50 border-amber-200 text-amber-900'
                                }`}
                            >
                                <div className="flex items-start gap-2.5 text-sm">
                                    <ShieldAlert className={`w-5 h-5 mt-0.5 flex-shrink-0 ${result.safetySummary.blockedCount > 0 ? 'text-rose-600' : 'text-amber-600'}`} />
                                    <div>
                                        <span className="font-bold">用药安全风控已介入：</span>
                                        {result.safetySummary.blockedCount > 0
                                            ? `检测到 ${result.safetySummary.blockedCount} 个方剂存在孕期/过敏绝对禁忌，已自动置底并隐藏参考用量；`
                                            : ''}
                                        {result.safetySummary.cautionCount > 0
                                            ? `另有 ${result.safetySummary.cautionCount} 个方剂需谨慎使用或遵医嘱调整。`
                                            : ''}
                                    </div>
                                </div>
                                {result.safetySummary.blockedCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setHideBlocked(!hideBlocked)}
                                        className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition flex-shrink-0"
                                    >
                                        {hideBlocked ? '显示全部结果' : '隐藏禁忌方剂'}
                                    </button>
                                )}
                            </motion.div>
                        )}

                        {result && result.recommendations
                            .filter((rec) => !(hideBlocked && rec.safetyAssessment?.blocked))
                            .map((rec, index) => (
                            rec.details && (
                                <motion.div
                                    key={rec.prescription || `${rec.prescriptionName}-${index}`}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className={`glass-card overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 group border ${
                                        rec.safetyAssessment?.blocked
                                            ? 'border-rose-300 bg-rose-50/20'
                                            : 'border-gray-100/50'
                                    }`}
                                >
                                    {/* 推荐卡片头部：排名、方剂名、来源、安全徽章、匹配分 */}
                                    <div className="bg-gradient-to-r from-primary/5 via-emerald-50/50 to-transparent p-6 border-b border-gray-100">
                                        <div className="flex justify-between items-start gap-3">
                                            <div className="flex items-start gap-4">
                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg text-white font-bold text-xl ${
                                                    rec.safetyAssessment?.blocked
                                                        ? 'bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-200'
                                                        : 'bg-gradient-to-br from-primary to-emerald-500 shadow-primary/20'
                                                }`}>
                                                    {rec.rank}
                                                </div>
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="text-2xl font-bold text-gray-800 group-hover:text-primary transition-colors">
                                                            {rec.prescriptionName}
                                                        </h3>
                                                        {rec.safetyAssessment?.riskLevel === 'contraindicated' ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                                                                <ShieldAlert className="w-3.5 h-3.5" />
                                                                禁忌拦截
                                                            </span>
                                                        ) : rec.safetyAssessment?.riskLevel === 'caution' ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                                                <AlertCircle className="w-3.5 h-3.5" />
                                                                需慎用
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                                                                <ShieldCheck className="w-3.5 h-3.5" />
                                                                未见常规禁忌
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-gray-500 mt-1">
                                                        {rec.details.category} · {rec.details.source}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="px-4 py-2 rounded-full bg-gradient-to-r from-primary to-emerald-500 text-white text-sm font-bold shadow-lg shadow-primary/20 flex-shrink-0">
                                                匹配度 {rec.score}%
                                            </div>
                                        </div>
                                    </div>

                                    {/* 推荐卡片内容：安全警示、理由、功效主治、组成、详情入口 */}
                                    <div className="p-6">
                                        {rec.safetyAssessment?.warnings?.length > 0 && (
                                            <div className={`mb-5 p-4 rounded-xl border space-y-2 ${
                                                rec.safetyAssessment.blocked
                                                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                                                    : 'bg-amber-50 border-amber-200 text-amber-900'
                                            }`}>
                                                <div className="text-sm font-bold flex items-center gap-1.5">
                                                    <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                                                    安全风险与人群禁忌提示
                                                </div>
                                                {rec.safetyAssessment.warnings.map((w, wIdx) => (
                                                    <div key={wIdx} className="text-xs leading-relaxed">
                                                        <span className="font-semibold">【{w.title}】</span>
                                                        {w.message}
                                                    </div>
                                                ))}
                                                {rec.safetyAssessment.blocked && (
                                                    <div className="text-xs font-bold text-rose-700 pt-1 border-t border-rose-200">
                                                        已为您隐藏该方剂具体推荐用量，严禁自行配药服用，如需调理请务必面诊执业中医师。
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* 推荐理由 */}
                                        <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-50 to-yellow-50/50 border border-amber-100">
                                            <h4 className="text-sm font-bold text-amber-700 mb-2 flex items-center gap-2">
                                                <CheckCircle2 className="w-4 h-4" />
                                                推荐理由
                                            </h4>
                                            <p className="text-sm text-amber-800/80 leading-relaxed">
                                                {rec.reason}
                                            </p>
                                        </div>

                                        <div className="grid md:grid-cols-2 gap-6">
                                            {/* 功效主治 */}
                                            <div className="space-y-3">
                                                <h4 className="font-bold text-gray-700 flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                                                    功效主治
                                                </h4>
                                                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                                                    <span className="font-medium text-primary">功效：</span>
                                                    {rec.details.functions}
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {rec.details.indications.slice(0, 6).map((ind, i) => (
                                                        <span key={i} className="px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                                                            {ind}
                                                        </span>
                                                    ))}
                                                    {rec.details.indications.length > 6 && (
                                                        <span className="px-2.5 py-1 bg-gray-100 text-gray-400 rounded-full text-xs">
                                                            +{rec.details.indications.length - 6}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* 方剂组成 */}
                                            <div className="space-y-3">
                                                <h4 className="font-bold text-gray-700 flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                                    方剂组成
                                                </h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {rec.details.composition.slice(0, 8).map((herb, i) => (
                                                        <div
                                                            key={i}
                                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm ${herb.role === '君药'
                                                                ? 'bg-primary/10 border border-primary/20'
                                                                : 'bg-white border border-gray-100'
                                                                }`}
                                                        >
                                                            <span className={`font-medium ${herb.role === '君药' ? 'text-primary' : 'text-gray-700'}`}>
                                                                {herb.herbName}
                                                            </span>
                                                            <span className="text-gray-400 text-xs">
                                                                {rec.safetyAssessment?.blocked ? '用量已隐' : herb.dosage}
                                                            </span>
                                                        </div>
                                                    ))}
                                                    {rec.details.composition.length > 8 && (
                                                        <div className="flex items-center px-3 py-1.5 bg-gray-50 rounded-lg text-xs text-gray-400">
                                                            +{rec.details.composition.length - 8} 味
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* 查看详情：打开 PrescriptionModal 展示完整方剂 */}
                                        <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
                                            <button
                                                onClick={() => setSelectedPrescription({
                                                    ...rec.details,
                                                    name: rec.prescriptionName,
                                                    safetyAssessment: rec.safetyAssessment
                                                })}
                                                className="px-4 py-2 rounded-lg bg-primary/5 text-primary hover:bg-primary hover:text-white text-sm font-medium flex items-center gap-2 transition-all duration-200"
                                            >
                                                查看完整方剂详情
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            )
                        ))}
                    </AnimatePresence>

                    {result && result.recommendations.length === 0 && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="glass-card p-12 text-center"
                        >
                            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                                <Search className="w-8 h-8 text-gray-300" />
                            </div>
                            <p className="text-gray-600 mb-2">
                                抱歉，暂未找到匹配您体质的方剂
                            </p>
                            <p className="text-sm text-gray-400 mb-5">
                                建议您咨询专业中医师获取个性化建议
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        buildDoctorsConversionUrl({
                                            constitution: result.constitution,
                                            symptoms: result.normalizedSymptoms,
                                            source: 'recommend'
                                        })
                                    )
                                }
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-bold shadow hover:shadow-lg transition"
                            >
                                <Stethoscope className="w-4 h-4" />
                                携带当前症状咨询医师
                            </button>
                        </motion.div>
                    )}
                </motion.div>
            </div>

            {/* 方剂详情弹窗 */}
            <AnimatePresence>
                {selectedPrescription && (
                    <PrescriptionModal
                        prescription={selectedPrescription}
                        onClose={() => setSelectedPrescription(null)}
                    />
                )}
            </AnimatePresence>

            {/* 推荐结果总览弹窗 */}
            <RecommendationModal
                isOpen={showResultModal}
                onClose={() => setShowResultModal(false)}
                result={result}
                onViewPrescription={(prescription) => {
                    setSelectedPrescription(prescription);
                }}
            />
        </div>
    );
};

export default Recommendation;
