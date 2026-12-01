import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X, Tag, BookOpen, Info, ChevronDown, ChevronUp, Stethoscope, ShieldAlert } from 'lucide-react';
import { buildDoctorsConversionUrl } from '../utils/conversion';

/**
 * PrescriptionModal - 方剂详情弹窗组件
 *
 * 功能说明：
 * - 展示方剂基础信息（名称、出处、分类、功效、主治）
 * - 支持展开中医理论解析（分类理论 + 君臣佐使配伍原则）
 * - 按“君臣佐使”对方剂组成进行分组展示
 * - 展示用法、禁忌、适宜体质等补充信息
 *
 * 数据流：
 * 1. 接收父组件传入的 prescription 对象与 onClose 回调
 * 2. 基于 prescription.composition 计算 groupedHerbs 分组结果
 * 3. 基于 prescription.category 匹配 categoryTheory 理论信息
 * 4. 点击遮罩或关闭按钮触发 onClose 关闭弹窗
 *
 * 依赖：
 * - framer-motion: 弹窗与遮罩动画
 * - lucide-react: 图标展示
 */

// 君臣佐使理论映射：控制各角色的文案与视觉主题
const roleExplanations = {
    '君药': {
        color: 'red',
        bgColor: 'bg-red-50',
        textColor: 'text-red-700',
        borderColor: 'border-red-200',
        tagBg: 'bg-red-100',
        tagText: 'text-red-600',
        title: '君药（主药）',
        description: '针对主病或主证起主要治疗作用的药物，用量较大，是方中不可缺少的核心药物。',
        principle: '体现方剂的治疗主旨'
    },
    '臣药': {
        color: 'orange',
        bgColor: 'bg-orange-50',
        textColor: 'text-orange-700',
        borderColor: 'border-orange-200',
        tagBg: 'bg-orange-100',
        tagText: 'text-orange-600',
        title: '臣药（辅药）',
        description: '辅助君药加强治疗主病或主证，或针对兼病或兼证起治疗作用的药物。',
        principle: '增强君药疗效'
    },
    '佐药': {
        color: 'blue',
        bgColor: 'bg-blue-50',
        textColor: 'text-blue-700',
        borderColor: 'border-blue-200',
        tagBg: 'bg-blue-100',
        tagText: 'text-blue-600',
        title: '佐药（协助药）',
        description: '协助君臣药治疗兼证，或抑制君臣药的毒性或烈性，或反佐药物。',
        principle: '协调药性、减毒增效'
    },
    '使药': {
        color: 'gray',
        bgColor: 'bg-gray-50',
        textColor: 'text-gray-700',
        borderColor: 'border-gray-200',
        tagBg: 'bg-gray-100',
        tagText: 'text-gray-600',
        title: '使药（引药）',
        description: '引经药引方中诸药直达病所，或调和诸药的药物，如甘草调和药性。',
        principle: '引导药力、调和药性'
    }
};

// 方剂分类理论映射：用于分类理论说明和作用机理展示
const categoryTheory = {
    '补益剂': {
        icon: '💪',
        theory: '补益剂主要用于虚证，根据"虚则补之"的原则，分为补气、补血、补阴、补阳四类。',
        mechanism: '通过补充人体气血阴阳的不足，恢复脏腑功能，增强抗病能力。'
    },
    '解表剂': {
        icon: '🌬️',
        theory: '解表剂以发散表邪为主，依"其在皮者，汗而发之"的原则，分辛温解表和辛凉解表。',
        mechanism: '通过发汗解表，宣散外邪，使邪从汗解，恢复卫外功能。'
    },
    '清热剂': {
        icon: '❄️',
        theory: '清热剂以清解里热为主，依"热者寒之"的原则，适用于里热证。',
        mechanism: '通过清热泻火、凉血解毒等作用，清除体内热邪。'
    },
    '祛湿剂': {
        icon: '💧',
        theory: '祛湿剂以化湿利水为主，适用于湿邪为患的病证。',
        mechanism: '通过燥湿健脾、利水渗湿等方法，祛除体内湿邪。'
    },
    '理气剂': {
        icon: '🌀',
        theory: '理气剂以疏畅气机为主，依"郁者达之"的原则，适用于气滞之证。',
        mechanism: '通过行气解郁、降气化痰等作用，恢复气机调畅。'
    },
    '和解剂': {
        icon: '⚖️',
        theory: '和解剂以和法为主，适用于邪在半表半里或脏腑功能失调之证。',
        mechanism: '通过调和表里、疏肝解郁等作用，调整脏腑功能平衡。'
    }
};

