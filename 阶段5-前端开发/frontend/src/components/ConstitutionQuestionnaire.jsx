import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ChevronRight, ChevronLeft, Loader2, AlertCircle, Award } from 'lucide-react';
import './ConstitutionQuestionnaire.css';

const ConstitutionQuestionnaire = ({ onConstitutionDetected }) => {
    const [questions, setQuestions] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [evaluating, setEvaluating] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    // 加载问卷
    useEffect(() => {
        loadQuestionnaire();
    }, []);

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

    const handleAnswer = (questionId, value) => {
        setAnswers({
            ...answers,
            [questionId]: value
        });
    };

    const handleNext = () => {
        if (currentQuestion < questions.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        }
    };

    const handlePrevious = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(currentQuestion - 1);
        }
    };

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

                // 自动填充体质到父组件
                if (onConstitutionDetected) {
                    onConstitutionDetected(response.data.data.primaryConstitution);
                }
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

    const progress = ((Object.keys(answers).length / questions.length) * 100).toFixed(0);

    if (loading) {
        return (
            <div className="questionnaire-loading">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="mt-2 text-gray-600">加载问卷中...</p>
            </div>
        );
    }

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

    // 显示结果
    if (result) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="questionnaire-result"
            >
                <div className="result-header">
                    <Award className="w-12 h-12 text-primary mb-4" />
                    <h3 className="text-2xl font-bold mb-2">体质评估完成</h3>
                    <p className="text-gray-600">已为您自动填写体质信息</p>
                </div>

                <div className="result-primary">
                    <div className="constitution-badge">
                        <span className="constitution-name">{result.primaryConstitution}</span>
                        <span className="confidence-badge">置信度 {result.confidence}%</span>
                    </div>
                    <p className="constitution-description">{result.description}</p>
                </div>

                {result.secondaryConstitution && (
                    <div className="result-secondary">
                        <p className="text-sm text-gray-600">
                            次要体质倾向：<strong>{result.secondaryConstitution}</strong>
                        </p>
                    </div>
                )}

                <div className="result-scores">
                    <h4 className="text-sm font-bold text-gray-700 mb-3">各体质得分</h4>
                    <div className="score-list">
                        {result.scores.slice(0, 5).map((item, index) => (
                            <div key={item.constitution} className="score-item">
                                <span className="score-rank">#{index + 1}</span>
                                <span className="score-constitution">{item.constitution}</span>
                                <div className="score-bar-container">
                                    <div
                                        className="score-bar"
                                        style={{ width: `${(item.score / result.scores[0].score) * 100}%` }}
                                    />
                                </div>
                                <span className="score-value">{item.score}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <button
                    onClick={() => {
                        setResult(null);
                        setAnswers({});
                        setCurrentQuestion(0);
                    }}
                    className="btn btn-outline mt-4"
                >
                    重新测评
                </button>
            </motion.div>
        );
    }

    const currentQ = questions[currentQuestion];
    const isAnswered = !!answers[currentQ?.id];
    const allAnswered = Object.keys(answers).length === questions.length;

    return (
        <div className="constitution-questionnaire">
            {/* 进度条 */}
            <div className="questionnaire-progress">
                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <p className="progress-text">
                    已完成 {Object.keys(answers).length} / {questions.length} 题 ({progress}%)
                </p>
            </div>

            {/* 问题卡片 */}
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

            {/* 错误提示 */}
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

            {/* 导航按钮 */}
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
