import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Camera, Upload, Sparkles, ScanLine, ShieldCheck, Stethoscope,
    ChevronRight, Utensils, Heart, Activity, CheckCircle2, RefreshCw, Info
} from 'lucide-react';
import { tongueAPI } from '../services/api';
import { buildDoctorsConversionUrl } from '../utils/conversion';
import PrescriptionModal from '../components/PrescriptionModal';
import RecipeModal from '../components/RecipeModal';

const FEATURE_OPTIONS = ['胖大舌', '边缘齿痕', '裂纹舌', '苔厚腻', '瘀点瘀斑', '少苔', '水滑苔'];

const ORGAN_ZONE_META = {
    tip: { label: '舌尖 · 心肺区', organs: '心 / 肺', desc: '反映上焦心肺气血与睡眠神志状态' },
    center: { label: '舌中 · 脾胃区', organs: '脾 / 胃', desc: '反映中焦消化运化及水湿痰饮情况' },
    sides: { label: '舌边 · 肝胆区', organs: '肝 / 胆', desc: '反映情绪疏泄、气机通畅与肝血盛衰' },
    root: { label: '舌根 · 肾膀胱区', organs: '肾 / 膀胱', desc: '反映下焦先天元气、肾阴肾阳状态' }
};

/**
 * 经典舌象 SVG 示意图组件（用于样本快速体验及五脏分区定位展示）
 */
const TongueIllustration = ({
    palette = { body: '#DF8A8D', coating: '#F3EFE6', cracks: false, spots: false, teethMarks: false },
    activeZone = 'center',
    onSelectZone,
    interactive = false
}) => {
    const zoneOverlay = (zone) =>
        interactive && activeZone === zone ? 'rgba(196, 145, 82, 0.38)' : 'transparent';

    return (
        <svg viewBox="0 0 200 230" className="w-full h-full drop-shadow-md select-none">
            <defs>
                <radialGradient id={`tongueBody-${palette.body.replace('#', '')}`} cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor={palette.body} />
                    <stop offset="100%" stopColor={palette.body} stopOpacity="0.88" />
                </radialGradient>
            </defs>

            {/* 口唇外框轮廓 */}
            <path
                d="M32 36 Q100 10 168 36 Q178 135 148 188 Q100 226 52 188 Q22 135 32 36 Z"
                fill="#5A282D"
                opacity="0.16"
            />

            {/* 舌体主体 */}
            <path
                d={
                    palette.teethMarks
                        ? 'M45 45 Q100 25 155 45 Q162 85 154 105 Q162 125 150 145 Q156 165 140 182 Q100 215 60 182 Q44 165 50 145 Q38 125 46 105 Q38 85 45 45 Z'
                        : 'M46 44 Q100 24 154 44 Q166 125 142 182 Q100 214 58 182 Q34 125 46 44 Z'
                }
                fill={`url(#tongueBody-${palette.body.replace('#', '')})`}
                stroke="rgba(120, 45, 50, 0.35)"
                strokeWidth="2"
            />

            {/* 中央舌苔覆盖 */}
            <path
                d="M66 64 Q100 52 134 64 Q142 120 128 164 Q100 184 72 164 Q58 120 66 64 Z"
                fill={palette.coating}
                opacity="0.72"
            />

            {/* 舌中纵裂 */}
            <line x1="100" y1="54" x2="100" y2="168" stroke="rgba(130,55,60,0.28)" strokeWidth="2" strokeLinecap="round" />

            {/* 裂纹特征 */}
            {palette.cracks && (
                <g stroke="rgba(110, 30, 38, 0.55)" strokeWidth="1.6" fill="none" strokeLinecap="round">
                    <path d="M84 95 Q98 104 114 96" />
                    <path d="M78 124 Q100 132 120 122" />
                    <path d="M88 150 Q100 156 112 148" />
                </g>
            )}

            {/* 瘀点特征 */}
            {palette.spots && (
                <g fill="#5E1D31" opacity="0.78">
                    <circle cx="64" cy="135" r="3" />
                    <circle cx="136" cy="142" r="2.8" />
                    <circle cx="72" cy="164" r="2.4" />
                    <circle cx="128" cy="118" r="2.2" />
                </g>
            )}

            {/* 交互式五脏分区热区 */}
            {interactive && (
                <g>
                    {/* 舌根（上部） */}
                    <path
                        d="M58 46 Q100 30 142 46 L136 80 L64 80 Z"
                        fill={zoneOverlay('root')}
                        stroke={activeZone === 'root' ? '#C49152' : 'transparent'}
                        strokeWidth="2"
                        className="cursor-pointer transition-colors"
                        onClick={() => onSelectZone?.('root')}
                        onMouseEnter={() => onSelectZone?.('root')}
                    />
                    {/* 舌中 */}
                    <rect
                        x="72"
                        y="82"
                        width="56"
                        height="68"
                        rx="16"
                        fill={zoneOverlay('center')}
                        stroke={activeZone === 'center' ? '#C49152' : 'transparent'}
                        strokeWidth="2"
                        className="cursor-pointer transition-colors"
                        onClick={() => onSelectZone?.('center')}
                        onMouseEnter={() => onSelectZone?.('center')}
                    />
                    {/* 舌边左 */}
                    <path
                        d="M46 84 L70 84 L70 152 L56 168 Q40 128 46 84 Z"
                        fill={zoneOverlay('sides')}
                        stroke={activeZone === 'sides' ? '#C49152' : 'transparent'}
                        strokeWidth="2"
                        className="cursor-pointer transition-colors"
                        onClick={() => onSelectZone?.('sides')}
                        onMouseEnter={() => onSelectZone?.('sides')}
                    />
                    {/* 舌边右 */}
                    <path
                        d="M130 84 L154 84 Q160 128 144 168 L130 152 Z"
                        fill={zoneOverlay('sides')}
                        stroke={activeZone === 'sides' ? '#C49152' : 'transparent'}
                        strokeWidth="2"
                        className="cursor-pointer transition-colors"
                        onClick={() => onSelectZone?.('sides')}
                        onMouseEnter={() => onSelectZone?.('sides')}
                    />
                    {/* 舌尖 */}
                    <path
                        d="M64 156 L136 156 L140 182 Q100 212 60 182 Z"
                        fill={zoneOverlay('tip')}
                        stroke={activeZone === 'tip' ? '#C49152' : 'transparent'}
                        strokeWidth="2"
                        className="cursor-pointer transition-colors"
                        onClick={() => onSelectZone?.('tip')}
                        onMouseEnter={() => onSelectZone?.('tip')}
                    />

                    {/* 分区标注 */}
                    <text x="100" y="64" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#234F2D">舌根·肾</text>
                    <text x="100" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#234F2D">舌中·脾胃</text>
                    <text x="56" y="128" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#9B6C33">肝</text>
                    <text x="144" y="128" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#9B6C33">胆</text>
                    <text x="100" y="185" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#234F2D">舌尖·心肺</text>
                </g>
            )}
        </svg>
    );
};

