import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, ChevronRight, Award, Sparkles, Stethoscope, ShieldAlert, AlertCircle } from 'lucide-react';
import { buildDoctorsConversionUrl } from '../utils/conversion';

/**
 * RecommendationModal - 智能辨证推荐结果弹窗
 *
 * 功能说明：
 * - 以弹窗方式展示辨证推荐结果列表
 * - 展示体质、症状摘要、方剂排名、匹配度与推荐理由
 * - 支持点击“详情”回调父组件打开方剂详情弹窗
 * - 提供空结果兜底提示与用药免责声明
 *
 * 数据流：
 * 1. 父组件传入 isOpen、result 控制显示和数据来源
 * 2. result.recommendations 渲染推荐列表卡片
 * 3. 点击详情时通过 onViewPrescription 回传方剂详情对象
 * 4. 点击遮罩或关闭按钮触发 onClose 关闭弹窗
 *
 * 依赖：
 * - framer-motion: 遮罩与弹窗动画、卡片入场动画
 * - lucide-react: 视觉图标
 *
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   result: object,
 *   onViewPrescription: (prescription: object) => void
 * }} props 组件参数
 */
const RecommendationModal = ({
    isOpen,
    onClose,
    result,
    onViewPrescription
}) => {
    const navigate = useNavigate();

    // 弹窗关闭或结果为空时不渲染
    if (!isOpen || !result) return null;

    return (
        <AnimatePresence>
            {/* 全屏遮罩层：点击关闭 */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                onClick={onClose}
            >
                {/* 弹窗主体：阻止点击冒泡，避免误关闭 */}
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden"
                    onClick={e => e.stopPropagation()}
                >
                    {/* 头部：标题、统计、关闭按钮、体质/症状摘要 */}
                    <div className="bg-gradient-to-r from-primary to-primary-light p-6 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />

                        <div className="relative z-10">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                                        <Sparkles className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold">智能辨证结果</h2>
                                        <p className="text-white/80 text-sm mt-1">
                                            为您精选了 {result.recommendations?.length || 0} 个匹配方剂
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* 体质标签 */}
                            <div className="mt-4 flex items-center gap-2">
                                <span className="px-3 py-1 bg-white/20 rounded-full text-sm">
                                    体质：{result.constitution}
                                </span>
                                {result.normalizedSymptoms?.length > 0 && (
                                    <span className="px-3 py-1 bg-white/20 rounded-full text-sm">
                                        症状：{result.normalizedSymptoms.slice(0, 3).join('、')}
                                        {result.normalizedSymptoms.length > 3 && '...'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 推荐列表区：按匹配结果展示推荐方剂 */}
                    <div className="p-6 overflow-y-auto max-h-[calc(85vh-180px)]">
                        {result.recommendations?.length > 0 ? (
                            <div className="space-y-4">
                                {result.recommendations.map((rec, index) => (
                                    <motion.div
                                        key={rec.prescriptionName}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="bg-gradient-to-r from-gray-50 to-white border border-gray-100 rounded-xl p-5 hover:shadow-lg transition-all group"
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-start gap-4">
                                                {/* 排名徽章：前三名采用差异化视觉强调 */}
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white ${index === 0 ? 'bg-gradient-to-br from-yellow-400 to-orange-500' :
                                                        index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-400' :
                                                            index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-700' :
                                                                'bg-gradient-to-br from-primary/60 to-primary'
                                                    }`}>
                                                    {index === 0 ? <Award className="w-5 h-5" /> : rec.rank}
                                                </div>

                                                <div className="flex-1">
                                                    <div className="flex flex-wrap items-center gap-2 mb-2">
                                                        <h3 className="text-xl font-bold text-gray-800">
                                                            {rec.prescriptionName}
                                                        </h3>
                                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${rec.score >= 80 ? 'bg-green-100 text-green-700' :
                                                                rec.score >= 60 ? 'bg-yellow-100 text-yellow-700' :
                                                                    'bg-gray-100 text-gray-600'
                                                            }`}>
                                                            匹配度 {rec.score}%
                                                        </span>
                                                        {rec.safetyAssessment?.blocked && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                                                                <ShieldAlert className="w-3 h-3" />
                                                                禁忌拦截
                                                            </span>
                                                        )}
                                                        {!rec.safetyAssessment?.blocked && rec.safetyAssessment?.riskLevel === 'caution' && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                                                                <AlertCircle className="w-3 h-3" />
                                                                需慎用
                                                            </span>
                                                        )}
                                                    </div>

                                                    {rec.details && (
                                                        <p className="text-sm text-gray-500 mb-2">
                                                            {rec.details.category} · {rec.details.source}
                                                        </p>
                                                    )}

                                                    {/* 推荐理由：解释该方剂为何匹配当前辨证结果 */}
                                                    <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 mt-3">
                                                        <div className="flex items-start gap-2">
                                                            <CheckCircle2 className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                                                            <p className="text-sm text-amber-800">{rec.reason}</p>
                                                        </div>
                                                    </div>

                                                    {/* 功效与组成预览：帮助用户快速判断适用性 */}
                                                    {rec.details && (
                                                        <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                                                            <div>
                                                                <span className="text-gray-500">功效：</span>
                                                                <span className="text-gray-700">{rec.details.functions}</span>
                                                            </div>
                                                            {rec.details.composition && (
                                                                <div>
                                                                    <span className="text-gray-500">组成：</span>
                                                                    <span className="text-gray-700">
                                                                        {rec.details.composition.slice(0, 3).map(h => h.herbName).join('、')}
                                                                        {rec.details.composition.length > 3 && '...'}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* 查看详情：由父组件决定后续详情展示方式 */}
                                            {rec.details && (
                                                <button
                                                    onClick={() => onViewPrescription({
                                                        ...rec.details,
                                                        name: rec.prescriptionName,
                                                        safetyAssessment: rec.safetyAssessment
                                                    })}
                                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-primary hover:text-primary-light flex items-center gap-1 text-sm font-medium"
                                                >
                                                    详情 <ChevronRight className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        ) : (
                            /* 空结果兜底 */
                            <div className="text-center py-12 text-gray-500">
                                <p>暂无匹配的推荐方剂</p>
                                <p className="text-sm mt-2">请尝试调整体质类型或症状描述</p>
                            </div>
                        )}
                    </div>

                    {/* 底部提示与导流转化区 */}
                    <div className="border-t border-gray-100 p-4 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
                        <p className="text-gray-500">以上推荐仅供参考，具体用药请遵医嘱</p>
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                navigate(
                                    buildDoctorsConversionUrl({
                                        constitution: result.constitution,
                                        symptoms: result.normalizedSymptoms,
                                        context: result.recommendations?.length
                                            ? `推荐方剂：${result.recommendations.slice(0, 2).map((r) => r.prescriptionName).join('、')}`
                                            : '',
                                        source: 'recommend'
                                    })
                                );
                            }}
                            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold shadow-sm hover:shadow transition flex items-center gap-1.5"
                        >
                            <Stethoscope className="w-4 h-4" />
                            带入辨证结果问医生
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default RecommendationModal;
