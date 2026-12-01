import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search, Loader2, AlertCircle, CheckCircle2, ChevronRight, ChevronLeft,
    Sparkles, List, Tags, Stethoscope, ClipboardList, ShieldAlert, ShieldCheck,
    ScrollText, ScanLine, Network, Edit3, ArrowRight, FileCheck2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import ConstitutionQuestionnaire from '../components/ConstitutionQuestionnaire';
import PrescriptionModal from '../components/PrescriptionModal';
import RecommendationModal from '../components/RecommendationModal';
import SymptomSelector from '../components/SymptomSelector';
import { buildDoctorsConversionUrl } from '../utils/conversion';

const CHRONIC_OPTIONS = ['高血压', '心脏病', '糖尿病', '肝肾功能不全', '胃溃疡'];

// 白话直白的体质说明，确保访客一眼看懂自己属于哪一种
const CONSTITUTIONS = [
    { name: '平和质', emoji: '☯️', plain: '精力充足 · 睡眠饮食俱佳' },
    { name: '气虚质', emoji: '💨', plain: '容易疲乏 · 气短爱出虚汗' },
    { name: '阳虚质', emoji: '❄️', plain: '手脚冰凉 · 畏寒喜热饮' },
    { name: '阴虚质', emoji: '🔥', plain: '口干咽燥 · 手心热易失眠' },
    { name: '痰湿质', emoji: '💧', plain: '体胖困重 · 腹部松软痰多' },
    { name: '湿热质', emoji: '🌡️', plain: '面油长痘 · 口苦大便黏滞' },
    { name: '血瘀质', emoji: '🩸', plain: '肤色偏暗 · 易瘀斑肩颈痛' },
    { name: '血虚质', emoji: '🌺', plain: '面唇色淡 · 头晕心悸眼干' },
    { name: '气郁质', emoji: '🌿', plain: '敏感爱叹气 · 胸胁易胀闷' },
    { name: '特禀质', emoji: '🌸', plain: '换季喷嚏 · 易药食皮肤过敏' }
];

const TEXT_SYMPTOM_PRESETS = [
    '失眠多梦，口干咽燥，夜间心烦',
    '畏寒怕冷，手脚冰凉，腰膝酸软',
    '神疲乏力，气短懒言，饭后腹胀',
    '口苦口黏，面部出油易长痘，胸闷'
];

/**
 * Recommendation - 智能辨证推荐馆（清晰三步引导工作台 + 实时辨证摘要单）
 *
 * 设计理念：
 * - 单一焦点：把“定体质 → 选症状 → 护安全出方”拆成清晰的三步主舞台，每次只专注一件事
 * - 自然动线：主舞台步进向导 + 右侧始终可见的「实时辨证单」，不用回头寻找按钮
 * - 通俗易懂：体质与安全红线均用白话副标题说明，并提供“AI望舌/60题问卷”明确分流
 */
