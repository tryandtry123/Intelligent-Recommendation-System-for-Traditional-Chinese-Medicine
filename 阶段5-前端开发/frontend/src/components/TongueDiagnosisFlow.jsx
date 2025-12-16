import React, { useState } from 'react';
import { Camera, Upload, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';
import './TongueDiagnosisFlow.css';

const TongueDiagnosisFlow = ({ onConstitutionDetected }) => {
    const [step, setStep] = useState(1); // 1: 上传, 2: 问卷, 3: 结果
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState('');
    const [loading, setLoading] = useState(false);
    const [sessionId, setSessionId] = useState('');
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    // 处理图片选择
    const handleImageSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            // 验证文件大小 (5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert('图片过大，请选择小于5MB的图片');
                return;
            }

            // 验证文件类型
            if (!file.type.startsWith('image/')) {
                alert('请选择图片文件');
                return;
            }

            setImage(file);
            setPreview(URL.createObjectURL(file));
            setError('');
        }
    };

    // 步骤1：上传图片
    const handleUpload = async () => {
        if (!image) return;

        setLoading(true);
        setError('');

        try {
            const formData = new FormData();
            formData.append('image', image);

            const response = await api.post('/tongue-analysis/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success) {
                setSessionId(response.data.sessionId);
                setQuestions(response.data.questions);
                setAnswers(new Array(response.data.questions.length).fill(null));
                setStep(2);
            } else {
                throw new Error(response.data.message || '上传失败');
            }
        } catch (error) {
            console.error('上传失败:', error);
            setError(error.response?.data?.message || '图片上传失败，请重试');
        } finally {
            setLoading(false);
        }
    };

    // 步骤2：提交问卷
    const handleSubmitQuestionnaire = async () => {
        // 检查是否所有问题都已回答
        if (answers.some(a => a === null)) {
            setError('请回答所有问题');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const answerList = questions.map((q, index) => ({
                question_id: q.question_id,
                answer: answers[index]
            }));

            const response = await api.post('/tongue-analysis/report', {
                sessionId,
                answers: answerList
            });

            if (response.data.success) {
                setResult(response.data);
                setStep(3);

                // 自动填充体质到父组件
                if (onConstitutionDetected) {
                    onConstitutionDetected(response.data.constitution);
                }
            } else {
                throw new Error(response.data.message || '提交失败');
            }
        } catch (error) {
            console.error('提交失败:', error);
            setError(error.response?.data?.message || '提交失败，请重试');
        } finally {
            setLoading(false);
        }
    };

    // 重新开始
    const handleReset = () => {
        setStep(1);
        setImage(null);
        setPreview('');
        setSessionId('');
        setQuestions([]);
        setAnswers([]);
        setResult(null);
        setError('');
    };

    return (
        <div className="tongue-diagnosis-container">
            <div className="tongue-diagnosis-header">
                <Camera className="header-icon" />
                <h3 className="header-title">AI舌诊辅助</h3>
                <span className="header-badge">步骤 {step}/3</span>
            </div>

            {error && (
                <div className="error-message">
                    <XCircle className="error-icon" />
                    <span>{error}</span>
                </div>
            )}

            {/* 步骤1: 上传图片 */}
            {step === 1 && (
                <div className="upload-section">
                    {!preview ? (
                        <label className="upload-area">
                            <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={handleImageSelect}
                                className="upload-input"
                            />
                            <div className="upload-content">
                                <Upload className="upload-icon" />
                                <p className="upload-text">点击上传舌头照片</p>
                                <p className="upload-hint">建议在自然光下拍摄，图片小于5MB</p>
                            </div>
                        </label>
                    ) : (
                        <div className="preview-section">
                            <img src={preview} alt="舌头照片" className="preview-image" />
                            <div className="preview-actions">
                                <button
                                    onClick={handleUpload}
                                    disabled={loading}
                                    className="btn btn-primary"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="btn-icon animate-spin" />
                                            分析中...
                                        </>
                                    ) : (
                                        '开始分析'
                                    )}
                                </button>
                                <button
                                    onClick={() => {
                                        setPreview('');
                                        setImage(null);
                                    }}
                                    className="btn btn-secondary"
                                    disabled={loading}
                                >
                                    重新上传
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* 步骤2: 回答问题 */}
            {step === 2 && (
                <div className="questionnaire-section">
                    <p className="questionnaire-intro">请回答以下问题以获得更准确的诊断：</p>
                    <div className="questions-list">
                        {questions.map((q, index) => (
                            <div key={q.question_id} className="question-item">
                                <p className="question-text">
                                    {index + 1}. {q.question}
                                </p>
                                <div className="options-group">
                                    {q.options.map(option => (
                                        <button
                                            key={option}
                                            onClick={() => {
                                                const newAnswers = [...answers];
                                                newAnswers[index] = option;
                                                setAnswers(newAnswers);
                                                setError('');
                                            }}
                                            className={`option-btn ${answers[index] === option ? 'option-btn-selected' : ''
                                                }`}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    <button
                        onClick={handleSubmitQuestionnaire}
                        disabled={loading || answers.some(a => a === null)}
                        className="btn btn-primary btn-full"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="btn-icon animate-spin" />
                                分析中...
                            </>
                        ) : (
                            '提交问卷'
                        )}
                    </button>
                </div>
            )}

            {/* 步骤3: 显示结果 */}
            {step === 3 && result && (
                <div className="result-section">
                    <div className="result-card success">
                        <div className="result-header">
                            <CheckCircle2 className="result-icon" />
                            <div className="result-content">
                                <p className="result-title">诊断完成！</p>
                                <p className="result-constitution">
                                    体质类型：<span className="constitution-name">{result.constitution}</span>
                                </p>
                                {result.report?.suggestions && (
                                    <div className="result-suggestions">
                                        <strong>调理建议：</strong>
                                        <p>{result.report.suggestions}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handleReset}
                        className="btn btn-secondary btn-full"
                    >
                        重新诊断
                    </button>
                </div>
            )}

            {/* 免责声明 */}
            <div className="disclaimer">
                <p>
                    ⚠️ 免责声明：AI舌诊仅供参考，不作为医疗诊断依据，如有不适请咨询专业医师。
                </p>
            </div>
        </div>
    );
};

export default TongueDiagnosisFlow;
