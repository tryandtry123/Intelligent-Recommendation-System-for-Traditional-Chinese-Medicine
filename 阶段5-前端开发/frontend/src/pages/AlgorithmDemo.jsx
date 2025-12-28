import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Play, Pause, RotateCcw, ChevronRight, ChevronLeft, Info,
    Network, Brain, Sparkles, BookOpen, Settings, Target,
    TrendingDown, Zap, ArrowRight, CheckCircle2, XCircle
} from 'lucide-react';

// ========================================
//           TransE 算法演示组件 - 专业版
// ========================================

const AlgorithmDemo = () => {
    // === Tab 状态管理 ===
    const [activeTab, setActiveTab] = useState('training'); // 'knowledge', 'training', 'recommend'

    // === 训练演示状态 ===
    const [step, setStep] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [loss, setLoss] = useState(2.5);
    const [epoch, setEpoch] = useState(0);
    const [showNegSample, setShowNegSample] = useState(false);
    const [lossHistory, setLossHistory] = useState([{ epoch: 0, loss: 2.5 }]);
    const [playSpeed, setPlaySpeed] = useState(2000);

    // === 向量可视化状态 ===
    const initialPositions = {
        head: { x: 120, y: 320, label: '四君子汤', type: 'prescription' },
        relation: { x: 160, y: -120 },
        tail: { x: 420, y: 100, label: '气虚质', type: 'constitution' },
        negTail: { x: 280, y: 420, label: '阴虚质', type: 'constitution', isNeg: true }
    };

    const finalPositions = {
        head: { x: 150, y: 280, label: '四君子汤', type: 'prescription' },
        relation: { x: 160, y: -120 },
        tail: { x: 310, y: 160, label: '气虚质', type: 'constitution' },
        negTail: { x: 380, y: 450, label: '阴虚质', type: 'constitution', isNeg: true }
    };

    const [positions, setPositions] = useState(initialPositions);

    // === 知识图谱数据 ===
    const knowledgeGraphData = {
        nodes: [
            { id: 'sijunzi', label: '四君子汤', type: 'prescription', x: 350, y: 200 },
            { id: 'buzhongyiqi', label: '补中益气汤', type: 'prescription', x: 550, y: 220 },
            { id: 'qixuezhi', label: '气虚质', type: 'constitution', x: 450, y: 80 },
            { id: 'renshen', label: '人参', type: 'herb', x: 200, y: 150 },
            { id: 'baizhu', label: '白术', type: 'herb', x: 180, y: 280 },
            { id: 'fuling', label: '茯苓', type: 'herb', x: 280, y: 350 },
            { id: 'gancao', label: '甘草', type: 'herb', x: 400, y: 380 },
            { id: 'huangqi', label: '黄芪', type: 'herb', x: 550, y: 380 },
            { id: 'pi', label: '脾经', type: 'meridian', x: 100, y: 200 },
            { id: 'fatigue', label: '乏力', type: 'symptom', x: 600, y: 100 },
        ],
        edges: [
            { from: 'sijunzi', to: 'qixuezhi', relation: '适合', color: '#10b981' },
            { from: 'buzhongyiqi', to: 'qixuezhi', relation: '适合', color: '#10b981' },
            { from: 'sijunzi', to: 'renshen', relation: '含有', color: '#3b82f6' },
            { from: 'sijunzi', to: 'baizhu', relation: '含有', color: '#3b82f6' },
            { from: 'sijunzi', to: 'fuling', relation: '含有', color: '#3b82f6' },
            { from: 'sijunzi', to: 'gancao', relation: '含有', color: '#3b82f6' },
            { from: 'buzhongyiqi', to: 'huangqi', relation: '含有', color: '#3b82f6' },
            { from: 'renshen', to: 'pi', relation: '归经', color: '#f59e0b' },
            { from: 'qixuezhi', to: 'fatigue', relation: '表现', color: '#8b5cf6' },
        ]
    };

    // === 推荐演示数据 ===
    const [recommendStep, setRecommendStep] = useState(0);
    const [selectedSymptoms, setSelectedSymptoms] = useState(['乏力', '气短', '食少']);

    // === 训练步骤定义 ===
    const trainingSteps = [
        {
            id: 'init',
            title: '步骤一：向量初始化',
            subtitle: 'Xavier Initialization',
            icon: Settings,
            color: 'blue',
            description: '使用 Xavier 初始化策略，将所有实体和关系映射到低维向量空间。初始化范围为 [-6/√d, 6/√d]，其中 d 为向量维度。',
            formula: 'v_i ~ Uniform(-6/√d, 6/√d)',
            details: [
                '实体向量：药材、方剂、体质、症状 → 50维稠密向量',
                '关系向量："适合"、"含有"、"归经" → 50维稠密向量',
                '所有向量归一化为单位向量'
            ],
            action: () => {
                setPositions(initialPositions);
                setLoss(2.5);
                setShowNegSample(false);
            }
        },
        {
            id: 'triplet',
            title: '步骤二：正样本三元组',
            subtitle: 'Positive Triplet (h, r, t)',
            icon: Target,
            color: 'green',
            description: '从知识图谱中抽取真实的三元组作为正样本。TransE 的核心假设是：h + r ≈ t',
            formula: '(四君子汤, 适合, 气虚质)',
            details: [
                '头实体 h = "四君子汤"（蓝色圆圈）',
                '关系 r = "适合"（紫色箭头）',
                '尾实体 t = "气虚质"（绿色圆圈）',
                '目标：使 h + r 的位置接近 t'
            ],
            action: () => {
                setShowNegSample(false);
            }
        },
        {
            id: 'negative',
            title: '步骤三：负采样',
            subtitle: 'Negative Sampling',
            icon: XCircle,
            color: 'red',
            description: '随机替换头实体或尾实体，构造负样本。负样本帮助模型学习区分正确和错误的知识。',
            formula: "(四君子汤, 适合, 阴虚质') ← 替换尾实体",
            details: [
                '策略：50% 概率替换头实体，50% 替换尾实体',
                '负样本 t\' = "阴虚质"（红色虚线圆圈）',
                '目标：推远负样本 h + r 与 t\' 的距离'
            ],
            action: () => {
                setShowNegSample(true);
            }
        },
        {
            id: 'loss',
            title: '步骤四：损失计算',
            subtitle: 'Margin-based Ranking Loss',
            icon: TrendingDown,
            color: 'orange',
            description: '计算 Margin-based Ranking Loss，惩罚正样本距离过大或负样本距离过小的情况。',
            formula: 'L = max(0, γ + ||h+r-t||₂ - ||h+r-t\'||₂)',
            details: [
                'γ（margin）= 1.0，控制正负样本距离的最小差值',
                'd_pos = ||h + r - t||₂ = 正样本距离',
                'd_neg = ||h + r - t\'||₂ = 负样本距离',
                '当 d_pos < d_neg - γ 时，Loss = 0'
            ],
            action: () => {
                setShowNegSample(true);
            }
        },
        {
            id: 'gradient',
            title: '步骤五：梯度更新',
            subtitle: 'Gradient Descent',
            icon: Zap,
            color: 'purple',
            description: '根据损失函数反向传播梯度，调整实体和关系向量的位置。',
            formula: 'h ← h - α∇L, t ← t + α∇L',
            details: [
                '正样本更新：拉近 h + r 与 t',
                '负样本更新：推远 h + r 与 t\'',
                '学习率 α = 0.01',
                '更新后重新归一化向量'
            ],
            action: () => {
                setPositions({
                    head: { x: 135, y: 300, label: '四君子汤', type: 'prescription' },
                    relation: { x: 160, y: -120 },
                    tail: { x: 365, y: 130, label: '气虚质', type: 'constitution' },
                    negTail: { x: 330, y: 435, label: '阴虚质', type: 'constitution', isNeg: true }
                });
                setLoss(1.2);
                setShowNegSample(true);
            }
        },
        {
            id: 'iteration',
            title: '步骤六：迭代训练',
            subtitle: 'Multi-epoch Training',
            icon: RotateCcw,
            color: 'cyan',
            description: '重复以上训练步骤数百轮（epochs），逐步优化向量表示，使 Loss 收敛。',
            formula: 'for epoch in range(500): train_step()',
            details: [
                '每轮遍历所有三元组',
                '随机打乱数据顺序（Shuffle）',
                '记录并监控平均 Loss 下降趋势'
            ],
            action: () => {
                setPositions(finalPositions);
                setLoss(0.08);
                setShowNegSample(true);
            }
        },
        {
            id: 'converge',
            title: '步骤七：训练收敛',
            subtitle: 'Model Convergence',
            icon: CheckCircle2,
            color: 'emerald',
            description: '训练完成！此时 h + r ≈ t，模型已学到正确的知识表示，可用于推荐。',
            formula: '||h + r - t||₂ → 0',
            details: [
                'Loss 降至接近 0',
                '正样本距离 ≈ 0（h + r 与 t 重合）',
                '负样本距离 > margin',
                '可导出嵌入向量用于推荐'
            ],
            action: () => {
                setPositions(finalPositions);
                setLoss(0.02);
                setEpoch(500);
            }
        }
    ];

    // === 自动播放逻辑 ===
    useEffect(() => {
        if (isPlaying) {
            const timer = setInterval(() => {
                setStep(prev => {
                    if (prev < trainingSteps.length - 1) {
                        return prev + 1;
                    } else {
                        setIsPlaying(false);
                        return prev;
                    }
                });
            }, playSpeed);
            return () => clearInterval(timer);
        }
    }, [isPlaying, playSpeed]);

    // === 执行当前步骤动画 ===
    useEffect(() => {
        trainingSteps[step].action();
        // 更新训练进度
        const newEpoch = Math.round((step / (trainingSteps.length - 1)) * 500);
        setEpoch(newEpoch);
        // 更新 Loss 历史
        if (step > 0) {
            const newLoss = 2.5 * Math.exp(-step * 0.5);
            setLoss(newLoss);
            setLossHistory(prev => [...prev.slice(-10), { epoch: newEpoch, loss: newLoss }]);
        }
    }, [step]);

    // === 控制函数 ===
    const handleNext = () => step < trainingSteps.length - 1 && setStep(step + 1);
    const handlePrev = () => step > 0 && setStep(step - 1);
    const handleReset = () => {
        setStep(0);
        setIsPlaying(false);
        setPositions(initialPositions);
        setLoss(2.5);
        setEpoch(0);
        setShowNegSample(false);
        setLossHistory([{ epoch: 0, loss: 2.5 }]);
    };

    // === 计算预测位置 h + r ===
    const predictedTail = {
        x: positions.head.x + positions.relation.x,
        y: positions.head.y + positions.relation.y
    };

    // === 颜色映射 ===
    const colorMap = {
        blue: { bg: 'bg-blue-500', border: 'border-blue-400', text: 'text-blue-600', light: 'bg-blue-50' },
        green: { bg: 'bg-green-500', border: 'border-green-400', text: 'text-green-600', light: 'bg-green-50' },
        red: { bg: 'bg-red-500', border: 'border-red-400', text: 'text-red-600', light: 'bg-red-50' },
        orange: { bg: 'bg-orange-500', border: 'border-orange-400', text: 'text-orange-600', light: 'bg-orange-50' },
        purple: { bg: 'bg-purple-500', border: 'border-purple-400', text: 'text-purple-600', light: 'bg-purple-50' },
        cyan: { bg: 'bg-cyan-500', border: 'border-cyan-400', text: 'text-cyan-600', light: 'bg-cyan-50' },
        emerald: { bg: 'bg-emerald-500', border: 'border-emerald-400', text: 'text-emerald-600', light: 'bg-emerald-50' },
    };

    const nodeColors = {
        prescription: { bg: '#3b82f6', glow: 'rgba(59, 130, 246, 0.4)' },
        constitution: { bg: '#10b981', glow: 'rgba(16, 185, 129, 0.4)' },
        herb: { bg: '#f59e0b', glow: 'rgba(245, 158, 11, 0.4)' },
        symptom: { bg: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.4)' },
        meridian: { bg: '#ec4899', glow: 'rgba(236, 72, 153, 0.4)' },
    };

    // ========================================
    //            知识图谱 Tab 渲染
    // ========================================
    const renderKnowledgeGraphTab = () => (
        <div className="space-y-6">
            {/* 图例 */}
            <div className="flex flex-wrap gap-4 justify-center">
                {Object.entries({ prescription: '方剂', constitution: '体质', herb: '药材', symptom: '症状', meridian: '经络' }).map(([type, label]) => (
                    <div key={type} className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: nodeColors[type].bg }} />
                        <span className="text-sm text-gray-600">{label}</span>
                    </div>
                ))}
            </div>

            {/* 知识图谱画布 */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 h-[500px] relative overflow-hidden shadow-2xl">
                {/* 背景效果 */}
                <div className="absolute inset-0 opacity-20" style={{
                    backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)',
                    backgroundSize: '40px 40px'
                }} />

                <svg className="w-full h-full relative z-10">
                    <defs>
                        {Object.entries(nodeColors).map(([type, colors]) => (
                            <filter key={type} id={`glow-${type}`}>
                                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                                <feMerge>
                                    <feMergeNode in="coloredBlur" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>
                        ))}
                        <marker id="arrow-green" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                            <polygon points="0 0, 10 3.5, 0 7" fill="#10b981" />
                        </marker>
                        <marker id="arrow-blue" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                            <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />
                        </marker>
                        <marker id="arrow-orange" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                            <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
                        </marker>
                        <marker id="arrow-purple" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                            <polygon points="0 0, 10 3.5, 0 7" fill="#8b5cf6" />
                        </marker>
                    </defs>

                    {/* 边 */}
                    {knowledgeGraphData.edges.map((edge, i) => {
                        const from = knowledgeGraphData.nodes.find(n => n.id === edge.from);
                        const to = knowledgeGraphData.nodes.find(n => n.id === edge.to);
                        const midX = (from.x + to.x) / 2;
                        const midY = (from.y + to.y) / 2;
                        const markerId = edge.color === '#10b981' ? 'arrow-green' :
                            edge.color === '#3b82f6' ? 'arrow-blue' :
                                edge.color === '#f59e0b' ? 'arrow-orange' : 'arrow-purple';
                        return (
                            <g key={i}>
                                <motion.line
                                    initial={{ pathLength: 0, opacity: 0 }}
                                    animate={{ pathLength: 1, opacity: 1 }}
                                    transition={{ delay: i * 0.1, duration: 0.5 }}
                                    x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                                    stroke={edge.color} strokeWidth="2" opacity="0.7"
                                    markerEnd={`url(#${markerId})`}
                                />
                                <motion.text
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: i * 0.1 + 0.3 }}
                                    x={midX} y={midY - 8}
                                    fill={edge.color} fontSize="11" textAnchor="middle"
                                    className="font-medium"
                                >
                                    {edge.relation}
                                </motion.text>
                            </g>
                        );
                    })}

                    {/* 节点 */}
                    {knowledgeGraphData.nodes.map((node, i) => (
                        <motion.g
                            key={node.id}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: i * 0.08, type: 'spring' }}
                        >
                            <circle
                                cx={node.x} cy={node.y} r="28"
                                fill={nodeColors[node.type].bg}
                                filter={`url(#glow-${node.type})`}
                                className="cursor-pointer transition-all hover:r-32"
                            />
                            <text
                                x={node.x} y={node.y + 4}
                                fill="white" fontSize="11" textAnchor="middle"
                                fontWeight="bold"
                            >
                                {node.label}
                            </text>
                        </motion.g>
                    ))}
                </svg>
            </div>

            {/* 说明卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100">
                    <div className="flex items-center gap-2 text-blue-600 mb-2">
                        <Network size={20} />
                        <span className="font-semibold">三元组结构</span>
                    </div>
                    <p className="text-sm text-gray-600">
                        知识图谱由<span className="font-mono bg-blue-50 px-1 rounded">(头实体, 关系, 尾实体)</span>三元组构成
                    </p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100">
                    <div className="flex items-center gap-2 text-green-600 mb-2">
                        <Target size={20} />
                        <span className="font-semibold">向量嵌入目标</span>
                    </div>
                    <p className="text-sm text-gray-600">
                        TransE 目标：<span className="font-mono bg-green-50 px-1 rounded">h + r ≈ t</span>，头实体+关系=尾实体
                    </p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100">
                    <div className="flex items-center gap-2 text-purple-600 mb-2">
                        <Sparkles size={20} />
                        <span className="font-semibold">应用场景</span>
                    </div>
                    <p className="text-sm text-gray-600">
                        学习到的向量可用于相似度计算，实现智能方剂推荐
                    </p>
                </div>
            </div>
        </div>
    );

    // ========================================
    //            训练演示 Tab 渲染
    // ========================================
    const renderTrainingTab = () => {
        const currentStep = trainingSteps[step];
        const colors = colorMap[currentStep.color];

        return (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* 左侧：步骤详情面板 */}
                <div className="xl:col-span-4 space-y-4">
                    {/* 当前步骤卡片 */}
                    <motion.div
                        key={currentStep.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`bg-white rounded-2xl p-6 shadow-xl border-2 ${colors.border}`}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className={`w-12 h-12 ${colors.bg} rounded-xl flex items-center justify-center shadow-lg`}>
                                <currentStep.icon className="text-white" size={24} />
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-800">{currentStep.title}</h3>
                                <p className={`text-sm ${colors.text}`}>{currentStep.subtitle}</p>
                            </div>
                        </div>

                        <p className="text-gray-600 text-sm leading-relaxed mb-4">
                            {currentStep.description}
                        </p>

                        {/* 公式展示 */}
                        <div className={`${colors.light} rounded-lg p-3 mb-4`}>
                            <span className="text-xs text-gray-500 block mb-1">核心公式</span>
                            <code className={`font-mono text-sm ${colors.text} font-semibold`}>
                                {currentStep.formula}
                            </code>
                        </div>

                        {/* 详细说明 */}
                        <ul className="space-y-2">
                            {currentStep.details.map((detail, i) => (
                                <motion.li
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="flex items-start gap-2 text-sm text-gray-600"
                                >
                                    <ChevronRight className={`${colors.text} shrink-0 mt-0.5`} size={14} />
                                    <span>{detail}</span>
                                </motion.li>
                            ))}
                        </ul>
                    </motion.div>

                    {/* 控制面板 */}
                    <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100">
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="font-semibold text-gray-700">训练控制</h4>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={handlePrev}
                                    disabled={step === 0}
                                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30"
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <button
                                    onClick={() => setIsPlaying(!isPlaying)}
                                    className={`p-2 rounded-lg transition-colors ${isPlaying ? 'bg-red-100 text-red-600' : 'bg-primary-100 text-primary-600'
                                        }`}
                                >
                                    {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                                </button>
                                <button
                                    onClick={handleNext}
                                    disabled={step === trainingSteps.length - 1}
                                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30"
                                >
                                    <ChevronRight size={18} />
                                </button>
                                <button
                                    onClick={handleReset}
                                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors ml-2"
                                >
                                    <RotateCcw size={18} />
                                </button>
                            </div>
                        </div>

                        {/* 进度条 */}
                        <div className="flex gap-1 mb-4">
                            {trainingSteps.map((s, i) => (
                                <button
                                    key={s.id}
                                    onClick={() => setStep(i)}
                                    className={`flex-1 h-2 rounded-full transition-all ${i === step ? colorMap[s.color].bg :
                                            i < step ? 'bg-gray-300' : 'bg-gray-200'
                                        }`}
                                />
                            ))}
                        </div>

                        {/* 训练统计 */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-gray-50 rounded-lg p-3">
                                <span className="text-xs text-gray-500 block">Epoch</span>
                                <span className="text-xl font-bold text-gray-800">{epoch}/500</span>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-3">
                                <span className="text-xs text-gray-500 block">Loss</span>
                                <span className={`text-xl font-bold font-mono ${loss < 0.5 ? 'text-green-600' : loss < 1.5 ? 'text-orange-500' : 'text-red-500'
                                    }`}>
                                    {loss.toFixed(4)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Loss 曲线 */}
                    <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100">
                        <h4 className="font-semibold text-gray-700 mb-3">Loss 收敛曲线</h4>
                        <div className="h-24 flex items-end gap-1">
                            {lossHistory.map((item, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ height: 0 }}
                                    animate={{ height: `${(item.loss / 2.5) * 100}%` }}
                                    className={`flex-1 rounded-t ${item.loss < 0.5 ? 'bg-green-500' :
                                            item.loss < 1.5 ? 'bg-orange-400' : 'bg-red-400'
                                        }`}
                                />
                            ))}
                        </div>
                        <div className="flex justify-between mt-1 text-xs text-gray-400">
                            <span>0</span>
                            <span>Epoch {epoch}</span>
                        </div>
                    </div>
                </div>

                {/* 右侧：向量空间可视化 */}
                <div className="xl:col-span-8">
                    <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 h-[600px] relative overflow-hidden shadow-xl border border-slate-200">
                        {/* 背景网格 */}
                        <div className="absolute inset-0" style={{
                            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
                            backgroundSize: '24px 24px'
                        }} />

                        {/* 坐标轴 */}
                        <div className="absolute left-16 bottom-16 flex items-end">
                            <div className="w-32 h-px bg-slate-300" />
                            <div className="w-px h-32 bg-slate-300 -ml-px" />
                            <span className="absolute -bottom-4 left-14 text-xs text-slate-400">向量空间</span>
                        </div>

                        {/* SVG 层 - 连线 */}
                        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
                            <defs>
                                <marker id="arrow-purple" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                                    <polygon points="0 0, 10 3.5, 0 7" fill="#8b5cf6" />
                                </marker>
                                <linearGradient id="loss-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#ef4444" />
                                    <stop offset="100%" stopColor="#f97316" />
                                </linearGradient>
                            </defs>

                            {/* 关系向量 r (h → h+r) */}
                            <motion.line
                                x1={positions.head.x + 32}
                                y1={positions.head.y + 32}
                                x2={predictedTail.x + 24}
                                y2={predictedTail.y + 24}
                                stroke="#8b5cf6"
                                strokeWidth="3"
                                markerEnd="url(#arrow-purple)"
                                animate={{
                                    x1: positions.head.x + 32,
                                    y1: positions.head.y + 32,
                                    x2: predictedTail.x + 24,
                                    y2: predictedTail.y + 24
                                }}
                                transition={{ type: "spring", stiffness: 50, damping: 20 }}
                            />

                            {/* 误差线 (h+r → t) */}
                            <motion.line
                                x1={predictedTail.x + 24}
                                y1={predictedTail.y + 24}
                                x2={positions.tail.x + 32}
                                y2={positions.tail.y + 32}
                                stroke="url(#loss-gradient)"
                                strokeWidth="3"
                                strokeDasharray="8,4"
                                animate={{
                                    x1: predictedTail.x + 24,
                                    y1: predictedTail.y + 24,
                                    x2: positions.tail.x + 32,
                                    y2: positions.tail.y + 32,
                                    opacity: step >= 3 ? 1 : 0.3
                                }}
                                transition={{ type: "spring", stiffness: 50, damping: 20 }}
                            />

                            {/* 负样本误差线 */}
                            <AnimatePresence>
                                {showNegSample && (
                                    <motion.line
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 0.5 }}
                                        exit={{ opacity: 0 }}
                                        x1={predictedTail.x + 24}
                                        y1={predictedTail.y + 24}
                                        x2={positions.negTail.x + 32}
                                        y2={positions.negTail.y + 32}
                                        stroke="#ef4444"
                                        strokeWidth="2"
                                        strokeDasharray="4,4"
                                    />
                                )}
                            </AnimatePresence>
                        </svg>

                        {/* 头实体 (h) */}
                        <motion.div
                            className="absolute z-20"
                            animate={positions.head}
                            transition={{ type: "spring", stiffness: 50, damping: 20 }}
                        >
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/30 cursor-pointer hover:scale-110 transition-transform">
                                h
                            </div>
                            <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-blue-600 text-white text-xs px-2 py-1 rounded-full shadow-md">
                                {positions.head.label}
                            </div>
                        </motion.div>

                        {/* 尾实体 (t) */}
                        <motion.div
                            className="absolute z-20"
                            animate={positions.tail}
                            transition={{ type: "spring", stiffness: 50, damping: 20 }}
                        >
                            <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-green-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-green-500/30 cursor-pointer hover:scale-110 transition-transform">
                                t
                            </div>
                            <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-green-600 text-white text-xs px-2 py-1 rounded-full shadow-md">
                                {positions.tail.label}
                            </div>
                        </motion.div>

                        {/* 预测位置 (h + r) */}
                        <motion.div
                            className="absolute z-10"
                            animate={predictedTail}
                            transition={{ type: "spring", stiffness: 50, damping: 20 }}
                        >
                            <div className="w-12 h-12 border-3 border-dashed border-purple-400 bg-purple-100/50 rounded-xl flex items-center justify-center text-purple-600 font-bold text-sm backdrop-blur-sm">
                                h+r
                            </div>
                        </motion.div>

                        {/* 负样本尾实体 (t') */}
                        <AnimatePresence>
                            {showNegSample && (
                                <motion.div
                                    className="absolute z-20"
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ ...positions.negTail, scale: 1, opacity: 1 }}
                                    exit={{ scale: 0, opacity: 0 }}
                                    transition={{ type: "spring", stiffness: 50, damping: 20 }}
                                >
                                    <div className="w-16 h-16 border-3 border-dashed border-red-400 bg-red-100/60 rounded-2xl flex items-center justify-center text-red-500 font-bold text-xl backdrop-blur-sm">
                                        t'
                                    </div>
                                    <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-red-500 text-white text-xs px-2 py-1 rounded-full shadow-md">
                                        {positions.negTail.label}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* 关系标签 */}
                        <motion.div
                            className="absolute z-30 bg-purple-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg"
                            animate={{
                                left: (positions.head.x + predictedTail.x) / 2 + 30,
                                top: (positions.head.y + predictedTail.y) / 2 - 10
                            }}
                        >
                            r = "适合"
                        </motion.div>

                        {/* 距离标签 */}
                        {step >= 3 && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{
                                    opacity: 1,
                                    left: (predictedTail.x + positions.tail.x) / 2 + 10,
                                    top: (predictedTail.y + positions.tail.y) / 2
                                }}
                                className="absolute z-30 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs font-bold px-2 py-1 rounded-md shadow-md"
                            >
                                d = {loss.toFixed(2)}
                            </motion.div>
                        )}

                        {/* 图例 */}
                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-slate-200">
                            <h5 className="text-sm font-bold text-gray-700 mb-3">图例说明</h5>
                            <div className="space-y-2 text-xs">
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 bg-blue-500 rounded" />
                                    <span>h = 头实体 (方剂)</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 bg-green-500 rounded" />
                                    <span>t = 尾实体 (体质)</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 bg-purple-500 rounded" />
                                    <span>r = 关系向量</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-dashed border-purple-400 rounded" />
                                    <span>h + r = 预测位置</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-dashed border-red-400 rounded" />
                                    <span>t' = 负样本</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // ========================================
    //            推荐演示 Tab 渲染
    // ========================================
    const renderRecommendTab = () => {
        const recommendSteps = [
            { label: '用户输入症状', icon: BookOpen, active: recommendStep >= 0 },
            { label: '症状向量化', icon: Sparkles, active: recommendStep >= 1 },
            { label: '计算相似度', icon: Target, active: recommendStep >= 2 },
            { label: '生成推荐', icon: CheckCircle2, active: recommendStep >= 3 },
        ];

        return (
            <div className="space-y-6">
                {/* 推荐流程图 */}
                <div className="bg-white rounded-2xl p-6 shadow-xl">
                    <h3 className="text-lg font-bold text-gray-800 mb-6 text-center">基于知识图谱嵌入的智能推荐流程</h3>

                    <div className="flex items-center justify-center gap-4 mb-8">
                        {recommendSteps.map((s, i) => (
                            <React.Fragment key={i}>
                                <motion.div
                                    className={`flex flex-col items-center gap-2 cursor-pointer`}
                                    onClick={() => setRecommendStep(i)}
                                    whileHover={{ scale: 1.05 }}
                                >
                                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center transition-all ${s.active ? 'bg-primary-500 text-white shadow-lg' : 'bg-gray-100 text-gray-400'
                                        }`}>
                                        <s.icon size={24} />
                                    </div>
                                    <span className={`text-xs font-medium ${s.active ? 'text-primary-600' : 'text-gray-400'}`}>
                                        {s.label}
                                    </span>
                                </motion.div>
                                {i < recommendSteps.length - 1 && (
                                    <ArrowRight className={`${recommendStep > i ? 'text-primary-500' : 'text-gray-300'}`} size={20} />
                                )}
                            </React.Fragment>
                        ))}
                    </div>

                    {/* 演示内容 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* 左侧：用户输入 */}
                        <div className={`p-5 rounded-xl border-2 transition-all ${recommendStep === 0 ? 'border-primary-400 bg-primary-50' : 'border-gray-200'
                            }`}>
                            <h4 className="font-semibold text-gray-700 mb-3">用户症状输入</h4>
                            <div className="flex flex-wrap gap-2">
                                {selectedSymptoms.map((symptom) => (
                                    <motion.span
                                        key={symptom}
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        className="px-3 py-1.5 bg-primary-100 text-primary-700 rounded-full text-sm font-medium"
                                    >
                                        {symptom}
                                    </motion.span>
                                ))}
                            </div>
                        </div>

                        {/* 右侧：向量计算 */}
                        <div className={`p-5 rounded-xl border-2 transition-all ${recommendStep >= 1 && recommendStep <= 2 ? 'border-purple-400 bg-purple-50' : 'border-gray-200'
                            }`}>
                            <h4 className="font-semibold text-gray-700 mb-3">向量空间计算</h4>
                            <AnimatePresence>
                                {recommendStep >= 1 && (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="space-y-2 text-sm"
                                    >
                                        <p>用户画像向量：<code className="bg-gray-100 px-2 py-0.5 rounded">mean(v_乏力, v_气短, v_食少)</code></p>
                                        {recommendStep >= 2 && (
                                            <p>相似度计算：<code className="bg-gray-100 px-2 py-0.5 rounded">cos(用户向量, 方剂向量)</code></p>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* 推荐结果 */}
                    <AnimatePresence>
                        {recommendStep >= 3 && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mt-6"
                            >
                                <h4 className="font-semibold text-gray-700 mb-3 text-center">🎯 推荐结果</h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {[
                                        { name: '四君子汤', score: 0.95, constitution: '气虚质' },
                                        { name: '补中益气汤', score: 0.88, constitution: '气虚质' },
                                        { name: '参苓白术散', score: 0.82, constitution: '气虚质' },
                                    ].map((item, i) => (
                                        <motion.div
                                            key={item.name}
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: i * 0.15 }}
                                            className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200"
                                        >
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="font-bold text-gray-800">{item.name}</span>
                                                <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full">
                                                    {(item.score * 100).toFixed(0)}%
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-500">适合体质：{item.constitution}</p>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* 控制按钮 */}
                    <div className="flex justify-center gap-3 mt-6">
                        <button
                            onClick={() => setRecommendStep(Math.max(0, recommendStep - 1))}
                            disabled={recommendStep === 0}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-30"
                        >
                            上一步
                        </button>
                        <button
                            onClick={() => setRecommendStep(Math.min(3, recommendStep + 1))}
                            disabled={recommendStep === 3}
                            className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors disabled:opacity-30"
                        >
                            下一步
                        </button>
                        <button
                            onClick={() => setRecommendStep(0)}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                        >
                            重置
                        </button>
                    </div>
                </div>

                {/* 算法说明 */}
                <div className="bg-blue-50 p-5 rounded-xl border border-blue-200">
                    <div className="flex items-start gap-3">
                        <Info className="text-blue-500 shrink-0 mt-0.5" size={20} />
                        <div className="text-sm text-blue-800">
                            <p className="font-semibold mb-1">推荐算法原理</p>
                            <p>
                                将用户输入的症状映射为向量，计算与所有方剂向量的余弦相似度，
                                返回相似度最高的 Top-K 方剂作为推荐结果。相似度越高，表示该方剂越适合用户的症状组合。
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // ========================================
    //                主渲染
    // ========================================
    return (
        <div className="max-w-7xl mx-auto p-6">
            {/* 页面标题 */}
            <header className="mb-8 text-center">
                <motion.h1
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-600 via-purple-500 to-primary-400 mb-3"
                >
                    TransE 知识图谱嵌入算法
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-gray-600 max-w-2xl mx-auto"
                >
                    深入理解知识图谱嵌入的核心思想：将实体和关系映射到向量空间，实现
                    <span className="font-mono font-bold text-primary-600 mx-1">h + r ≈ t</span>
                    的语义表示
                </motion.p>
            </header>

            {/* Tab 导航 */}
            <div className="flex justify-center mb-8">
                <div className="inline-flex bg-gray-100 rounded-xl p-1.5 gap-1">
                    {[
                        { id: 'knowledge', label: '知识图谱', icon: Network },
                        { id: 'training', label: '训练演示', icon: Brain },
                        { id: 'recommend', label: '推荐演示', icon: Sparkles },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all ${activeTab === tab.id
                                    ? 'bg-white text-primary-600 shadow-md'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <tab.icon size={18} />
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Tab 内容 */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                >
                    {activeTab === 'knowledge' && renderKnowledgeGraphTab()}
                    {activeTab === 'training' && renderTrainingTab()}
                    {activeTab === 'recommend' && renderRecommendTab()}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default AlgorithmDemo;
