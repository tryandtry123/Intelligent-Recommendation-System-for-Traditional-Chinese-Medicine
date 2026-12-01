import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ScrollText, Printer, Image as ImageIcon, ShieldAlert, Sparkles,
    ScanLine, Utensils, Activity, BookOpen, Calendar, Eye, X, CheckCircle2,
    Stethoscope, Download
} from 'lucide-react';
import api, { graphAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import PrescriptionModal from '../components/PrescriptionModal';
import RecipeModal from '../components/RecipeModal';
import { renderHealthScrollPng } from '../utils/reportExporter';
import { buildDoctorsConversionUrl } from '../utils/conversion';
import './HealthReport.css';

const CONSTITUTION_LIST = [
    '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
    '湿热质', '血瘀质', '血虚质', '气郁质', '特禀质'
];

const RADAR_NINE_ORDER = [
    '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
    '湿热质', '血瘀质', '气郁质', '特禀质'
];

const safeReadStorage = (key) => {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

/**
 * 构建用于卷轴展示的九种体质条形与雷达分布
 * - 若有 60 题国标评估实测分则严格展示实测分
 * - 否则按当前主导体质与兼夹倾向生成示意图并显式标注
 */
const buildNineScores = (assessmentReport, activeConstitution, secondaryConstitution) => {
    if (assessmentReport?.scores && Array.isArray(assessmentReport.scores) && assessmentReport.scores.length > 0) {
        const scoreMap = new Map(assessmentReport.scores.map((s) => [s.constitution, s.score]));
        const ordered = RADAR_NINE_ORDER.map((c) => ({
            constitution: c,
            score: Number(scoreMap.get(c) ?? 20)
        }));
        return {
            items: ordered,
            isMeasured: true,
            label: '60 题国标问卷实测分'
        };
    }

    const mappedMain = activeConstitution === '血虚质' ? '气虚质' : activeConstitution;
    const items = RADAR_NINE_ORDER.map((c) => {
        if (c === mappedMain) return { constitution: c, score: 78 };
        if (c === secondaryConstitution) return { constitution: c, score: 54 };
        if (c === '平和质') return { constitution: c, score: mappedMain === '平和质' ? 84 : 38 };
        return { constitution: c, score: 26 };
    });

    return {
        items,
        isMeasured: false,
        label: '核心体质倾向示意（未做 60 题问卷时仅供视觉参考）'
    };
};

/**
 * 轻量 SVG 九维体质雷达图
 */
const ConstitutionRadarSvg = ({ items = [] }) => {
    const size = 240;
    const cx = 120;
    const cy = 120;
    const maxR = 78;
    const count = items.length || 9;

    const getPoint = (idx, ratio) => {
        const angle = (2 * Math.PI * idx) / count - Math.PI / 2;
        return {
            x: cx + Math.cos(angle) * maxR * ratio,
            y: cy + Math.sin(angle) * maxR * ratio,
            lx: cx + Math.cos(angle) * (maxR + 22),
            ly: cy + Math.sin(angle) * (maxR + 18)
        };
    };

    const rings = [0.25, 0.5, 0.75, 1];
    const polygonPoints = items
        .map((item, idx) => {
            const pt = getPoint(idx, Math.max(0.1, Math.min(1, item.score / 100)));
            return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
        })
        .join(' ');

    return (
        <svg viewBox={`0 0 ${size} ${size}`} className="w-56 h-56 mx-auto select-none text-[#234F2D]">
            {rings.map((r) => (
                <polygon
                    key={r}
                    points={Array.from({ length: count }, (_, idx) => {
                        const pt = getPoint(idx, r);
                        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                    }).join(' ')}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.18"
                    strokeDasharray={r < 1 ? '3 3' : undefined}
                />
            ))}

            {items.map((item, idx) => {
                const edge = getPoint(idx, 1);
                return (
                    <g key={item.constitution}>
                        <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke="currentColor" strokeOpacity="0.16" />
                        <text
                            x={edge.lx}
                            y={edge.ly + 3}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="700"
                            fill="currentColor"
                        >
                            {item.constitution.replace('质', '')}
                        </text>
                    </g>
                );
            })}

            {polygonPoints && (
                <polygon
                    points={polygonPoints}
                    fill="currentColor"
                    fillOpacity="0.22"
                    stroke="currentColor"
                    strokeWidth="2"
                />
            )}

            {items.map((item, idx) => {
                const pt = getPoint(idx, Math.max(0.1, Math.min(1, item.score / 100)));
                return (
                    <circle key={item.constitution} cx={pt.x} cy={pt.y} r="3" fill="#C49152" stroke="#FFFFFF" strokeWidth="1" />
                );
            })}
        </svg>
    );
};

/**
 * HealthReport - 个人中医调养卷轴报告页
 */
const HealthReport = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();

    const latestAssessment = useMemo(() => safeReadStorage('tcm_latest_assessment_report'), []);
    const latestTongue = useMemo(() => safeReadStorage('tcm_latest_tongue_report'), []);
    const latestRecommend = useMemo(() => safeReadStorage('tcm_latest_recommend_report'), []);

    const initialConstitution = useMemo(() => {
        const fromUrl = searchParams.get('constitution');
        if (fromUrl && CONSTITUTION_LIST.includes(fromUrl)) return fromUrl;
        if (user?.constitution && CONSTITUTION_LIST.includes(user.constitution)) return user.constitution;
        if (latestAssessment?.primaryConstitution) return latestAssessment.primaryConstitution;
        if (latestRecommend?.constitution) return latestRecommend.constitution;
        if (latestTongue?.primaryConstitution) return latestTongue.primaryConstitution;
        return '气虚质';
    }, [searchParams, user?.constitution, latestAssessment, latestRecommend, latestTongue]);

    const [activeConstitution, setActiveConstitution] = useState(initialConstitution);
    const [reportData, setReportData] = useState(null);
    const [seasonalData, setSeasonalData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [previewPngUrl, setPreviewPngUrl] = useState(null);
    const [downloadTip, setDownloadTip] = useState('');
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [selectedRecipe, setSelectedRecipe] = useState(null);

    // 交互式忌口红线状态（自动融合用户档案与最近一次辨证风控勾选，也允许现场演示切换）
    const [customSafety, setCustomSafety] = useState(() => ({
        isPregnant: Boolean(user?.healthProfile?.isPregnant || latestRecommend?.safetyProfile?.isPregnant),
        isLactating: Boolean(user?.healthProfile?.isLactating || latestRecommend?.safetyProfile?.isLactating),
        hasHypertension: Boolean(
            user?.healthProfile?.chronicConditions?.includes('高血压') ||
            latestRecommend?.safetyProfile?.chronicConditions?.includes('高血压')
        ),
        allergiesText:
            user?.healthProfile?.allergies?.join('、') ||
            latestRecommend?.safetyProfile?.allergies ||
            ''
    }));

    useEffect(() => {
        const fetchBundle = async () => {
            try {
                setLoading(true);
                const [summaryRes, seasonalRes] = await Promise.all([
                    graphAPI.getReportSummary({ constitution: activeConstitution }),
                    api.get('/seasonal/current').catch(() => ({ data: null }))
                ]);
                if (summaryRes.data?.success) {
                    setReportData(summaryRes.data.data);
                }
                if (seasonalRes.data?.solarTerm) {
                    setSeasonalData(seasonalRes.data.solarTerm);
                }
            } catch (err) {
                console.error('加载调养报告失败:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchBundle();
    }, [activeConstitution]);

    const guidance = reportData?.guidance || {};

    const nineScores = useMemo(
        () => buildNineScores(latestAssessment, activeConstitution, guidance.secondary),
        [latestAssessment, activeConstitution, guidance.secondary]
    );

    const effectiveRedlines = useMemo(() => {
        const list = [];
        if (customSafety.isPregnant) {
            list.push({
                level: 'high',
                title: '孕期禁用红线',
                detail: '孕期严禁三棱、莪术、附子、川乌、巴豆等破血峻烈之品；慎用桃仁、红花、大黄、半夏、肉桂及活血化瘀药膳。'
            });
        }
        if (customSafety.isLactating) {
            list.push({
                level: 'medium',
                title: '哺乳期注意事项',
                detail: '哺乳期慎服大量炒麦芽（易回乳）、大黄、芒硝、半夏等泄热或峻烈药材。'
            });
        }
        if (customSafety.hasHypertension) {
            list.push({
                level: 'medium',
                title: '高血压人群监测红线',
                detail: '服用含麻黄、甘草、附子、肉桂、人参等温阳升压药味或汤膳时，请注意监测血压并与降压药间隔 2 小时以上。'
            });
        }
        if (customSafety.allergiesText && customSafety.allergiesText.trim()) {
            list.push({
                level: 'high',
                title: `个人过敏原回避（${customSafety.allergiesText.trim()}）`,
                detail: `处方配伍与药膳食疗选购须严格避开「${customSafety.allergiesText.trim()}」及相关近缘致敏食材。`
            });
        }
        return list;
    }, [customSafety]);

    const effectivePrescriptions = useMemo(() => {
        if (latestRecommend?.constitution === activeConstitution && Array.isArray(latestRecommend?.recommendations) && latestRecommend.recommendations.length > 0) {
            return latestRecommend.recommendations.map((r) => ({
                _id: r.prescription || r.prescriptionName,
                name: r.prescriptionName,
                category: r.details?.category || '智能匹配方',
                functions: r.details?.functions || r.reason,
                indications: r.details?.indications || [],
                composition: r.details?.composition || [],
                source: r.details?.source || '',
                usage: r.details?.usage || '',
                cautions: r.details?.cautions || '',
                safetyAssessment: r.safetyAssessment
            }));
        }
        return reportData?.prescriptions || [];
    }, [latestRecommend, activeConstitution, reportData?.prescriptions]);

    const buildPngDataUrl = () => {
        return renderHealthScrollPng({
            holderName: user?.username || '贵宾自查档案',
            generatedDate: new Date().toLocaleDateString('zh-CN'),
            solarTerm: seasonalData?.name || '',
            constitution: activeConstitution,
            principle: guidance.principle,
            summary: guidance.summary,
            constitutionScores: nineScores.items,
            scoresSourceLabel: nineScores.label,
            tongueReport: latestTongue,
            safetyRedlines: effectiveRedlines,
            avoidFood: guidance.avoidFood || [],
            prescriptions: effectivePrescriptions,
            recipes: reportData?.recipes || [],
            acupoints: guidance.acupoints || [],
            lifestyleAdvice: guidance.lifestyleAdvice || [],
            seasonalAdvice: seasonalData
        });
    };

    const handleDownloadPng = () => {
        try {
            setExporting(true);
            const dataUrl = buildPngDataUrl();
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = `岐黄中医调养卷轴-${activeConstitution}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setDownloadTip(`已导出高清长图：岐黄中医调养卷轴-${activeConstitution}.png`);
            setTimeout(() => setDownloadTip(''), 4000);
        } catch (err) {
            console.error('导出长图失败:', err);
        } finally {
            setExporting(false);
        }
    };

    const handlePreviewPng = () => {
        const dataUrl = buildPngDataUrl();
        setPreviewPngUrl(dataUrl);
    };

    return (
        <div className="min-h-screen pb-20">
            {/* 顶部控制横幅（打印时自动隐藏） */}
            <div className="apothecary-header py-10 mb-8 no-print">
                <div className="container max-w-5xl mx-auto">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div>
                            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-semibold tracking-widest uppercase mb-3 border border-[#C49152]/30">
                                <ScrollText className="w-3.5 h-3.5 text-[#9B6C33]" />
                                TCM Wellness Scroll · 可导出印刷长卷
                            </span>
                            <h1 className="text-3xl md:text-4xl font-bold text-[#234F2D]">个人中医调养卷轴</h1>
                            <p className="text-[#5A655D] text-sm sm:text-base mt-1.5">
                                聚合九种体质评分、AI 望舌摘要、安全忌口红线、食疗药膳与经络穴位，一键导出高清长图或 PDF 打印单
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2.5 flex-shrink-0">
                            <button
                                type="button"
                                onClick={handleDownloadPng}
                                disabled={loading || exporting}
                                className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#234F2D] to-[#3E7249] text-white font-bold text-sm shadow-lg hover:shadow-xl transition flex items-center gap-2 disabled:opacity-50"
                            >
                                <ImageIcon className="w-4 h-4 text-[#E6C79C]" />
                                保存高清长图 (.png)
                            </button>
                            <button
                                type="button"
                                onClick={handlePreviewPng}
                                disabled={loading}
                                className="px-4 py-3 rounded-xl bg-white border border-[#C49152]/40 text-[#9B6C33] font-bold text-sm hover:bg-[#FAF7F0] transition flex items-center gap-1.5"
                            >
                                <Eye className="w-4 h-4" />
                                预览长图
                            </button>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                disabled={loading}
                                className="px-4 py-3 rounded-xl bg-[#C49152] text-white font-bold text-sm hover:bg-[#9B6C33] transition flex items-center gap-1.5 shadow"
                            >
                                <Printer className="w-4 h-4" />
                                打印 / 导出 PDF
                            </button>
                        </div>
                    </div>

                    {downloadTip && (
                        <div className="mt-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            {downloadTip}
                        </div>
                    )}

                    {/* 体质切换 + 红线快捷设置 */}
                    <div className="mt-6 p-4 rounded-2xl bg-white/85 border border-[#234F2D]/12 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#234F2D] mr-1">当前生成体质：</span>
                            {CONSTITUTION_LIST.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setActiveConstitution(c)}
                                    className={`px-3 py-1 rounded-full text-xs border transition ${
                                        activeConstitution === c
                                            ? 'bg-[#234F2D] text-white border-[#234F2D] font-bold'
                                            : 'bg-white text-[#5A655D] border-gray-200 hover:border-[#234F2D]/40'
                                    }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 text-xs">
                            <span className="font-bold text-[#9B6C33]">安全红线演示勾选：</span>
                            <button
                                type="button"
                                onClick={() => setCustomSafety((p) => ({ ...p, isPregnant: !p.isPregnant }))}
                                className={`px-2.5 py-1 rounded-lg border transition ${
                                    customSafety.isPregnant
                                        ? 'bg-rose-600 text-white border-rose-600 font-semibold'
                                        : 'bg-white text-gray-600 border-gray-200'
                                }`}
                            >
                                🤰 孕期红线
                            </button>
                            <button
                                type="button"
                                onClick={() => setCustomSafety((p) => ({ ...p, isLactating: !p.isLactating }))}
                                className={`px-2.5 py-1 rounded-lg border transition ${
                                    customSafety.isLactating
                                        ? 'bg-amber-600 text-white border-amber-600 font-semibold'
                                        : 'bg-white text-gray-600 border-gray-200'
                                }`}
                            >
                                🤱 哺乳期提示
                            </button>
                            <button
                                type="button"
                                onClick={() => setCustomSafety((p) => ({ ...p, hasHypertension: !p.hasHypertension }))}
                                className={`px-2.5 py-1 rounded-lg border transition ${
                                    customSafety.hasHypertension
                                        ? 'bg-[#234F2D] text-white border-[#234F2D] font-semibold'
                                        : 'bg-white text-gray-600 border-gray-200'
                                }`}
                            >
                                🩺 高血压慢病
                            </button>
                            <input
                                type="text"
                                value={customSafety.allergiesText}
                                onChange={(e) => setCustomSafety((p) => ({ ...p, allergiesText: e.target.value }))}
                                placeholder="过敏原（如：附子、花粉）"
                                className="px-3 py-1 rounded-lg border border-gray-200 bg-[#FAF7F0] text-xs outline-none focus:border-[#234F2D] w-44"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* ================= 国风卷轴报告主体 ================= */}
            <div className="container max-w-4xl mx-auto px-4 print-scroll-wrapper">
                <div className="tcm-scroll-rod no-print" />

                <div className="print-scroll-sheet p-6 sm:p-10 shadow-2xl space-y-8">
                    {/* 卷轴眉首 */}
                    <div className="relative rounded-2xl bg-gradient-to-br from-[#17351D] via-[#234F2D] to-[#2E6238] text-white p-6 sm:p-8 border border-[#E6C79C]/50 overflow-hidden print-card-avoid">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <div className="text-xs font-bold tracking-[0.2em] text-[#E6C79C] uppercase mb-2">
                                    TCM Personalized Wellness Scroll
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-bold font-serif !text-white">
                                    个人中医四诊合参调养卷轴
                                </h2>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85 mt-3">
                                    <span>调养人：<strong className="text-[#E6C79C]">{user?.username || '贵客自查'}</strong></span>
                                    <span>生成日期：{new Date().toLocaleDateString('zh-CN')}</span>
                                    {seasonalData?.name && (
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5 text-[#E6C79C]" />
                                            当令节气：{seasonalData.name}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* 朱红印章 */}
                            <div className="w-16 h-16 rounded-xl bg-[#B8332A] border-2 border-[#FCE7C3]/80 flex flex-col items-center justify-center font-serif font-bold text-sm leading-tight text-white shadow-lg flex-shrink-0">
                                <span>岐黄</span>
                                <span>调养</span>
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="py-16 text-center text-[#5A655D] text-sm">
                            正在汇编您的体质档案、方膳库与时令数据...
                        </div>
                    ) : (
                        <>
                            {/* 01 核心体质与九种体质分布 */}
                            <section className="space-y-4 print-card-avoid">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#234F2D]/15">
                                    <h3 className="text-lg font-bold text-[#234F2D] flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-md bg-[#C49152] text-white text-xs font-sans">01</span>
                                        主导体质总纲与九维分布
                                    </h3>
                                    <span className="text-xs text-[#9B6C33] font-medium">
                                        {nineScores.label}
                                    </span>
                                </div>

                                <div className="grid md:grid-cols-12 gap-6 items-center bg-white rounded-2xl p-5 border border-[#234F2D]/12 shadow-sm">
                                    <div className="md:col-span-5 text-center border-b md:border-b-0 md:border-r border-gray-100 pb-4 md:pb-0 md:pr-4">
                                        <div className="inline-block px-3 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-bold mb-1">
                                            主导体质
                                        </div>
                                        <div className="text-3xl font-bold font-serif text-[#234F2D]">
                                            {activeConstitution}
                                        </div>
                                        {guidance.principle && (
                                            <div className="text-xs font-semibold text-[#9B6C33] mt-1">
                                                调养纲领：{guidance.principle}
                                            </div>
                                        )}
                                        <div className="mt-3">
                                            <ConstitutionRadarSvg items={nineScores.items} />
                                        </div>
                                    </div>

                                    <div className="md:col-span-7 space-y-3">
                                        <p className="text-xs text-[#5A655D] leading-relaxed bg-[#FAF7F0] p-3 rounded-xl border border-[#234F2D]/10">
                                            {guidance.summary}
                                        </p>

                                        <div className="space-y-2">
                                            {nineScores.items.map((item) => {
                                                const isMain = item.constitution === activeConstitution || (activeConstitution === '血虚质' && item.constitution === '气虚质');
                                                return (
                                                    <div key={item.constitution} className="flex items-center gap-2.5 text-xs">
                                                        <span className={`w-14 flex-shrink-0 ${isMain ? 'font-bold text-[#234F2D]' : 'text-[#5A655D]'}`}>
                                                            {item.constitution}
                                                        </span>
                                                        <div className="flex-1 h-2.5 bg-[#EFEBE0] rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full ${
                                                                    isMain ? 'bg-[#234F2D]' : 'bg-[#84A968]'
                                                                }`}
                                                                style={{ width: `${Math.max(8, Math.min(100, item.score))}%` }}
                                                            />
                                                        </div>
                                                        <span className={`w-10 text-right font-mono ${isMain ? 'font-bold text-[#234F2D]' : 'text-[#5A655D]'}`}>
                                                            {item.score}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* 02 AI 望舌辨证摘要 */}
                            <section className="space-y-3 print-card-avoid">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#234F2D]/15">
                                    <h3 className="text-lg font-bold text-[#234F2D] flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-md bg-[#C49152] text-white text-xs font-sans">02</span>
                                        AI 望舌辨证摘要
                                    </h3>
                                    {!latestTongue && (
                                        <button
                                            type="button"
                                            onClick={() => navigate('/tongue')}
                                            className="no-print text-xs font-semibold text-[#9B6C33] hover:underline flex items-center gap-1"
                                        >
                                            <ScanLine className="w-3.5 h-3.5" />
                                            去补充 AI 望舌自查 →
                                        </button>
                                    )}
                                </div>

                                {latestTongue ? (
                                    <div className="bg-white rounded-2xl p-5 border border-[#C49152]/30 shadow-sm space-y-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2.5 py-1 rounded-full bg-[#234F2D] text-white text-xs font-bold">
                                                舌象倾向：{latestTongue.primaryConstitution}（{latestTongue.confidence}%）
                                            </span>
                                            <span className="px-2.5 py-1 rounded-full bg-[#FAF7F0] border border-[#234F2D]/15 text-xs text-[#1B241E]">
                                                舌质：{latestTongue.observation?.tongueColor}
                                            </span>
                                            <span className="px-2.5 py-1 rounded-full bg-[#FAF7F0] border border-[#234F2D]/15 text-xs text-[#1B241E]">
                                                舌苔：{latestTongue.observation?.coatingColor} · {latestTongue.observation?.coatingThickness}
                                            </span>
                                            <span className="px-2.5 py-1 rounded-full bg-[#FAF7F0] border border-[#234F2D]/15 text-xs text-[#1B241E]">
                                                津润：{latestTongue.observation?.moisture}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[#5A655D] leading-relaxed">
                                            {latestTongue.summary}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="bg-white/80 rounded-2xl p-4 border border-dashed border-[#C49152]/50 text-xs text-[#5A655D] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <span>暂无已保存的个人望舌记录。在「AI 望舌辨证馆」完成分析后，结论将自动归入本卷轴。</span>
                                        <button
                                            type="button"
                                            onClick={() => navigate('/tongue')}
                                            className="no-print px-3 py-1.5 rounded-lg bg-[#234F2D]/10 text-[#234F2D] font-bold hover:bg-[#234F2D] hover:text-white transition flex-shrink-0"
                                        >
                                            立即望舌
                                        </button>
                                    </div>
                                )}
                            </section>

                            {/* 03 人群安全与忌口红线 */}
                            <section className="space-y-3 print-card-avoid">
                                <div className="flex items-center justify-between pb-2 border-b border-[#234F2D]/15">
                                    <h3 className="text-lg font-bold text-[#234F2D] flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-md bg-[#C49152] text-white text-xs font-sans">03</span>
                                        人群安全用药红线与体质忌口
                                    </h3>
                                </div>

                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div className={`rounded-2xl p-4 border ${
                                        effectiveRedlines.length > 0
                                            ? 'bg-rose-50/80 border-rose-200'
                                            : 'bg-white border-[#234F2D]/12'
                                    }`}>
                                        <div className="text-xs font-bold flex items-center gap-1.5 mb-2 text-rose-800">
                                            <ShieldAlert className="w-4 h-4 text-rose-600" />
                                            特殊人群安全红线
                                        </div>
                                        {effectiveRedlines.length > 0 ? (
                                            <ul className="space-y-2 text-xs text-rose-900">
                                                {effectiveRedlines.map((r) => (
                                                    <li key={r.title} className="leading-relaxed">
                                                        <strong className="block">{r.title}</strong>
                                                        <span className="opacity-90">{r.detail}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-xs text-[#5A655D] leading-relaxed">
                                                当前未触发孕期、哺乳期、明确药物过敏或慢病禁忌标签。使用峻烈、毒性中药前仍需经执业医师辨证把关。
                                            </p>
                                        )}
                                    </div>

                                    <div className="rounded-2xl p-4 bg-white border border-[#C49152]/30">
                                        <div className="text-xs font-bold text-[#9B6C33] mb-2">
                                            🚫 {activeConstitution}饮食宜忌提示
                                        </div>
                                        <div className="space-y-2 text-xs text-[#1B241E]">
                                            {guidance.avoidFood?.length > 0 && (
                                                <div>
                                                    <span className="font-bold text-rose-700">慎食忌口：</span>
                                                    <span>{guidance.avoidFood.join('、')}</span>
                                                </div>
                                            )}
                                            {guidance.dietAdvice?.map((d, i) => (
                                                <div key={i} className="flex items-start gap-1.5 text-[#5A655D]">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#234F2D] mt-0.5 flex-shrink-0" />
                                                    <span>{d}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* 04 推荐经典方剂与时令药膳清单 */}
                            <section className="space-y-3 print-card-avoid">
                                <div className="flex items-center justify-between pb-2 border-b border-[#234F2D]/15">
                                    <h3 className="text-lg font-bold text-[#234F2D] flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-md bg-[#C49152] text-white text-xs font-sans">04</span>
                                        参考经典名方与药膳食疗清单
                                    </h3>
                                </div>

                                <div className="grid md:grid-cols-2 gap-4">
                                    {/* 方剂卡片 */}
                                    <div className="bg-white rounded-2xl p-4 border border-[#234F2D]/12 space-y-2.5">
                                        <div className="text-xs font-bold text-[#234F2D] flex items-center gap-1.5">
                                            <BookOpen className="w-4 h-4 text-[#C49152]" />
                                            代表调理经方（点击看方解）
                                        </div>
                                        {effectivePrescriptions.map((p) => (
                                            <button
                                                key={p._id || p.name}
                                                type="button"
                                                onClick={() => setSelectedPrescription(p)}
                                                className="w-full p-3 rounded-xl bg-[#FAF7F0] hover:bg-[#234F2D]/8 border border-[#234F2D]/10 text-left transition"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-bold text-sm text-[#234F2D]">{p.name}</span>
                                                    <span className="text-[10px] text-[#9B6C33] font-semibold">{p.category}</span>
                                                </div>
                                                <div className="text-xs text-[#5A655D] mt-1 line-clamp-2">{p.functions}</div>
                                            </button>
                                        ))}
                                    </div>

                                    {/* 药膳清单 */}
                                    <div className="bg-white rounded-2xl p-4 border border-[#234F2D]/12 space-y-2.5">
                                        <div className="text-xs font-bold text-[#9B6C33] flex items-center gap-1.5">
                                            <Utensils className="w-4 h-4 text-[#C49152]" />
                                            居家养生药膳（点击看制作步骤）
                                        </div>
                                        {(reportData?.recipes || []).map((r) => (
                                            <button
                                                key={r._id || r.name}
                                                type="button"
                                                onClick={() => setSelectedRecipe(r)}
                                                className="w-full p-3 rounded-xl bg-[#FAF7F0] hover:bg-[#C49152]/10 border border-[#C49152]/20 text-left transition"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-bold text-sm text-[#9B6C33]">{r.name}</span>
                                                    <span className="text-[10px] text-[#234F2D]">{r.cookingTime || r.category}</span>
                                                </div>
                                                <div className="text-xs text-[#5A655D] mt-1 line-clamp-1">{r.functions}</div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </section>

                            {/* 05 经络穴位与四时起居箴言 */}
                            <section className="space-y-3 print-card-avoid">
                                <div className="flex items-center justify-between pb-2 border-b border-[#234F2D]/15">
                                    <h3 className="text-lg font-bold text-[#234F2D] flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-md bg-[#C49152] text-white text-xs font-sans">05</span>
                                        日常经络保健穴位与节气起居
                                    </h3>
                                </div>

                                <div className="grid md:grid-cols-3 gap-4">
                                    <div className="bg-white rounded-2xl p-4 border border-[#234F2D]/12">
                                        <div className="text-xs font-bold text-[#234F2D] flex items-center gap-1.5 mb-2">
                                            <Activity className="w-4 h-4 text-[#C49152]" />
                                            日常保健要穴
                                        </div>
                                        <div className="space-y-1.5">
                                            {(guidance.acupoints || []).map((pt, i) => (
                                                <div key={i} className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F0] text-xs font-semibold text-[#17351D]">
                                                    ✨ {pt}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl p-4 border border-[#234F2D]/12">
                                        <div className="text-xs font-bold text-[#234F2D] mb-2">🏃 起居功法习惯</div>
                                        <ul className="space-y-1.5 text-xs text-[#5A655D]">
                                            {(guidance.lifestyleAdvice || []).map((tip, i) => (
                                                <li key={i} className="leading-relaxed">• {tip}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="bg-gradient-to-br from-[#234F2D] to-[#2F633A] text-white rounded-2xl p-4">
                                        <div className="text-xs font-bold text-[#E6C79C] mb-1">
                                            🌸 当季时令 · {seasonalData?.name || '顺时而养'}
                                        </div>
                                        <p className="text-xs text-white/85 leading-relaxed">
                                            {seasonalData?.advice || '起居顺应天时昼夜节律，食饮寒温适度。'}
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {/* 卷轴底部声明与医生复核转化（打印仅保留声明） */}
                            <div className="pt-4 border-t border-[#C49152]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <p className="text-[11px] text-[#7A847D]">
                                    ⚕️ 免责声明：本调养卷轴由「岐黄智推」智能体与知识图谱生成，仅作中医科普与个人健康自查参考，不替代执业医师线下面诊及处方。
                                </p>
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            buildDoctorsConversionUrl({
                                                constitution: activeConstitution,
                                                symptoms: guidance.suggestedSymptoms,
                                                context: '附带个人中医调养卷轴',
                                                source: 'recommend'
                                            })
                                        )
                                    }
                                    className="no-print px-4 py-2 rounded-xl bg-[#234F2D] text-white text-xs font-bold hover:bg-[#3E7249] transition flex items-center gap-1.5 flex-shrink-0"
                                >
                                    <Stethoscope className="w-3.5 h-3.5 text-[#E6C79C]" />
                                    携带本报告咨询名医
                                </button>
                            </div>
                        </>
                    )}
                </div>

                <div className="tcm-scroll-rod no-print" />
            </div>

            {/* 长图生成结果预览弹窗 */}
            <AnimatePresence>
                {previewPngUrl && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 no-print"
                        onClick={() => setPreviewPngUrl(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.94, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.94, opacity: 0 }}
                            className="bg-[#FAF7F0] rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-[#C49152]/50 shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="px-5 py-4 bg-[#17351D] text-white flex items-center justify-between">
                                <span className="font-bold text-sm">🖼️ 高清国风长图预览（可直接保存或右键转发）</span>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={previewPngUrl}
                                        download={`岐黄中医调养卷轴-${activeConstitution}.png`}
                                        className="px-3 py-1.5 rounded-lg bg-[#E6C79C] text-[#17351D] text-xs font-bold flex items-center gap-1"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        下载 PNG
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewPngUrl(null)}
                                        className="p-1.5 rounded-full hover:bg-white/15"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            <div className="p-4 overflow-y-auto flex-1 text-center">
                                <img
                                    src={previewPngUrl}
                                    alt="个人中医调养卷轴长图预览"
                                    className="mx-auto rounded-xl shadow-lg max-w-full"
                                />
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {selectedPrescription && (
                    <PrescriptionModal
                        prescription={selectedPrescription}
                        onClose={() => setSelectedPrescription(null)}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {selectedRecipe && (
                    <RecipeModal
                        recipe={selectedRecipe}
                        onClose={() => setSelectedRecipe(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default HealthReport;
