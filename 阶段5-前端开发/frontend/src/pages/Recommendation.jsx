import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2, AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react';
import ConstitutionQuestionnaire from '../components/ConstitutionQuestionnaire';
import PrescriptionModal from '../components/PrescriptionModal';

const Recommendation = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        constitution: '',
        symptoms: ''
    });
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [showQuestionnaire, setShowQuestionnaire] = useState(false);
    const [selectedPrescription, setSelectedPrescription] = useState(null);

    // 处理问卷自动填充体质
    const handleConstitutionDetected = (constitution) => {
        setFormData({ ...formData, constitution });
        setShowQuestionnaire(false);
    };

    const constitutions = [
        '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
        '湿热质', '血瘀质', '气郁质', '特禀质'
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
            // 将症状字符串按逗号或空格分割成数组
            const symptomList = formData.symptoms
                .split(/[,，\s]+/)
                .filter(s => s.trim().length > 0);

            const response = await api.post('/recommend', {
                constitution: formData.constitution,
                symptoms: symptomList
            });

            if (response.data.success) {
                setResult(response.data.data);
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
        <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
                <h1 className="text-4xl font-bold mb-4">智能辨证推荐</h1>
                <p className="text-gray-600">
                    基于您的体质特征与当前症状，为您匹配最适合的经典方剂。
                </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 items-start">
                {/* 左侧：输入表单 */}
                <div className="md:col-span-1">
                    <div className="glass-card p-6 sticky top-24">
                        <h2 className="text-xl font-bold mb-6 flex items-center">
                            <Search className="w-5 h-5 mr-2 text-primary" />
                            辨证参数
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    体质类型 <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={formData.constitution}
                                    onChange={(e) => setFormData({ ...formData, constitution: e.target.value })}
                                    className="w-full p-3 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                >
                                    <option value="">请选择体质...</option>
                                    {constitutions.map(c => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>

                                {/* 体质自测问卷按钮 */}
                                <div className="mt-12 flex items-center gap-3">
                                    <div className="flex-1"></div> {/* 占位1 */}
                                    <div className="flex-1"></div> {/* 占位2 */}
                                    <div className="flex-1"></div> {/* 占位3 - 把按钮挤得更右 */}
                                    <button
                                        type="button"
                                        onClick={() => setShowQuestionnaire(!showQuestionnaire)}
                                        className="btn btn-outline inline-flex items-center gap-2 py-3 px-5 text-sm font-medium"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                                        </svg>
                                        {showQuestionnaire ? '收起问卷' : '完成体质自测'}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    主要症状
                                </label>
                                <textarea
                                    value={formData.symptoms}
                                    onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                                    placeholder="例如：乏力，食欲不振，失眠..."
                                    rows="4"
                                    className="w-full p-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    多个症状请用逗号或空格分隔
                                </p>
                            </div>

                            {error && (
                                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-start">
                                    <AlertCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full btn btn-primary py-3 flex items-center justify-center"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                        分析中...
                                    </>
                                ) : (
                                    '开始分析'
                                )}
                            </button>
                        </form>
                    </div>
                </div>

                {/* 右侧：问卷或推荐结果 */}
                <div className="md:col-span-2 space-y-6">
                    {/* 显示问卷 */}
                    {showQuestionnaire && (
                        <div className="glass-card p-6">
                            <ConstitutionQuestionnaire onConstitutionDetected={handleConstitutionDetected} />
                        </div>
                    )}

                    {/* 显示推荐结果 */}
                    {!showQuestionnaire && !result && !loading && (
                        <div className="glass-card p-12 text-center text-gray-400 border-dashed">
                            <Search className="w-16 h-16 mx-auto mb-4 opacity-20" />
                            <p>请在左侧填写信息以获取推荐方案</p>
                            <p className="text-sm mt-2">或点击"完成体质自测问卷"按钮进行体质评估</p>
                        </div>
                    )}

                    <AnimatePresence>
                        {result && result.recommendations.map((rec, index) => (
                            rec.details && (
                                <motion.div
                                    key={rec.prescription || `${rec.prescriptionName}-${index}`}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="glass-card p-6 border-l-4 border-l-primary hover:shadow-xl transition-shadow"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <div className="flex items-center gap-3 mb-1">
                                                <h3 className="text-2xl font-bold text-gray-800">
                                                    {rec.prescriptionName}
                                                </h3>
                                                <span className="px-2 py-1 bg-green-100 text-primary text-xs rounded-full font-medium">
                                                    匹配度 {rec.score}%
                                                </span>
                                            </div>
                                            <p className="text-sm text-gray-500">
                                                {rec.details.category} · {rec.details.source}
                                            </p>
                                        </div>
                                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-lg">
                                            {rec.rank}
                                        </div>
                                    </div>

                                    <div className="mb-6 bg-yellow-50/50 p-4 rounded-lg border border-yellow-100">
                                        <h4 className="text-sm font-bold text-yellow-800 mb-1 flex items-center">
                                            <CheckCircle2 className="w-4 h-4 mr-2" />
                                            推荐理由
                                        </h4>
                                        <p className="text-sm text-yellow-900/80 leading-relaxed">
                                            {rec.reason}
                                        </p>
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-6 text-sm">
                                        <div>
                                            <span className="block font-bold text-gray-700 mb-2">功效主治</span>
                                            <p className="text-gray-600 mb-2">
                                                <span className="font-medium">功效：</span>{rec.details.functions}
                                            </p>
                                            <div className="flex flex-wrap gap-1">
                                                {rec.details.indications.map((ind, i) => (
                                                    <span key={i} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                                                        {ind}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <span className="block font-bold text-gray-700 mb-2">方剂组成</span>
                                            <div className="flex flex-wrap gap-2">
                                                {rec.details.composition.map((herb, i) => (
                                                    <div key={i} className="flex items-center bg-white border border-gray-100 rounded px-2 py-1 shadow-sm">
                                                        <span className="text-primary font-medium mr-1">{herb.herbName}</span>
                                                        <span className="text-gray-400 text-xs">{herb.dosage}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
                                        <button
                                            onClick={() => setSelectedPrescription({ ...rec.details, name: rec.prescriptionName })}
                                            className="text-primary hover:text-primary-light text-sm font-medium flex items-center transition-colors"
                                        >
                                            查看方剂详情 <ChevronRight className="w-4 h-4 ml-1" />
                                        </button>
                                    </div>
                                </motion.div>
                            )
                        ))}

                    </AnimatePresence>

                    {result && result.recommendations.length === 0 && (
                        <div className="glass-card p-8 text-center">
                            <p className="text-gray-600">
                                抱歉，暂未找到匹配您体质的方剂。建议您咨询专业医师。
                            </p>
                        </div>
                    )}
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
        </div>
    );
};

export default Recommendation;
