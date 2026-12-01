import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ChevronRight, ChevronLeft, Loader2, AlertCircle, Award } from 'lucide-react';
import './ConstitutionQuestionnaire.css';

/**
 * ConstitutionQuestionnaire - 体质问卷组件
 *
 * 功能说明：
 * - 拉取体质问卷题目并按题逐步作答
 * - 支持选项后自动跳转下一题，提升答题流畅度
 * - 提供进度条、上一题/下一题导航与未答题提醒
 * - 提交答案后调用评估接口，返回主次体质与置信度分析
 * - 结果页支持“一键回填到上层表单”与“重新测评”
 *
 * 数据流：
 * 1. 组件挂载时请求 /constitution-questionnaire 获取题库
 * 2. 用户作答后写入 answers，并驱动进度与当前题切换
 * 3. 提交时将 answers 格式化为 questionId + answer 数组
 * 4. 调用 /constitution-questionnaire/evaluate 获取评估结果
 * 5. 点击“确认并填写到表单”时通过 onConstitutionDetected 向父组件回传
 *
 * 依赖：
 * - api: 来自 ../services/api，封装问卷与评估接口
 * - framer-motion: 问题切换与结果区动画
 * - lucide-react: 交互图标
 * - ConstitutionQuestionnaire.css: 组件样式
 */