/**
 * 方剂详情弹窗。
 *
 * @param {{ prescription: object, onClose: () => void }} props 组件参数
 * @returns {JSX.Element | null}
 */
const PrescriptionModal = ({ prescription, onClose }) => {
    const navigate = useNavigate();
    // 中医理论解析面板默认展开
    const [showTheoryPanel, setShowTheoryPanel] = useState(true);

    // 无数据时不渲染弹窗
    if (!prescription) return null;

    // 按“君臣佐使”初始化药材分组容器
    const groupedHerbs = {
        '君药': [],
        '臣药': [],
        '佐药': [],
        '使药': [],
        '其他': []
    };

    // 遍历方剂组成并按 role 写入对应分组
    prescription.composition.forEach(item => {
        const role = item.role || '其他';
        if (groupedHerbs[role]) {
            groupedHerbs[role].push(item);
        } else {
            groupedHerbs['其他'].push(item);
        }
    });

    /**
     * 根据方剂 category 匹配理论信息。
     *
     * @returns {object|null} 分类理论对象
     */
    const getCategoryInfo = () => {
        if (!prescription.category) return null;
        for (const [key, value] of Object.entries(categoryTheory)) {
            if (prescription.category.includes(key)) {
                return { name: key, ...value };
            }
        }
        return null;
    };

    const categoryInfo = getCategoryInfo();

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            {/* 弹窗遮罩：点击遮罩关闭 */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />

            {/* 弹窗主体容器 */}
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto relative z-10"
            >
                {/* 右上角关闭按钮 */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors z-20"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="p-8">
                    {/* 标题区：名称、出处、分类 */}
                    <div className="text-center mb-8 border-b border-gray-100 pb-6">
                        <h2 className="text-3xl font-bold text-primary mb-2">{prescription.name}</h2>
                        <p className="text-gray-500">出处：{prescription.source}</p>
                        {prescription.category && (
                            <span className="inline-block mt-2 px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">
                                {prescription.category}
                            </span>
                        )}
                    </div>

                    {prescription.safetyAssessment?.warnings?.length > 0 && (
                        <div className={`mb-6 p-4 rounded-xl border space-y-1.5 ${
                            prescription.safetyAssessment.blocked
                                ? 'bg-rose-50 border-rose-200 text-rose-800'
                                : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}>
                            <div className="font-bold text-sm flex items-center gap-1.5">
                                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                                个性化用药安全警示
                            </div>
                            {prescription.safetyAssessment.warnings.map((w, idx) => (
                                <p key={idx} className="text-xs leading-relaxed">
                                    <span className="font-semibold">【{w.title}】</span>{w.message}
                                </p>
                            ))}
                            {prescription.safetyAssessment.blocked && (
                                <p className="text-xs font-bold text-rose-700 pt-1">
                                    检测到孕期或过敏禁忌，具体药材用量已自动隐藏。
                                </p>
                            )}
                        </div>
                    )}

                    {/* 功效主治区：双栏展示功效与主治标签 */}
                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                        <div className="bg-green-50 p-5 rounded-xl border border-green-100">
                            <h3 className="font-bold text-green-800 mb-3 flex items-center">
                                <Tag className="w-4 h-4 mr-2" />
                                功效
                            </h3>
                            <p className="text-green-900 font-medium text-lg">{prescription.functions}</p>
                        </div>
                        <div className="bg-blue-50 p-5 rounded-xl border border-blue-100">
                            <h3 className="font-bold text-blue-800 mb-3 flex items-center">
                                <Tag className="w-4 h-4 mr-2" />
                                主治
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {prescription.indications.map((ind, i) => (
                                    <span key={i} className="bg-white text-blue-700 px-3 py-1 rounded-full text-sm shadow-sm border border-blue-100">
                                        {ind}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 中医理论解析区：可折叠面板 */}
                    <div className="mb-8">
                        <button
                            onClick={() => setShowTheoryPanel(!showTheoryPanel)}
                            className="w-full flex items-center justify-between p-4 bg-amber-50 rounded-xl border border-amber-200 hover:bg-amber-100 transition"
                        >
                            <div className="flex items-center gap-2">
                                <BookOpen className="w-5 h-5 text-amber-700" />
                                <span className="font-bold text-amber-800">中医理论解析</span>
                            </div>
                            {showTheoryPanel ? <ChevronUp className="text-amber-700" /> : <ChevronDown className="text-amber-700" />}
                        </button>

                        {showTheoryPanel && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="mt-4 space-y-4"
                            >
                                {/* 方剂分类理论说明 */}
                                {categoryInfo && (
                                    <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-100">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="text-2xl">{categoryInfo.icon}</span>
                                            <h4 className="font-bold text-amber-900">{categoryInfo.name}理论</h4>
                                        </div>
                                        <p className="text-amber-800 text-sm mb-2">{categoryInfo.theory}</p>
                                        <p className="text-amber-700 text-sm">
                                            <span className="font-medium">作用机理：</span>{categoryInfo.mechanism}
                                        </p>
                                    </div>
                                )}

                                {/* 君臣佐使配伍原则说明 */}
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                    <h4 className="font-bold text-gray-800 mb-3 flex items-center">
                                        <Info className="w-4 h-4 mr-2" />
                                        君臣佐使配伍原则
                                    </h4>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                        {Object.entries(roleExplanations).map(([role, info]) => (
                                            <div key={role} className={`p-3 rounded-lg ${info.bgColor} border ${info.borderColor}`}>
                                                <div className={`font-bold ${info.textColor} text-sm mb-1`}>{info.title}</div>
                                                <div className="text-xs text-gray-600">{info.principle}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </div>

                    {/* 方剂组成分析：按君臣佐使分组 */}
                    <div className="mb-8">
                        <h3 className="text-xl font-bold text-gray-800 mb-4 border-l-4 border-primary pl-3">
                            方剂组成分析
                        </h3>

                        <div className="space-y-4">
                            {Object.entries(groupedHerbs).map(([role, herbs]) => {
                                if (herbs.length === 0) return null;
                                const info = roleExplanations[role] || roleExplanations['使药'];

                                return (
                                    <div key={role} className={`p-4 rounded-xl ${info.bgColor} border ${info.borderColor}`}>
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <span className={`px-3 py-1 rounded-full text-sm font-bold ${info.tagBg} ${info.tagText}`}>
                                                    {role}
                                                </span>
                                                <span className="text-sm text-gray-500">
                                                    {info.description}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-3">
                                            {herbs.map((item, i) => (
                                                <div key={i} className="flex items-center bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-100">
                                                    <span className={`font-bold ${info.textColor} mr-2`}>{item.herbName}</span>
                                                    <span className="text-gray-400 text-sm">
                                                        {prescription.safetyAssessment?.blocked ? '用量已隐' : item.dosage}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* 用法与禁忌信息区 */}
                    <div className="space-y-4 text-sm text-gray-600 bg-gray-50 p-6 rounded-xl border border-gray-200">
                        <div className="flex items-start">
                            <span className="font-bold text-gray-800 min-w-16">用法：</span>
                            <span>{prescription.usage}</span>
                        </div>
                        {prescription.cautions && (
                            <div className="flex items-start">
                                <span className="font-bold text-red-600 min-w-16">禁忌：</span>
                                <span className="text-red-600">{prescription.cautions}</span>
                            </div>
                        )}
                        {prescription.targetConstitution && prescription.targetConstitution.length > 0 && (
                            <div className="flex items-start">
                                <span className="font-bold text-gray-800 min-w-16">适宜体质：</span>
                                <div className="flex flex-wrap gap-2">
                                    {prescription.targetConstitution.map((c, i) => (
                                        <span key={i} className="px-2 py-1 bg-primary/10 text-primary rounded-full text-xs">
                                            {c}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 商业化转化承接：一键带入方剂向专业中医师咨询 */}
                    <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <div className="font-bold text-emerald-900 text-sm">
                                不确定「{prescription.name}」是否适合您当前体质？
                            </div>
                            <p className="text-xs text-emerald-700 mt-0.5">
                                方剂仅供参考，具体用药需结合舌脉与兼证加减，可携带本方咨询对症医师
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                onClose?.();
                                navigate(
                                    buildDoctorsConversionUrl({
                                        constitution: prescription.targetConstitution?.[0] || '',
                                        context: `咨询方剂：${prescription.name}`,
                                        source: 'prescription'
                                    })
                                );
                            }}
                            className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl text-sm font-bold shadow hover:shadow-md transition flex items-center justify-center gap-1.5 flex-shrink-0"
                        >
                            <Stethoscope className="w-4 h-4" />
                            找专家解读/调方
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default PrescriptionModal;
