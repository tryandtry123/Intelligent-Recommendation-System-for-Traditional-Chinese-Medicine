import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2, AlertCircle, CheckCircle2, ChevronRight, Sparkles, List, Tags, Heart, Activity, Zap, Brain, Stethoscope } from 'lucide-react';
import ConstitutionQuestionnaire from '../components/ConstitutionQuestionnaire';
import PrescriptionModal from '../components/PrescriptionModal';
import RecommendationModal from '../components/RecommendationModal';
import SymptomSelector from '../components/SymptomSelector';

const Recommendation = () => {
    const navigate = useNavigate();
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
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [showResultModal, setShowResultModal] = useState(false);

    const handleConstitutionDetected = (constitution) => {
        setFormData({ ...formData, constitution });
        setShowQuestionnaire(false);
    };

    const constitutions = [
        { name: '平和质', emoji: '☯️', color: 'from-emerald-400 to-teal-500', desc: '阴阳平衡' },
        { name: '气虚质', emoji: '💨', color: 'from-sky-400 to-blue-500', desc: '元气不足' },
        { name: '阳虚质', emoji: '❄️', color: 'from-cyan-400 to-blue-400', desc: '阳气虚衰' },
        { name: '阴虚质', emoji: '🔥', color: 'from-orange-400 to-red-500', desc: '阴液亏少' },
        { name: '痰湿质', emoji: '💧', color: 'from-slate-400 to-gray-500', desc: '痰湿凝聚' },
        { name: '湿热质', emoji: '🌡️', color: 'from-amber-400 to-orange-500', desc: '湿热内蕴' },
        { name: '血瘀质', emoji: '🩸', color: 'from-rose-400 to-red-600', desc: '血行不畅' },
        { name: '气郁质', emoji: '😔', color: 'from-violet-400 to-purple-500', desc: '气机郁滞' },
        { name: '特禀质', emoji: '🌸', color: 'from-pink-400 to-rose-500', desc: '先天特禀' }
    ];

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
            // 根据输入模式获取症状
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
                symptoms: symptomList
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

    const selectedConstitution = constitutions.find(c => c.name === formData.constitution);

    return (
        <div className="min-h-screen">
            {/* 顶部标题区域 */}
            <div className="text-center mb-10">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-primary/10 to-emerald-500/10 border border-primary/20 mb-4"
                >
                    <Stethoscope className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-primary">AI 智能辨证系统</span>
                </motion.div>
                <motion.h1
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-4xl font-bold mb-3 bg-gradient-to-r from-gray-800 via-primary to-emerald-600 bg-clip-text text-transparent"
                >
                    智能辨证推荐
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-gray-500 max-w-xl mx-auto"
                >
                    基于中医体质辨识理论，结合现代AI算法，为您匹配最适合的经典方剂
                </motion.p>
            </div>

            <div className="max-w-7xl mx-auto grid lg:grid-cols-5 gap-8">
                {/* 左侧：输入表单 */}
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
                            {/* 体质选择 */}
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                        <Heart className="w-4 h-4 text-rose-500" />
                                        体质类型 <span className="text-red-500">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowQuestionnaire(!showQuestionnaire)}
                                        className="text-xs text-primary hover:text-primary-dark font-medium flex items-center gap-1 transition-colors"
                                    >
                                        <Activity className="w-3 h-3" />
                                        {showQuestionnaire ? '收起问卷' : '体质自测'}
                                    </button>
                                </div>

                                {/* 体质选择网格 */}
                                <div className="grid grid-cols-3 gap-2 mb-3">
                                    {constitutions.map(c => (
                                        <button
                                            key={c.name}
                                            type="button"
                                            onClick={() => setFormData({ ...formData, constitution: c.name })}
                                            className={`relative p-3 rounded-xl border-2 transition-all duration-200 text-left group hover:shadow-md ${formData.constitution === c.name
                                                    ? 'border-primary bg-gradient-to-br from-primary/5 to-emerald-50 shadow-md'
                                                    : 'border-gray-100 hover:border-gray-200 bg-white'
                                                }`}
                                        >
                                            <div className="text-xl mb-1">{c.emoji}</div>
                                            <div className={`text-xs font-bold ${formData.constitution === c.name ? 'text-primary' : 'text-gray-700'}`}>
                                                {c.name}
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-0.5">{c.desc}</div>
                                            {formData.constitution === c.name && (
                                                <div className="absolute top-1 right-1">
                                                    <CheckCircle2 className="w-4 h-4 text-primary" />
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>

                                {/* 选中体质展示 */}
                                {selectedConstitution && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className={`p-3 rounded-xl bg-gradient-to-r ${selectedConstitution.color} text-white flex items-center gap-3`}
                                    >
                                        <span className="text-2xl">{selectedConstitution.emoji}</span>
                                        <div>
                                            <div className="font-bold">{selectedConstitution.name}</div>
                                            <div className="text-xs opacity-80">{selectedConstitution.desc}</div>
                                        </div>
                                    </motion.div>
                                )}
                            </div>

                            {/* 症状输入 */}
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

                            {/* 错误提示 */}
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

                            {/* 提交按钮 */}
                            <button
                                type="submit"
                                disabled={loading || !formData.constitution}
                                className={`w-full py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all duration-300 shadow-lg ${loading || !formData.constitution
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

                {/* 右侧：问卷或推荐结果 */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                    className="lg:col-span-3 space-y-6"
                >
                    {/* 问卷区域 */}
                    <AnimatePresence>
                        {showQuestionnaire && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="glass-card p-6 border border-gray-100/50 shadow-xl"
                            >
                                <ConstitutionQuestionnaire onConstitutionDetected={handleConstitutionDetected} />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* 空状态 */}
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

                    {/* 推荐结果 */}
                    <AnimatePresence>
                        {result && result.recommendations.map((rec, index) => (
                            rec.details && (
                                <motion.div
                                    key={rec.prescription || `${rec.prescriptionName}-${index}`}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="glass-card overflow-hidden border border-gray-100/50 shadow-xl hover:shadow-2xl transition-all duration-300 group"
                                >
                                    {/* 卡片头部 */}
                                    <div className="bg-gradient-to-r from-primary/5 via-emerald-50/50 to-transparent p-6 border-b border-gray-100">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-start gap-4">
                                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center shadow-lg shadow-primary/20 text-white font-bold text-xl">
                                                    {rec.rank}
                                                </div>
                                                <div>
                                                    <h3 className="text-2xl font-bold text-gray-800 group-hover:text-primary transition-colors">
                                                        {rec.prescriptionName}
                                                    </h3>
                                                    <p className="text-sm text-gray-500 mt-1">
                                                        {rec.details.category} · {rec.details.source}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="px-4 py-2 rounded-full bg-gradient-to-r from-primary to-emerald-500 text-white text-sm font-bold shadow-lg shadow-primary/20">
                                                匹配度 {rec.score}%
                                            </div>
                                        </div>
                                    </div>

                                    {/* 卡片内容 */}
                                    <div className="p-6">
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
                                                            <span className="text-gray-400 text-xs">{herb.dosage}</span>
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

                                        {/* 查看详情按钮 */}
                                        <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
                                            <button
                                                onClick={() => setSelectedPrescription({ ...rec.details, name: rec.prescriptionName })}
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
                            <p className="text-sm text-gray-400">
                                建议您咨询专业中医师获取个性化建议
                            </p>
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

            {/* 推荐结果弹窗 */}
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