const Recommendation = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();

    const stageRef = useRef(null);

    // 当前聚焦步骤：1 定体质 | 2 选症状 | 3 核对禁忌并出方
    const [activeStep, setActiveStep] = useState(1);
    const [showQuestionnaire, setShowQuestionnaire] = useState(false);

    const [formData, setFormData] = useState({
        constitution: '',
        symptoms: ''
    });
    const [selectedSymptomTags, setSelectedSymptomTags] = useState([]);
    const [symptomInputMode, setSymptomInputMode] = useState('tags');

    const [safetyProfile, setSafetyProfile] = useState({
        isPregnant: false,
        isLactating: false,
        chronicConditions: [],
        allergies: ''
    });

    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [showResultModal, setShowResultModal] = useState(false);
    const [hideBlocked, setHideBlocked] = useState(false);

    // 处理外部链接带入（如首页快速自查或 AI 望舌跳转）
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
            if (paramConstitution && paramSymptoms) {
                setActiveStep(3);
            } else if (paramConstitution) {
                setActiveStep(2);
            }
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

    const currentSymptomList = useMemo(() => {
        if (symptomInputMode === 'tags') return selectedSymptomTags;
        return formData.symptoms
            .split(/[,，、\s]+/)
            .map((s) => s.trim())
            .filter(Boolean);
    }, [symptomInputMode, selectedSymptomTags, formData.symptoms]);

    const activeSafetyLabels = useMemo(() => {
        const labels = [];
        if (safetyProfile.isPregnant) labels.push('孕期');
        if (safetyProfile.isLactating) labels.push('哺乳期');
        safetyProfile.chronicConditions.forEach((c) => labels.push(c));
        if (safetyProfile.allergies.trim()) labels.push(`过敏:${safetyProfile.allergies.trim()}`);
        return labels;
    }, [safetyProfile]);

    const selectedConstitutionObj = useMemo(
        () => CONSTITUTIONS.find((c) => c.name === formData.constitution) || null,
        [formData.constitution]
    );

    const handleConstitutionDetected = (constitution) => {
        setFormData((prev) => ({ ...prev, constitution }));
        setShowQuestionnaire(false);
        setActiveStep(2);
    };

    const goToStep = (step) => {
        setShowQuestionnaire(false);
        setResult(null);
        setError(null);
        setActiveStep(step);
    };

    const runRecommend = async () => {
        if (!formData.constitution) {
            setError('请先在第 1 步确定您的体质类型');
            setActiveStep(1);
            return;
        }

        setLoading(true);
        setError(null);
        setShowQuestionnaire(false);
        setResult(null);

        try {
            const response = await api.post('/recommend', {
                constitution: formData.constitution,
                symptoms: currentSymptomList,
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
                try {
                    localStorage.setItem('tcm_latest_recommend_report', JSON.stringify({
                        constitution: formData.constitution,
                        normalizedSymptoms: currentSymptomList,
                        safetyProfile,
                        safetySummary: response.data.data?.safetySummary,
                        recommendations: (response.data.data?.recommendations || []).slice(0, 3),
                        generatedAt: new Date().toISOString()
                    }));
                } catch {
                    // ignore storage errors
                }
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

    return (
        <div className="min-h-screen pb-20">
            {/* 顶部统一新中式横幅 + 清晰大号 3 步向导导航 */}
            <div className="apothecary-header py-9 mb-8">
                <div className="container max-w-6xl mx-auto">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-semibold tracking-wider mb-2 border border-[#C49152]/30">
                                <Stethoscope className="w-3.5 h-3.5 text-[#9B6C33]" />
                                AI 辨证中心 · TransE 知识图谱 + 用药风控
                            </span>
                            <h1 className="text-3xl md:text-4xl font-bold text-[#234F2D]">智能辨证开方</h1>
                            <p className="text-[#5A655D] text-sm mt-1">
                                只需按顺完成 3 步，系统自动为您匹配经典方剂并筛查用药禁忌
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => navigate('/tongue')}
                                className="px-4 py-2 rounded-xl bg-white border border-[#C49152]/40 text-[#9B6C33] text-xs font-bold hover:bg-[#FAF7F0] transition flex items-center gap-1.5 shadow-sm"
                            >
                                <ScanLine className="w-4 h-4" />
                                不懂体质？AI 望舌测一测
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setResult(null);
                                    setShowQuestionnaire(true);
                                }}
                                className="px-4 py-2 rounded-xl bg-[#234F2D] text-white text-xs font-bold hover:bg-[#3E7249] transition flex items-center gap-1.5 shadow-sm"
                            >
                                <ClipboardList className="w-4 h-4 text-[#E6C79C]" />
                                60 题国标测评
                            </button>
                        </div>
                    </div>

                    {/* 清晰可点击的三步导航条 */}
                    {!result && (
                        <div className="mt-6 grid grid-cols-3 gap-3">
                            {[
                                { step: 1, title: '1. 定体质', desc: formData.constitution || '选择或自测体质' },
                                { step: 2, title: '2. 选症状', desc: currentSymptomList.length > 0 ? `已选 ${currentSymptomList.length} 项不适` : '挑症状或直接跳过' },
                                { step: 3, title: '3. 查禁忌并出方', desc: activeSafetyLabels.length > 0 ? `已设 ${activeSafetyLabels.length} 项禁忌` : '确认安全红线' }
                            ].map((item) => {
                                const isCurrent = !showQuestionnaire && activeStep === item.step;
                                const isDone =
                                    (item.step === 1 && Boolean(formData.constitution)) ||
                                    (item.step === 2 && currentSymptomList.length > 0);
                                return (
                                    <button
                                        key={item.step}
                                        type="button"
                                        onClick={() => goToStep(item.step)}
                                        className={`px-4 py-3 rounded-2xl border text-left transition flex items-center gap-3 ${
                                            isCurrent
                                                ? 'bg-[#234F2D] text-white border-[#234F2D] shadow-lg'
                                                : isDone
                                                    ? 'bg-white text-[#234F2D] border-[#C49152]/50 shadow-sm'
                                                    : 'bg-white/75 text-[#5A655D] border-[#234F2D]/12 hover:bg-white'
                                        }`}
                                    >
                                        <span
                                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                                                isCurrent
                                                    ? 'bg-[#E6C79C] text-[#17351D]'
                                                    : isDone
                                                        ? 'bg-[#234F2D] text-white'
                                                        : 'bg-[#234F2D]/10 text-[#234F2D]'
                                            }`}
                                        >
                                            {isDone && !isCurrent ? '✓' : item.step}
                                        </span>
                                        <div className="min-w-0">
                                            <div className={`text-xs sm:text-sm font-bold truncate ${isCurrent ? 'text-white' : 'text-[#234F2D]'}`}>
                                                {item.title}
                                            </div>
                                            <div className={`text-[11px] truncate ${isCurrent ? 'text-[#E6C79C]' : 'text-[#5A655D]'}`}>
                                                {item.desc}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* ================= 主内容区 ================= */}
            <div ref={stageRef} className="container max-w-6xl mx-auto px-4">
                {result ? (
                    /* 出方完成态：全宽干净结果展示 */
                    <div className="space-y-6">
                        <div className="rounded-3xl bg-gradient-to-r from-[#17351D] via-[#234F2D] to-[#2E6238] p-6 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div>
                                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6C79C] mb-1">
                                    <Sparkles className="w-4 h-4" />
                                    辨证分析完成 · 共匹配 {result.recommendations?.length || 0} 首方剂
                                </div>
                                <h2 className="text-2xl font-bold !text-white">
                                    「{result.constitution}」个性化推荐方案
                                </h2>
                                {result.normalizedSymptoms?.length > 0 && (
                                    <p className="text-xs text-white/80 mt-1">
                                        结合症状：{result.normalizedSymptoms.join('、')}
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-2.5 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => goToStep(1)}
                                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 transition"
                                >
                                    <Edit3 className="w-4 h-4" />
                                    修改条件重测
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate(`/report?constitution=${encodeURIComponent(result.constitution)}`)}
                                    className="px-4 py-2.5 bg-[#E6C79C] text-[#17351D] font-bold rounded-xl shadow hover:bg-[#f0d8b6] transition flex items-center gap-1.5 text-xs sm:text-sm"
                                >
                                    <ScrollText className="w-4 h-4" />
                                    导出调养卷轴
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            buildDoctorsConversionUrl({
                                                constitution: result.constitution,
                                                symptoms: result.normalizedSymptoms,
                                                context: `智能推荐方剂：${(result.recommendations || [])
                                                    .slice(0, 2)
                                                    .map((r) => r.prescriptionName)
                                                    .join('、')}`,
                                                source: 'recommend'
                                            })
                                        )
                                    }
                                    className="px-4 py-2.5 bg-white text-[#234F2D] font-bold rounded-xl shadow hover:bg-[#FAF7F0] transition flex items-center gap-1.5 text-xs sm:text-sm"
                                >
                                    <Stethoscope className="w-4 h-4" />
                                    带入结果问名医
                                </button>
                            </div>
                        </div>

                        {result.safetySummary?.hasWarnings && (
                            <div
                                className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                    result.safetySummary.blockedCount > 0
                                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                                        : 'bg-amber-50 border-amber-200 text-amber-900'
                                }`}
                            >
                                <div className="flex items-start gap-2.5 text-sm">
                                    <ShieldAlert className={`w-5 h-5 mt-0.5 flex-shrink-0 ${result.safetySummary.blockedCount > 0 ? 'text-rose-600' : 'text-amber-600'}`} />
                                    <div>
                                        <span className="font-bold">安全风控已拦截提示：</span>
                                        {result.safetySummary.blockedCount > 0
                                            ? `已置底并隐藏 ${result.safetySummary.blockedCount} 个含孕期/过敏禁忌方剂的用量；`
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
                                        className="px-3.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 transition flex-shrink-0"
                                    >
                                        {hideBlocked ? '显示全部结果' : '隐藏禁忌方剂'}
                                    </button>
                                )}
                            </div>
                        )}

                        {result.recommendations.length > 0 ? (
                            <div className="grid md:grid-cols-2 gap-6">
                                {result.recommendations
                                    .filter((rec) => !(hideBlocked && rec.safetyAssessment?.blocked))
                                    .map((rec, index) =>
                                        rec.details && (
                                            <motion.div
                                                key={rec.prescription || `${rec.prescriptionName}-${index}`}
                                                initial={{ opacity: 0, y: 12 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: index * 0.06 }}
                                                className={`glass-card overflow-hidden border flex flex-col justify-between ${
                                                    rec.safetyAssessment?.blocked
                                                        ? 'border-rose-300 bg-rose-50/20'
                                                        : 'border-[#234F2D]/12'
                                                }`}
                                            >
                                                <div>
                                                    <div className="bg-[#FAF7F0] p-5 border-b border-gray-100 flex items-start justify-between gap-3">
                                                        <div className="flex items-start gap-3">
                                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0 ${
                                                                rec.safetyAssessment?.blocked ? 'bg-rose-600' : 'bg-[#234F2D]'
                                                            }`}>
                                                                {rec.rank}
                                                            </div>
                                                            <div>
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <h3 className="text-xl font-bold text-[#1B241E]">{rec.prescriptionName}</h3>
                                                                    {rec.safetyAssessment?.riskLevel === 'contraindicated' ? (
                                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">禁忌拦截</span>
                                                                    ) : rec.safetyAssessment?.riskLevel === 'caution' ? (
                                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">需慎用</span>
                                                                    ) : (
                                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700">常规安全</span>
                                                                    )}
                                                                </div>
                                                                <div className="text-xs text-[#5A655D] mt-0.5">
                                                                    {rec.details.category} · {rec.details.source}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <span className="px-3 py-1 rounded-full bg-[#234F2D] text-[#E6C79C] text-xs font-bold flex-shrink-0">
                                                            {rec.score}% 匹配
                                                        </span>
                                                    </div>

                                                    <div className="p-5 space-y-3.5 text-xs">
                                                        {rec.safetyAssessment?.warnings?.length > 0 && (
                                                            <div className={`p-3 rounded-xl border space-y-1 ${
                                                                rec.safetyAssessment.blocked
                                                                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                                                                    : 'bg-amber-50 border-amber-200 text-amber-900'
                                                            }`}>
                                                                {rec.safetyAssessment.warnings.map((w, wIdx) => (
                                                                    <div key={wIdx}>
                                                                        <strong>【{w.title}】</strong>{w.message}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}

                                                        <div className="p-3 rounded-xl bg-[#FAF7F0] text-[#1B241E] leading-relaxed">
                                                            <strong className="text-[#9B6C33]">推荐理由：</strong>
                                                            {rec.reason}
                                                        </div>

                                                        <div>
                                                            <span className="font-bold text-[#234F2D]">功效主治：</span>
                                                            <span className="text-[#5A655D]">{rec.details.functions}</span>
                                                        </div>

                                                        <div className="flex flex-wrap gap-1.5">
                                                            {(rec.details.composition || []).slice(0, 7).map((herb, i) => (
                                                                <span
                                                                    key={i}
                                                                    className="px-2 py-1 rounded-lg bg-white border border-[#234F2D]/12 text-[11px] text-[#1B241E]"
                                                                >
                                                                    {herb.herbName}{' '}
                                                                    <span className="opacity-60">
                                                                        {rec.safetyAssessment?.blocked ? '隐量' : herb.dosage}
                                                                    </span>
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="px-5 py-3.5 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/knowledge-graph?node=${encodeURIComponent(rec.prescriptionName)}`)}
                                                        className="text-xs font-semibold text-[#234F2D] hover:underline flex items-center gap-1"
                                                    >
                                                        <Network className="w-3.5 h-3.5 text-[#C49152]" />
                                                        知识图谱看关系
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedPrescription({
                                                                ...rec.details,
                                                                name: rec.prescriptionName,
                                                                safetyAssessment: rec.safetyAssessment
                                                            })
                                                        }
                                                        className="px-4 py-2 rounded-xl bg-[#234F2D] text-white text-xs font-bold hover:bg-[#3E7249] transition flex items-center gap-1"
                                                    >
                                                        方剂详情
                                                        <ChevronRight className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        )
                                    )}
                            </div>
                        ) : (
                            <div className="glass-card p-10 text-center space-y-4">
                                <Search className="w-10 h-10 mx-auto text-[#C49152]" />
                                <p className="text-sm text-[#5A655D]">暂未匹配到高分方剂，建议调整条件或咨询专业医师</p>
                                <button
                                    type="button"
                                    onClick={() => goToStep(2)}
                                    className="px-5 py-2.5 rounded-xl bg-[#234F2D] text-white text-xs font-bold"
                                >
                                    返回调整症状
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    /* 向导录入态：左侧主步骤焦点舞台（8栏） + 右侧实时辨证小笺（4栏） */
                    <div className="grid lg:grid-cols-12 gap-6 items-start">
                        {/* 左侧 8 栏：当前只专注展示 1 个步骤，极简干净 */}
                        <div className="lg:col-span-8">
                            {showQuestionnaire ? (
                                <div className="glass-card p-6 border border-[#234F2D]/15 shadow-lg">
                                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                                        <h2 className="text-lg font-bold text-[#234F2D] flex items-center gap-2">
                                            <ClipboardList className="w-5 h-5 text-[#C49152]" />
                                            60 题国标体质自测问卷
                                        </h2>
                                        <button
                                            type="button"
                                            onClick={() => setShowQuestionnaire(false)}
                                            className="px-3 py-1.5 rounded-lg bg-[#FAF7F0] text-xs font-semibold text-[#5A655D] hover:text-[#234F2D]"
                                        >
                                            返回手动选型
                                        </button>
                                    </div>
                                    <ConstitutionQuestionnaire onConstitutionDetected={handleConstitutionDetected} />
                                </div>
                            ) : (
                                <AnimatePresence mode="wait">
                                    {/* ---------------- STEP 1：确定体质 ---------------- */}
                                    {activeStep === 1 && (
                                        <motion.div
                                            key="step-1"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="glass-card p-6 sm:p-8 border border-[#234F2D]/12 space-y-6"
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                                                <div>
                                                    <span className="text-xs font-bold text-[#9B6C33]">STEP 1 / 3</span>
                                                    <h2 className="text-2xl font-bold text-[#234F2D] mt-0.5">
                                                        请先确定您的体质类型
                                                    </h2>
                                                    <p className="text-xs text-[#5A655D] mt-1">
                                                        不知道自己是什么体质？优先点击下方大卡片测一测，系统会自动算出并为您填好
                                                    </p>
                                                </div>
                                            </div>

                                            {/* 醒目双入口：60 题国标测试获得体质 & AI 望舌判体质 */}
                                            <div className="grid md:grid-cols-12 gap-3.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setResult(null);
                                                        setShowQuestionnaire(true);
                                                    }}
                                                    className="md:col-span-7 p-5 rounded-2xl bg-gradient-to-br from-[#17351D] via-[#234F2D] to-[#2F633A] text-white border-2 border-[#E6C79C]/80 text-left shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition group flex flex-col justify-between gap-3"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6C79C] text-[#17351D] text-[11px] font-extrabold">
                                                            ✨ 不确定体质 · 推荐自测
                                                        </span>
                                                        <ClipboardList className="w-6 h-6 text-[#E6C79C] opacity-85 flex-shrink-0" />
                                                    </div>
                                                    <div>
                                                        <div className="text-lg sm:text-xl font-bold !text-white">
                                                            做 60 题《中医体质》国标测评
                                                        </div>
                                                        <p className="text-xs text-white/85 mt-1 leading-relaxed">
                                                            依据中华中医药学会标准问卷，测完自动得出主导体质、九维雷达图并回填进入下一步
                                                        </p>
                                                    </div>
                                                    <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#FDE68A] group-hover:translate-x-1 transition-transform">
                                                        <span>立即开始测试，获取我的体质</span>
                                                        <ArrowRight className="w-4 h-4" />
                                                    </div>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => navigate('/tongue')}
                                                    className="md:col-span-5 p-5 rounded-2xl bg-[#FAF7F0] border-2 border-[#C49152]/65 hover:border-[#C49152] text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 transition group flex flex-col justify-between gap-3"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C49152]/20 text-[#9B6C33] text-[11px] font-extrabold">
                                                            ⚡ 嫌答题久 · 3 秒自查
                                                        </span>
                                                        <ScanLine className="w-6 h-6 text-[#9B6C33] flex-shrink-0" />
                                                    </div>
                                                    <div>
                                                        <div className="text-lg font-bold text-[#234F2D]">
                                                            AI 望舌辨体质
                                                        </div>
                                                        <p className="text-xs text-[#5A655D] mt-1 leading-relaxed">
                                                            拍张舌照或对比经典舌象标本，快速识别您的体质倾向
                                                        </p>
                                                    </div>
                                                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#9B6C33] group-hover:translate-x-1 transition-transform">
                                                        <span>去望舌馆识别体质</span>
                                                        <ArrowRight className="w-3.5 h-3.5" />
                                                    </div>
                                                </button>
                                            </div>

                                            <div className="relative flex items-center py-1">
                                                <div className="flex-grow border-t border-[#234F2D]/15" />
                                                <span className="flex-shrink mx-3 text-xs font-bold text-[#5A655D]">
                                                    或者 · 我已清楚自己体质，直接点选下方 1 项
                                                </span>
                                                <div className="flex-grow border-t border-[#234F2D]/15" />
                                            </div>

                                            <div className="grid sm:grid-cols-2 gap-3">
                                                {CONSTITUTIONS.map((c) => {
                                                    const active = formData.constitution === c.name;
                                                    return (
                                                        <button
                                                            key={c.name}
                                                            type="button"
                                                            onClick={() => setFormData((p) => ({ ...p, constitution: c.name }))}
                                                            className={`p-4 rounded-2xl border-2 text-left transition flex items-center gap-3.5 ${
                                                                active
                                                                    ? 'bg-gradient-to-r from-[#17351D] to-[#234F2D] text-white border-[#C49152] shadow-lg'
                                                                    : 'bg-white text-[#1B241E] border-[#234F2D]/10 hover:border-[#234F2D]/40 hover:bg-[#FAF7F0]'
                                                            }`}
                                                        >
                                                            <span className="text-2xl flex-shrink-0">{c.emoji}</span>
                                                            <div className="min-w-0 flex-1">
                                                                <div className={`text-base font-bold ${active ? 'text-white' : 'text-[#234F2D]'}`}>
                                                                    {c.name}
                                                                </div>
                                                                <div className={`text-xs mt-0.5 ${active ? 'text-[#E6C79C]' : 'text-[#5A655D]'}`}>
                                                                    {c.plain}
                                                                </div>
                                                            </div>
                                                            {active && <CheckCircle2 className="w-5 h-5 text-[#E6C79C] flex-shrink-0" />}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                                                <span className="text-xs text-[#5A655D]">
                                                    {selectedConstitutionObj
                                                        ? `已选【${selectedConstitutionObj.name}】— ${selectedConstitutionObj.plain}`
                                                        : '提示：选择一种体质后即可进入第 2 步'}
                                                </span>
                                                <button
                                                    type="button"
                                                    disabled={!formData.constitution}
                                                    onClick={() => setActiveStep(2)}
                                                    className="px-6 py-3 rounded-xl bg-[#234F2D] text-white font-bold text-sm hover:bg-[#3E7249] disabled:opacity-45 transition flex items-center gap-1.5 shadow"
                                                >
                                                    下一步：选择不适症状
                                                    <ArrowRight className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* ---------------- STEP 2：选症状 ---------------- */}
                                    {activeStep === 2 && (
                                        <motion.div
                                            key="step-2"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="glass-card p-6 sm:p-8 border border-[#234F2D]/12 space-y-6"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                                                <div>
                                                    <span className="text-xs font-bold text-[#9B6C33]">STEP 2 / 3</span>
                                                    <h2 className="text-2xl font-bold text-[#234F2D] mt-0.5">
                                                        最近有什么具体不适？（可多选或跳过）
                                                    </h2>
                                                    <p className="text-xs text-[#5A655D] mt-1">
                                                        补充 1～3 项明显症状能让方剂排序更贴合当前状态
                                                    </p>
                                                </div>

                                                <div className="flex bg-[#FAF7F0] rounded-xl p-1 border border-[#234F2D]/12">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSymptomInputMode('tags')}
                                                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                                                            symptomInputMode === 'tags'
                                                                ? 'bg-[#234F2D] text-white'
                                                                : 'text-[#5A655D] hover:text-[#234F2D]'
                                                        }`}
                                                    >
                                                        <Tags className="w-3.5 h-3.5" />
                                                        标签点选
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSymptomInputMode('text')}
                                                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                                                            symptomInputMode === 'text'
                                                                ? 'bg-[#234F2D] text-white'
                                                                : 'text-[#5A655D] hover:text-[#234F2D]'
                                                        }`}
                                                    >
                                                        <List className="w-3.5 h-3.5" />
                                                        手写症状
                                                    </button>
                                                </div>
                                            </div>

                                            {symptomInputMode === 'tags' ? (
                                                <SymptomSelector
                                                    selectedSymptoms={selectedSymptomTags}
                                                    onSymptomsChange={setSelectedSymptomTags}
                                                />
                                            ) : (
                                                <div className="space-y-4">
                                                    <textarea
                                                        value={formData.symptoms}
                                                        onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                                                        placeholder="例如：最近总是失眠多梦、口干咽燥，午后乏力..."
                                                        rows={4}
                                                        className="w-full p-4 rounded-2xl border border-[#234F2D]/18 focus:ring-2 focus:ring-[#234F2D]/20 focus:border-[#234F2D] outline-none resize-none bg-white text-sm"
                                                    />
                                                    <div>
                                                        <div className="text-xs font-semibold text-[#9B6C33] mb-2">
                                                            常见搭配示例（点击直接填入）：
                                                        </div>
                                                        <div className="flex flex-wrap gap-2">
                                                            {TEXT_SYMPTOM_PRESETS.map((sample) => (
                                                                <button
                                                                    key={sample}
                                                                    type="button"
                                                                    onClick={() => setFormData((p) => ({ ...p, symptoms: sample }))}
                                                                    className="px-3 py-1.5 rounded-xl bg-[#FAF7F0] hover:bg-[#234F2D] hover:text-white border border-[#234F2D]/12 text-xs text-[#5A655D] transition"
                                                                >
                                                                    {sample}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveStep(1)}
                                                    className="px-4 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#234F2D]/15 text-[#234F2D] text-xs font-bold hover:bg-white transition flex items-center gap-1"
                                                >
                                                    <ChevronLeft className="w-4 h-4" />
                                                    上一步：改体质
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setActiveStep(3)}
                                                    className="px-6 py-3 rounded-xl bg-[#234F2D] text-white font-bold text-sm hover:bg-[#3E7249] transition flex items-center gap-1.5 shadow"
                                                >
                                                    下一步：确认安全禁忌并出方
                                                    <ArrowRight className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* ---------------- STEP 3：安全核对并出方 ---------------- */}
                                    {activeStep === 3 && (
                                        <motion.div
                                            key="step-3"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="glass-card p-6 sm:p-8 border border-[#234F2D]/12 space-y-6"
                                        >
                                            <div className="pb-4 border-b border-gray-100">
                                                <span className="text-xs font-bold text-[#9B6C33]">STEP 3 / 3</span>
                                                <h2 className="text-2xl font-bold text-[#234F2D] mt-0.5">
                                                    用药安全筛查与出方确认
                                                </h2>
                                                <p className="text-xs text-[#5A655D] mt-1">
                                                    若无以下特殊情况，直接点击下方“立即出方推荐”即可
                                                </p>
                                            </div>

                                            <div className="space-y-4">
                                                <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-[#C49152]/30 space-y-3">
                                                    <div className="text-sm font-bold text-[#234F2D] flex items-center gap-1.5">
                                                        <ShieldAlert className="w-4 h-4 text-[#9B6C33]" />
                                                        特殊生理期与慢病状态（可多选，没有请跳过）
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSafetyProfile((p) => ({ ...p, isPregnant: !p.isPregnant }))}
                                                            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                                                                safetyProfile.isPregnant
                                                                    ? 'bg-rose-600 text-white border-rose-600 shadow'
                                                                    : 'bg-white text-[#1B241E] border-gray-200 hover:border-rose-300'
                                                            }`}
                                                        >
                                                            🤰 处于孕期
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSafetyProfile((p) => ({ ...p, isLactating: !p.isLactating }))}
                                                            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                                                                safetyProfile.isLactating
                                                                    ? 'bg-amber-600 text-white border-amber-600 shadow'
                                                                    : 'bg-white text-[#1B241E] border-gray-200 hover:border-amber-300'
                                                            }`}
                                                        >
                                                            🤱 处于哺乳期
                                                        </button>
                                                        {CHRONIC_OPTIONS.map((cond) => {
                                                            const active = safetyProfile.chronicConditions.includes(cond);
                                                            return (
                                                                <button
                                                                    key={cond}
                                                                    type="button"
                                                                    onClick={() => toggleSafetyChronic(cond)}
                                                                    className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                                                                        active
                                                                            ? 'bg-[#234F2D] text-white border-[#234F2D] shadow'
                                                                            : 'bg-white text-[#1B241E] border-gray-200 hover:border-[#234F2D]/40'
                                                                    }`}
                                                                >
                                                                    {cond}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-[#234F2D] mb-2">
                                                        已知过敏药物 / 中药材（没有可留空）
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={safetyProfile.allergies}
                                                        onChange={(e) => setSafetyProfile((p) => ({ ...p, allergies: e.target.value }))}
                                                        placeholder="例如：附子、川芎、花粉（多个请用逗号分隔）"
                                                        className="w-full px-4 py-3 rounded-xl border border-[#234F2D]/18 bg-white text-sm outline-none focus:ring-2 focus:ring-[#234F2D]/20"
                                                    />
                                                </div>
                                            </div>

                                            {error && (
                                                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                                                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                                    <span>{error}</span>
                                                </div>
                                            )}

                                            <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveStep(2)}
                                                    className="px-4 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#234F2D]/15 text-[#234F2D] text-xs font-bold hover:bg-white transition flex items-center gap-1"
                                                >
                                                    <ChevronLeft className="w-4 h-4" />
                                                    上一步：改症状
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={loading || !formData.constitution}
                                                    onClick={runRecommend}
                                                    className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-[#17351D] via-[#234F2D] to-[#31643C] text-white font-bold text-base shadow-xl hover:-translate-y-0.5 transition flex items-center gap-2 disabled:opacity-50"
                                                >
                                                    {loading ? (
                                                        <>
                                                            <Loader2 className="w-5 h-5 animate-spin text-[#E6C79C]" />
                                                            <span>正在辨证匹配...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Sparkles className="w-5 h-5 text-[#E6C79C]" />
                                                            <span>开始智能辨证出方</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            )}
                        </div>

                        {/* 右侧 4 栏：始终清晰的实时「四诊辨证单」（一目了然进度与当前已选内容） */}
                        <div className="lg:col-span-4">
                            <div className="glass-card p-6 border border-[#C49152]/35 bg-white sticky top-24 space-y-5 shadow-lg">
                                <div className="flex items-center justify-between pb-3 border-b border-[#234F2D]/12">
                                    <div className="flex items-center gap-2">
                                        <FileCheck2 className="w-5 h-5 text-[#9B6C33]" />
                                        <h3 className="font-bold text-base text-[#234F2D]">我的辨证信息单</h3>
                                    </div>
                                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FAF7F0] text-[#9B6C33] border border-[#C49152]/30">
                                        实时同步
                                    </span>
                                </div>

                                <div className="space-y-4 text-xs">
                                    {/* 已定体质 */}
                                    <div className="p-3.5 rounded-2xl bg-[#FAF7F0] border border-[#234F2D]/10">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-[#5A655D] font-semibold">① 当前体质</span>
                                            <button
                                                type="button"
                                                onClick={() => goToStep(1)}
                                                className="text-[#234F2D] font-bold hover:underline"
                                            >
                                                修改
                                            </button>
                                        </div>
                                        {selectedConstitutionObj ? (
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-xl">{selectedConstitutionObj.emoji}</span>
                                                <div>
                                                    <div className="text-sm font-bold text-[#234F2D]">{selectedConstitutionObj.name}</div>
                                                    <div className="text-[11px] text-[#5A655D]">{selectedConstitutionObj.plain}</div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-2 py-1">
                                                <div className="text-gray-400">尚未选择（不知道可先做测评）</div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setResult(null);
                                                        setShowQuestionnaire(true);
                                                    }}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#234F2D] text-white text-[11px] font-bold hover:bg-[#3E7249] transition"
                                                >
                                                    <ClipboardList className="w-3 h-3 text-[#E6C79C]" />
                                                    做 60 题测出体质 →
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* 已添症状 */}
                                    <div className="p-3.5 rounded-2xl bg-[#FAF7F0] border border-[#234F2D]/10">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-[#5A655D] font-semibold">② 主诉症状</span>
                                            <button
                                                type="button"
                                                onClick={() => goToStep(2)}
                                                className="text-[#234F2D] font-bold hover:underline"
                                            >
                                                去选症状
                                            </button>
                                        </div>
                                        {currentSymptomList.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {currentSymptomList.map((s) => (
                                                    <span key={s} className="px-2 py-0.5 rounded-full bg-[#234F2D] text-white text-[11px] font-medium">
                                                        {s}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-gray-400">未添加症状（选填，不填也可直接出方）</div>
                                        )}
                                    </div>

                                    {/* 禁忌风控 */}
                                    <div className="p-3.5 rounded-2xl bg-[#FAF7F0] border border-[#234F2D]/10">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-[#5A655D] font-semibold">③ 安全红线</span>
                                            <button
                                                type="button"
                                                onClick={() => goToStep(3)}
                                                className="text-[#234F2D] font-bold hover:underline"
                                            >
                                                设置
                                            </button>
                                        </div>
                                        {activeSafetyLabels.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {activeSafetyLabels.map((lbl) => (
                                                    <span key={lbl} className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                                                        {lbl}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-emerald-700 font-medium flex items-center gap-1">
                                                <ShieldCheck className="w-3.5 h-3.5" />
                                                常规安全校验已开启
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    disabled={loading || !formData.constitution}
                                    onClick={runRecommend}
                                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#17351D] to-[#234F2D] text-white font-bold text-sm shadow-md hover:shadow-lg disabled:bg-gray-200 disabled:from-gray-200 disabled:to-gray-200 disabled:text-gray-400 disabled:shadow-none transition flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin text-[#E6C79C]" />
                                            <span>辨证推理中...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-4 h-4 text-[#E6C79C]" />
                                            <span>{formData.constitution ? '立即智能辨证出方' : '请先完成第 1 步定体质'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <AnimatePresence>
                {selectedPrescription && (
                    <PrescriptionModal
                        prescription={selectedPrescription}
                        onClose={() => setSelectedPrescription(null)}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showResultModal && result && (
                    <RecommendationModal
                        result={result}
                        onClose={() => setShowResultModal(false)}
                        onSelectPrescription={(p) => {
                            setShowResultModal(false);
                            setSelectedPrescription(p);
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default Recommendation;