/**
 * 利用浏览器 Canvas 提取上传舌照中心区域的 RGB/亮度/黄苔/润燥指标
 */
const extractCanvasMetrics = (imgEl) => {
    const canvas = document.createElement('canvas');
    const size = 120;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, size, size);

    // 取中间 44% 区域（避开背景与嘴唇外围）
    const start = Math.floor(size * 0.28);
    const span = Math.floor(size * 0.44);
    const { data } = ctx.getImageData(start, start, span, span);

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let yellowPixels = 0;
    let brightCoatingPixels = 0;
    const total = data.length / 4;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        rSum += r;
        gSum += g;
        bSum += b;

        const avg = (r + g + b) / 3;
        if (r > 150 && g > 135 && b < 130 && r - b > 35) {
            yellowPixels++;
        }
        if (avg > 175 && Math.abs(r - g) < 28) {
            brightCoatingPixels++;
        }
    }

    const avgR = Math.round(rSum / total);
    const avgG = Math.round(gSum / total);
    const avgB = Math.round(bSum / total);
    const brightness = Math.round((avgR + avgG + avgB) / 3);
    const rednessIndex = Math.round(avgR - (avgG + avgB) / 2);
    const yellowIndex = Math.round((yellowPixels / total) * 100);
    const coatingDensity = Number(((brightCoatingPixels + yellowPixels * 0.8) / total).toFixed(2));

    return { avgR, avgG, avgB, brightness, rednessIndex, yellowIndex, coatingDensity };
};