const ConstitutionQuestionnaire = ({ onConstitutionDetected }) => {
    /**
     * 核心状态
     * - questions: 问卷题目列表
     * - currentQuestion: 当前题目下标
     * - answers: 用户作答映射（key: questionId, value: optionValue）
     * - loading: 题库加载状态
     * - evaluating: 提交评估状态
     * - result: 评估结果对象
     * - error: 页面错误信息
     * - jumpTimerRef: 自动跳题定时器引用（防止重复触发）
     */
    const [questions, setQuestions] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [evaluating, setEvaluating] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const jumpTimerRef = React.useRef(null);

    /**
     * 副作用：初始化问卷并在卸载时清理自动跳题定时器。
     */
    useEffect(() => {
        loadQuestionnaire();
        // 组件卸载时清除定时器
        return () => {
            if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
        };
    }, []);

    /**
     * 拉取问卷题目。
     * 接口：GET /constitution-questionnaire
     */
    const loadQuestionnaire = async () => {
        try {
            setLoading(true);
            const response = await api.get('/constitution-questionnaire');

            if (response.data.success) {
                setQuestions(response.data.data.questions);
            } else {
                setError('加载问卷失败');
            }
        } catch (err) {
            console.error('加载问卷失败:', err);
            setError('网络错误，请稍后重试');
        } finally {
            setLoading(false);
        }
    };

    /**
     * 处理单题作答。
     *
     * @param {string|number} questionId 题目 ID
     * @param {string|number} value 选项值
     */
    const handleAnswer = (questionId, value) => {
        setAnswers({
            ...answers,
            [questionId]: value
        });

        // 清除之前的跳转定时器，防止快速点击导致的卡顿或多次跳转
        if (jumpTimerRef.current) {
            clearTimeout(jumpTimerRef.current);
        }

        // 自动跳转到下一题（延迟 150ms 让用户看到选中效果）
        if (currentQuestion < questions.length - 1) {
            jumpTimerRef.current = setTimeout(() => {
                setCurrentQuestion(prev => prev + 1);
                jumpTimerRef.current = null;
            }, 150);
        }
    };

    /**
     * 切换到下一题（手动导航）。
     */
    const handleNext = () => {
        if (currentQuestion < questions.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        }
    };

    /**
     * 切换到上一题（手动导航）。
     */
    const handlePrevious = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(currentQuestion - 1);
        }
    };

    /**
     * 提交问卷并获取体质评估结果。
     *
     * 提交流程：
     * 1. 检查是否存在未答题目
     * 2. 将 answers 转换为接口需要的数组结构
     * 3. 调用评估接口并保存 result
     */
    const handleSubmit = async () => {
        // 检查是否完成所有问题
        const unanswered = questions.filter(q => !answers[q.id]);
        if (unanswered.length > 0) {
            setError(`还有 ${unanswered.length} 个问题未回答`);
            return;
        }

        try {
            setEvaluating(true);
            setError(null);

            // 格式化答案
            const formattedAnswers = questions.map(q => ({
                questionId: q.id,
                answer: answers[q.id]
            }));

            const response = await api.post('/constitution-questionnaire/evaluate', {
                answers: formattedAnswers
            });

            if (response.data.success) {
                setResult(response.data.data);
                try {
                    localStorage.setItem('tcm_latest_assessment_report', JSON.stringify({
                        ...response.data.data,
                        evaluatedAt: new Date().toISOString()
                    }));
                } catch {
                    // ignore storage errors
                }
                // 不再自动填充，等用户点击"确认并填写到表单"按钮
            } else {
                setError('评估失败，请重试');
            }
        } catch (err) {
            console.error('评估问卷失败:', err);
            setError('评估失败，请稍后重试');
        } finally {
            setEvaluating(false);
        }
    };

    // 作答进度百分比（0~100）
    const progress = ((Object.keys(answers).length / questions.length) * 100).toFixed(0);

    // 加载态：题库拉取中
    if (loading) {
        return (
            <div className="questionnaire-loading">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="mt-2 text-gray-600">加载问卷中...</p>
            </div>
        );
    }

    // 错误态（无结果时）：显示错误提示与重试按钮
    if (error && !result) {
        return (
            <div className="questionnaire-error">
                <AlertCircle className="w-8 h-8 text-red-500" />
                <p className="mt-2 text-red-600">{error}</p>
                <button onClick={loadQuestionnaire} className="btn btn-primary mt-4">
                    重新加载
                </button>
            </div>
        );
    }

    // 结果态：展示体质评估结果与回填操作
    if (result) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="questionnaire-result"
            >
                {/* 评估完成标题 */}
                <div className="result-header">
                    <Award className="w-16 h-16 text-primary mb-4" />
                    <h2 className="text-3xl font-bold mb-2 text-gray-800">🎯 体质评估结果</h2>
                    <p className="text-gray-600">根据您的问卷回答，我们为您分析了最匹配的体质类型</p>
                </div>

                {/* 主要体质结果卡片 - 类似方剂推荐的展示 */}
                <div className="result-primary-card">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h3 className="text-3xl font-bold text-gray-900">
                                    {result.primaryConstitution}
                                </h3>
                                <span className="px-3 py-1.5 bg-green-100 text-green-700 text-base rounded-full font-bold">
                                    匹配度 {result.confidence}%
                                </span>
                            </div>
                            <p className="text-sm text-gray-500">主要体质类型</p>
                        </div>
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-xl">
                            1
                        </div>
                    </div>

                    {/* 判断依据 */}
                    <div className="mb-4 bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                        <h4 className="text-sm font-bold text-yellow-900 mb-2 flex items-center">
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            判断依据
                        </h4>
                        <p className="text-sm text-yellow-900 leading-relaxed">
                            根据您的{questions.length}道问卷回答，系统通过加权评分算法分析，您在<strong>{result.primaryConstitution}</strong>相关症状上的得分最高，
                            表现出明显的该体质特征。置信度为<strong>{result.confidence}%</strong>，
                            {result.confidence >= 50 ? '判断结果较为可靠' : '建议结合专业医师诊断'}。
                        </p>
                    </div>

                    {/* 体质描述 */}
                    <div className="mb-4">
                        <h4 className="text-sm font-bold text-gray-700 mb-2">体质特征</h4>
                        <p className="text-gray-700 leading-relaxed">{result.description}</p>
                    </div>

                    {/* 次要体质 */}
                    {result.secondaryConstitution && (
                        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <p className="text-sm text-blue-900">
                                <strong>次要体质倾向：</strong>{result.secondaryConstitution}
                                <span className="ml-2 text-xs text-blue-700">（您也表现出该体质的部分特征）</span>
                            </p>
                        </div>
                    )}

                    {/* 各体质倾向程度 */}
                    <div className="result-scores-section">
                        <h4 className="text-sm font-bold text-gray-700 mb-2">📊 各体质倾向程度</h4>
                        <p className="text-xs text-gray-500 mb-4">
                            根据您的问卷回答，以下是您在各体质上的倾向程度（百分比越高，该体质特征越明显）
                        </p>
                        <div className="score-list">
                            {result.scores.map((item, index) => {
                                const percentage = Math.round((item.score / result.scores[0].score) * 100);
                                let tendencyLevel = '', tendencyColor = '';
                                if (percentage >= 90) { tendencyLevel = '极强倾向'; tendencyColor = 'text-red-600'; }
                                else if (percentage >= 70) { tendencyLevel = '较强倾向'; tendencyColor = 'text-orange-600'; }
                                else if (percentage >= 50) { tendencyLevel = '中等倾向'; tendencyColor = 'text-yellow-600'; }
                                else if (percentage >= 30) { tendencyLevel = '较弱倾向'; tendencyColor = 'text-blue-600'; }
                                else { tendencyLevel = '极弱倾向'; tendencyColor = 'text-gray-500'; }
                                return (
                                    <div
                                        key={item.constitution}
                                        className={`score-item ${index === 0 ? 'score-item-primary' : ''}`}
                                    >
                                        <span className={`score-rank ${index === 0 ? 'score-rank-first' : ''}`}>
                                            #{index + 1}
                                        </span>
                                        <span className={`score-constitution ${index === 0 ? 'font-bold' : ''}`}>
                                            {item.constitution}
                                        </span>
                                        <div className="score-bar-container">
                                            <div
                                                className={`score-bar ${index === 0 ? 'score-bar-primary' : ''}`}
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                        <span className={`score-value ${index === 0 ? 'font-bold text-primary' : ''}`}>
                                            {percentage}%
                                        </span>
                                        <span className={`text-xs ml-2 ${tendencyColor} font-medium`}>
                                            {tendencyLevel}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* 结果说明 */}
                        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <p className="text-xs text-blue-900 leading-relaxed">
                                <strong>💡 结果说明：</strong>
                                {result.scores[0].score / result.scores[1].score > 1.3 ? (
                                    <>您的<strong>{result.primaryConstitution}</strong>特征非常明显，建议重点关注该体质的调理方案。</>
                                ) : result.scores[0].score / result.scores[1].score > 1.1 ? (
                                    <>您的<strong>{result.primaryConstitution}</strong>特征较为突出，同时也表现出其他体质的部分特征，属于<strong>偏颇体质</strong>。</>
                                ) : (
                                    <>您的多个体质得分接近，属于<strong>混合型体质</strong>，建议综合考虑前3种体质的调理建议。</>
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* 操作按钮：回填体质/重新测评 */}
                <div className="result-actions">
                    <button
                        onClick={() => {
                            if (onConstitutionDetected) {
                                onConstitutionDetected(result.primaryConstitution);
                            }
                        }}
                        className="btn btn-primary flex-1"
                    >
                        <CheckCircle2 className="w-5 h-5 mr-2" />
                        确认并填写到表单
                    </button>
                    <button
                        onClick={() => {
                            setResult(null);
                            setAnswers({});
                            setCurrentQuestion(0);
                        }}
                        className="btn btn-outline"
                    >
                        重新测评
                    </button>
                </div>

                {/* 免责声明：结果仅作参考 */}
                <div className="result-disclaimer">
                    <p className="text-xs text-gray-500 text-center">
                        ⚠️ 本评估结果仅供参考，基于标准化问卷评估。建议结合专业中医师的望闻问切综合诊断。
                    </p>
                </div>
            </motion.div>
        );
    }

    const currentQ = questions[currentQuestion];
    const isAnswered = !!answers[currentQ?.id];
    const allAnswered = Object.keys(answers).length === questions.length;

    return (
        <div className="constitution-questionnaire">
            {/* 顶部进度区：已答题数 + 百分比 */}
            <div className="questionnaire-progress">
                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <p className="progress-text">
                    已完成 {Object.keys(answers).length} / {questions.length} 题 ({progress}%)
                </p>
            </div>

            {/* 当前题卡片：题干 + 选项列表 */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentQuestion}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="question-card"
                >
                    <div className="question-number">
                        第 {currentQuestion + 1} 题 / 共 {questions.length} 题
                    </div>
                    <h3 className="question-text">{currentQ?.question}</h3>

                    <div className="options-container">
                        {currentQ?.options.map(option => (
                            <button
                                key={option.value}
                                onClick={() => handleAnswer(currentQ.id, option.value)}
                                className={`option-button ${answers[currentQ.id] === option.value ? 'selected' : ''}`}
                            >
                                <div className="option-radio">
                                    {answers[currentQ.id] === option.value && (
                                        <CheckCircle2 className="w-5 h-5" />
                                    )}
                                </div>
                                <span className="option-label">{option.label}</span>
                            </button>
                        ))}
                    </div>
                </motion.div>
            </AnimatePresence>

            {/* 运行期错误提示（如未答完直接提交） */}
            {error && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="error-message"
                >
                    <AlertCircle className="w-4 h-4" />
                    <span>{error}</span>
                </motion.div>
            )}

            {/* 底部导航按钮：上一题 / 下一题 / 完成测评 */}
            <div className="navigation-buttons">
                <button
                    onClick={handlePrevious}
                    disabled={currentQuestion === 0}
                    className="btn btn-outline"
                >
                    <ChevronLeft className="w-5 h-5 mr-1" />
                    上一题
                </button>

                {currentQuestion < questions.length - 1 ? (
                    <button
                        onClick={handleNext}
                        disabled={!isAnswered}
                        className="btn btn-primary"
                    >
                        下一题
                        <ChevronRight className="w-5 h-5 ml-1" />
                    </button>
                ) : (
                    <button
                        onClick={handleSubmit}
                        disabled={!allAnswered || evaluating}
                        className="btn btn-primary"
                    >
                        {evaluating ? (
                            <>
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                评估中...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="w-5 h-5 mr-2" />
                                完成测评
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
};

export default ConstitutionQuestionnaire;