const TongueDiagnosis = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [presets, setPresets] = useState([]);
    const [selectedPreset, setSelectedPreset] = useState(null);
    const [uploadedImage, setUploadedImage] = useState(null);
    const [imageMetrics, setImageMetrics] = useState(null);
    const [selectedFeatures, setSelectedFeatures] = useState([]);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [activeZone, setActiveZone] = useState('center');
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [selectedRecipe, setSelectedRecipe] = useState(null);

    useEffect(() => {
        const initPresets = async () => {
            try {
                const res = await tongueAPI.getPresets();
                if (res.data.success && res.data.data.length > 0) {
                    setPresets(res.data.data);
                    runPresetAnalysis(res.data.data[0]);
                }
            } catch (err) {
                console.error('加载舌诊样本失败:', err);
            }
        };
        initPresets();
    }, []);

    const performAnalysis = async (payload) => {
        try {
            setAnalyzing(true);
            await new Promise((r) => setTimeout(r, 700)); // 呈现扫描分析动效
            const res = await tongueAPI.analyze(payload);
            if (res.data.success) {
                setResult(res.data.data);
                try {
                    localStorage.setItem('tcm_latest_tongue_report', JSON.stringify({
                        ...res.data.data,
                        savedAt: new Date().toISOString()
                    }));
                } catch {
                    // ignore storage errors
                }
            }
        } catch (err) {
            console.error('舌象分析失败:', err);
        } finally {
            setAnalyzing(false);
        }
    };

    const runPresetAnalysis = (preset) => {
        setUploadedImage(null);
        setImageMetrics(null);
        setSelectedPreset(preset);
        setSelectedFeatures(preset.features || []);
        performAnalysis({ presetId: preset.id, features: preset.features || [] });
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const dataUrl = ev.target?.result;
            if (!dataUrl) return;
            setUploadedImage(dataUrl);
            setSelectedPreset(null);

            const img = new Image();
            img.onload = () => {
                const metrics = extractCanvasMetrics(img);
                setImageMetrics(metrics);
                performAnalysis({ imageMetrics: metrics, features: selectedFeatures });
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    };

    const toggleFeature = (feat) => {
        const next = selectedFeatures.includes(feat)
            ? selectedFeatures.filter((f) => f !== feat)
            : [...selectedFeatures, feat];
        setSelectedFeatures(next);
    };

    const reAnalyze = () => {
        if (selectedPreset) {
            performAnalysis({ presetId: selectedPreset.id, features: selectedFeatures });
        } else if (imageMetrics) {
            performAnalysis({ imageMetrics, features: selectedFeatures });
        } else {
            performAnalysis({ features: selectedFeatures });
        }
    };

    const activePalette = selectedPreset?.previewPalette || {
        body: result?.observation?.tongueColor === '红绛'
            ? '#C94A52'
            : result?.observation?.tongueColor === '紫暗'
                ? '#8D5263'
                : result?.observation?.tongueColor === '淡白'
                    ? '#E8B7B9'
                    : '#DF8A8D',
        coating: result?.observation?.coatingColor?.includes('黄') ? '#E6CC75' : '#F3EFE6',
        cracks: selectedFeatures.includes('裂纹舌'),
        spots: selectedFeatures.includes('瘀点瘀斑'),
        teethMarks: selectedFeatures.includes('边缘齿痕') || selectedFeatures.includes('胖大舌')
    };

    return (
        <div className="min-h-screen pb-20">
            {/* 顶部横幅 */}
            <div className="apothecary-header py-12 mb-10">
                <div className="container text-center">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-semibold tracking-widest uppercase mb-3 border border-[#C49152]/30">
                        <ScanLine className="w-3.5 h-3.5 text-[#9B6C33]" />
                        AI Tongue Inspection · 望诊之首
                    </span>
                    <h1 className="text-4xl md:text-5xl font-bold mb-3 text-[#234F2D]">AI 望舌辨证馆</h1>
                    <p className="text-[#5A655D] max-w-2xl mx-auto text-sm sm:text-base">
                        上传自然光舌面照片进行实时色彩纹理采集，或点击下方经典舌象样本，即刻解读五脏对应状态与体质调理方案
                    </p>
                </div>
            </div>

            <div className="container max-w-6xl mx-auto px-4">
                <div className="grid lg:grid-cols-12 gap-8">
                    {/* 左侧采集与样本区 */}
                    <div className="lg:col-span-5 space-y-6">
                        <div className="glass-card p-6 space-y-5">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-bold text-[#234F2D] flex items-center gap-2">
                                    <Camera className="w-5 h-5 text-[#C49152]" />
                                    舌象采集与特征选择
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-3.5 py-1.5 rounded-full bg-[#234F2D] text-white text-xs font-semibold hover:bg-[#3E7249] transition flex items-center gap-1.5"
                                >
                                    <Upload className="w-3.5 h-3.5" />
                                    上传舌照
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                />
                            </div>

                            {/* 扫描视窗 */}
                            <div className="relative h-64 rounded-3xl bg-gradient-to-br from-[#17351D] to-[#244D2D] border border-[#C49152]/30 overflow-hidden flex items-center justify-center p-4">
                                {uploadedImage ? (
                                    <img
                                        src={uploadedImage}
                                        alt="Uploaded tongue"
                                        className="max-h-full max-w-full rounded-2xl object-contain shadow-xl"
                                    />
                                ) : (
                                    <div className="w-44 h-52">
                                        <TongueIllustration palette={activePalette} />
                                    </div>
                                )}

                                {/* 扫描激光动画 */}
                                {analyzing && (
                                    <motion.div
                                        initial={{ top: '5%' }}
                                        animate={{ top: ['5%', '90%', '5%'] }}
                                        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                                        className="absolute left-6 right-6 h-0.5 bg-gradient-to-r from-transparent via-[#E6C79C] to-transparent shadow-[0_0_16px_#E6C79C]"
                                    />
                                )}

                                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-white/85 px-3 py-1.5 rounded-xl bg-black/35 backdrop-blur-sm">
                                    <span>
                                        {analyzing
                                            ? '正在扫描提取舌色与舌苔特征...'
                                            : uploadedImage
                                                ? '实拍图像色彩采样完成'
                                                : `当前样本：${selectedPreset?.label || '标准舌象'}`}
                                    </span>
                                    {imageMetrics && (
                                        <span className="font-mono text-[#E6C79C]">
                                            R:{imageMetrics.avgR} G:{imageMetrics.avgG} B:{imageMetrics.avgB}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* 4 个经典样本快速切换 */}
                            <div>
                                <div className="text-xs font-semibold text-[#5A655D] mb-2.5">
                                    或选择经典中医舌象样本体验：
                                </div>
                                <div className="grid grid-cols-2 gap-2.5">
                                    {presets.map((preset) => {
                                        const active = selectedPreset?.id === preset.id;
                                        return (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                onClick={() => runPresetAnalysis(preset)}
                                                className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                                                    active
                                                        ? 'border-[#234F2D] bg-[#234F2D]/8 shadow-sm'
                                                        : 'border-gray-200 bg-white/80 hover:border-[#234F2D]/35'
                                                }`}
                                            >
                                                <div className="w-10 h-11 flex-shrink-0">
                                                    <TongueIllustration palette={preset.previewPalette} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-[#1B241E] truncate">
                                                        {preset.label}
                                                    </div>
                                                    <div className="text-[10px] text-[#9B6C33] mt-0.5 truncate">
                                                        {preset.tag}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 舌象特征微调 */}
                            <div className="pt-2 border-t border-gray-100">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-semibold text-[#5A655D]">辅助自查特征点选</span>
                                    <button
                                        type="button"
                                        onClick={reAnalyze}
                                        disabled={analyzing}
                                        className="text-xs text-[#234F2D] font-semibold hover:underline flex items-center gap-1"
                                    >
                                        <RefreshCw className={`w-3 h-3 ${analyzing ? 'animate-spin' : ''}`} />
                                        更新辨证结果
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {FEATURE_OPTIONS.map((feat) => {
                                        const active = selectedFeatures.includes(feat);
                                        return (
                                            <button
                                                key={feat}
                                                type="button"
                                                onClick={() => toggleFeature(feat)}
                                                className={`px-2.5 py-1 rounded-full text-xs border transition ${
                                                    active
                                                        ? 'bg-[#234F2D] text-white border-[#234F2D]'
                                                        : 'bg-white text-gray-600 border-gray-200 hover:border-[#234F2D]/35'
                                                }`}
                                            >
                                                {feat}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 右侧分析报告与交互式五脏舌区图 */}
                    <div className="lg:col-span-7 space-y-6">
                        {result && (
                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-6"
                            >
                                {/* 判定总览 + 互动五脏分区图 */}
                                <div className="glass-card p-6">
                                    <div className="grid md:grid-cols-12 gap-6 items-center">
                                        <div className="md:col-span-5 flex flex-col items-center">
                                            <div className="w-44 h-52 bg-[#F4F1EA] rounded-3xl p-3 border border-[#234F2D]/10">
                                                <TongueIllustration
                                                    palette={activePalette}
                                                    interactive
                                                    activeZone={activeZone}
                                                    onSelectZone={setActiveZone}
                                                />
                                            </div>
                                            <p className="text-[11px] text-[#5A655D] mt-2 text-center">
                                                点击或悬停舌面分区查看对应脏腑解析
                                            </p>
                                        </div>

                                        <div className="md:col-span-7 space-y-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <span className="text-xs text-[#9B6C33] font-semibold uppercase tracking-wider">
                                                        舌象倾向判定
                                                    </span>
                                                    <h2 className="text-3xl font-bold text-[#234F2D] flex items-center gap-2 mt-0.5">
                                                        {result.primaryConstitution}
                                                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D]">
                                                            置信度 {result.confidence}%
                                                        </span>
                                                    </h2>
                                                </div>
                                                <span className="text-xs px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                                    兼夹倾向：{result.secondaryConstitution}
                                                </span>
                                            </div>

                                            {/* 舌质舌苔四维指标 */}
                                            <div className="grid grid-cols-3 gap-2">
                                                <div className="bg-[#FAF7F0] rounded-xl p-2.5 border border-[#234F2D]/10 text-center">
                                                    <div className="text-[11px] text-gray-400">舌质颜色</div>
                                                    <div className="font-bold text-sm text-[#1B241E] mt-0.5">{result.observation.tongueColor}</div>
                                                </div>
                                                <div className="bg-[#FAF7F0] rounded-xl p-2.5 border border-[#234F2D]/10 text-center">
                                                    <div className="text-[11px] text-gray-400">舌苔色泽</div>
                                                    <div className="font-bold text-sm text-[#1B241E] mt-0.5">{result.observation.coatingColor}</div>
                                                </div>
                                                <div className="bg-[#FAF7F0] rounded-xl p-2.5 border border-[#234F2D]/10 text-center">
                                                    <div className="text-[11px] text-gray-400">润燥厚薄</div>
                                                    <div className="font-bold text-sm text-[#1B241E] mt-0.5">{result.observation.coatingThickness}</div>
                                                </div>
                                            </div>

                                            <p className="text-sm text-[#1B241E]/85 leading-relaxed bg-[#FAF7F0] p-3.5 rounded-2xl border border-[#234F2D]/10">
                                                {result.summary}
                                            </p>

                                            {/* 当前选中五脏分部详情 */}
                                            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#234F2D]/8 to-[#C49152]/10 border border-[#C49152]/25">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-xs font-bold text-[#234F2D]">
                                                        📍 {ORGAN_ZONE_META[activeZone]?.label}
                                                    </span>
                                                    <span className="text-[11px] text-[#9B6C33]">
                                                        对应：{ORGAN_ZONE_META[activeZone]?.organs}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#1B241E]/80 leading-relaxed">
                                                    {result.organZones?.[activeZone]}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* 饮食、起居与穴位调理建议 */}
                                <div className="grid md:grid-cols-3 gap-4">
                                    <div className="glass-card p-4">
                                        <h3 className="font-bold text-sm text-[#234F2D] mb-2.5 flex items-center gap-1.5">
                                            <Utensils className="w-4 h-4 text-[#C49152]" />
                                            膳食宜忌
                                        </h3>
                                        <ul className="space-y-1.5 text-xs text-[#5A655D]">
                                            {result.dietAdvice.map((d, i) => (
                                                <li key={i} className="flex items-start gap-1.5">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#234F2D] mt-0.5 flex-shrink-0" />
                                                    <span>{d}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div className="glass-card p-4">
                                        <h3 className="font-bold text-sm text-[#234F2D] mb-2.5 flex items-center gap-1.5">
                                            <Heart className="w-4 h-4 text-rose-500" />
                                            起居调护
                                        </h3>
                                        <ul className="space-y-1.5 text-xs text-[#5A655D]">
                                            {result.lifestyleAdvice.map((d, i) => (
                                                <li key={i} className="flex items-start gap-1.5">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#234F2D] mt-0.5 flex-shrink-0" />
                                                    <span>{d}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div className="glass-card p-4">
                                        <h3 className="font-bold text-sm text-[#234F2D] mb-2.5 flex items-center gap-1.5">
                                            <Activity className="w-4 h-4 text-[#234F2D]" />
                                            推荐保健穴位
                                        </h3>
                                        <div className="space-y-2">
                                            {result.acupoints.map((pt, i) => (
                                                <div key={i} className="px-2.5 py-1.5 rounded-xl bg-[#FAF7F0] border border-[#234F2D]/10 text-xs text-[#1B241E] font-medium">
                                                    ✨ {pt}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* 联动数据库推荐方剂与药膳 */}
                                {(result.matchedPrescriptions?.length > 0 || result.matchedRecipes?.length > 0) && (
                                    <div className="glass-card p-5 space-y-4">
                                        <h3 className="font-bold text-base text-[#234F2D] flex items-center gap-2">
                                            <Sparkles className="w-4 h-4 text-[#C49152]" />
                                            依据舌象为您匹配经典方剂与食疗
                                        </h3>
                                        <div className="grid sm:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <div className="text-xs font-semibold text-gray-400">参考方剂（点击看详情）</div>
                                                {result.matchedPrescriptions.map((p) => (
                                                    <button
                                                        key={p._id}
                                                        type="button"
                                                        onClick={() => setSelectedPrescription(p)}
                                                        className="w-full p-3 rounded-xl bg-[#FAF7F0] hover:bg-[#234F2D]/8 border border-[#234F2D]/10 text-left flex items-center justify-between transition"
                                                    >
                                                        <div>
                                                            <div className="font-bold text-sm text-[#234F2D]">{p.name}</div>
                                                            <div className="text-xs text-[#5A655D] line-clamp-1">{p.functions}</div>
                                                        </div>
                                                        <ChevronRight className="w-4 h-4 text-gray-400" />
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="space-y-2">
                                                <div className="text-xs font-semibold text-gray-400">时令食疗药膳（点击看做法）</div>
                                                {result.matchedRecipes.map((r) => (
                                                    <button
                                                        key={r._id || r.pinyin}
                                                        type="button"
                                                        onClick={() => setSelectedRecipe(r)}
                                                        className="w-full p-3 rounded-xl bg-[#FAF7F0] hover:bg-[#C49152]/10 border border-[#C49152]/20 text-left flex items-center justify-between transition"
                                                    >
                                                        <div>
                                                            <div className="font-bold text-sm text-[#9B6C33]">{r.name}</div>
                                                            <div className="text-xs text-[#5A655D] line-clamp-1">{r.functions}</div>
                                                        </div>
                                                        <ChevronRight className="w-4 h-4 text-gray-400" />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* 转化承接 CTA */}
                                <div className="rounded-3xl bg-gradient-to-r from-[#17351D] via-[#234F2D] to-[#2F623B] p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
                                    <div>
                                        <div className="text-xs text-[#E6C79C] font-semibold mb-1">
                                            望闻问切四诊合参
                                        </div>
                                        <h3 className="font-bold text-lg !text-white">
                                            将「{result.primaryConstitution}」舌象结论带入下一步
                                        </h3>
                                        <p className="text-xs text-white/75 mt-1 flex items-center gap-1">
                                            <Info className="w-3.5 h-3.5 flex-shrink-0" />
                                            {result.disclaimer}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2.5 flex-shrink-0">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate(
                                                    `/recommend?constitution=${encodeURIComponent(result.primaryConstitution)}&symptoms=${encodeURIComponent((result.suggestedSymptoms || []).join('、'))}`
                                                )
                                            }
                                            className="px-4 py-2.5 bg-[#E6C79C] text-[#17351D] rounded-xl font-bold text-sm hover:bg-[#f0d8b6] transition"
                                        >
                                            一键带入智能辨证
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate(`/report?constitution=${encodeURIComponent(result.primaryConstitution)}`)
                                            }
                                            className="px-4 py-2.5 bg-white text-[#234F2D] rounded-xl font-bold text-sm hover:bg-[#FAF7F0] transition"
                                        >
                                            生成调养卷轴
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate(
                                                    buildDoctorsConversionUrl({
                                                        constitution: result.primaryConstitution,
                                                        symptoms: result.suggestedSymptoms,
                                                        context: `AI舌象(${result.observation.tongueColor}·${result.observation.coatingColor})`,
                                                        source: 'recommend'
                                                    })
                                                )
                                            }
                                            className="px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white rounded-xl font-semibold text-sm transition flex items-center gap-1.5"
                                        >
                                            <Stethoscope className="w-4 h-4" />
                                            咨询医师复核
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </div>
                </div>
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

export default TongueDiagnosis;
