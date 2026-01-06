import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'framer-motion';
import { User, Mail, Calendar, UserCircle, Save, AlertCircle, CheckCircle2, Heart, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

// 体质描述和颜色映射
const constitutionInfo = {
    '平和质': { color: 'green', emoji: '🌿', desc: '阴阳气血调和，体质平衡' },
    '气虚质': { color: 'amber', emoji: '💨', desc: '气力不足，容易疲乏' },
    '阳虚质': { color: 'blue', emoji: '❄️', desc: '阳气不足，畏寒怕冷' },
    '阴虚质': { color: 'orange', emoji: '🔥', desc: '阴液亏少，口干手热' },
    '痰湿质': { color: 'slate', emoji: '💧', desc: '痰湿凝聚，体形偏胖' },
    '湿热质': { color: 'yellow', emoji: '🌡️', desc: '湿热内蕴，面油易痘' },
    '血瘀质': { color: 'purple', emoji: '🩸', desc: '血行不畅，肤色晦暗' },
    '气郁质': { color: 'indigo', emoji: '😔', desc: '气机郁滞，情绪低落' },
    '特禀质': { color: 'pink', emoji: '🌸', desc: '先天禀赋异常，易过敏' }
};

const Profile = () => {
    const { user, updateProfile } = useAuth();
    const [formData, setFormData] = useState({
        username: '',
        constitution: '',
        profile: {
            gender: '',
            age: '',
            avatar: ''
        }
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        if (user) {
            setFormData({
                username: user.username || '',
                constitution: user.constitution || '',
                profile: {
                    gender: user.profile?.gender || '',
                    age: user.profile?.age || '',
                    avatar: user.profile?.avatar || '/avatars/default.jpg'
                }
            });
        }
    }, [user]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name.startsWith('profile.')) {
            const field = name.split('.')[1];
            setFormData(prev => ({
                ...prev,
                profile: {
                    ...prev.profile,
                    [field]: value
                }
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            await updateProfile(formData);
            setMessage({ type: 'success', text: '个人资料更新成功！' });
        } catch (error) {
            setMessage({
                type: 'error',
                text: error.response?.data?.message || '更新失败，请稍后再试。'
            });
        } finally {
            setLoading(false);
        }
    };

    // 获取用户体质信息
    const selectedConstitution = formData.constitution;
    const constitutionData = selectedConstitution ? constitutionInfo[selectedConstitution] : null;

    // 体质选项列表
    const constitutionOptions = [
        '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
        '湿热质', '血瘀质', '气郁质', '特禀质'
    ];

    return (
        <div className="max-w-4xl mx-auto py-12 px-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-8 md:p-12"
            >
                <div className="flex items-center gap-4 mb-10 border-b border-gray-100 pb-6">
                    <div className="p-3 bg-primary/10 rounded-2xl">
                        <UserCircle className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">个人资料</h1>
                        <p className="text-gray-500">管理您的账户信息和个人偏好</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-8">
                    {/* 体质选择区域 */}
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-4">
                            <Heart className="w-5 h-5 text-primary" />
                            <h2 className="text-lg font-bold text-gray-800">我的体质</h2>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                            {/* 体质下拉选择 */}
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700">
                                    体质类型
                                </label>
                                <select
                                    name="constitution"
                                    value={formData.constitution || ''}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-white cursor-pointer"
                                >
                                    <option value="">请选择体质...</option>
                                    {constitutionOptions.map(option => (
                                        <option key={option} value={option}>
                                            {constitutionInfo[option]?.emoji} {option}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-gray-400">
                                    可通过「智能辨证」测试获取，或手动选择
                                </p>
                            </div>

                            {/* 体质描述展示 */}
                            <div className="flex items-center">
                                {constitutionData ? (
                                    <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/5 border border-primary/10 w-full">
                                        <span className="text-3xl">{constitutionData.emoji}</span>
                                        <div>
                                            <h3 className="font-bold text-gray-800">{selectedConstitution}</h3>
                                            <p className="text-sm text-gray-600">{constitutionData.desc}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 w-full text-center">
                                        <p className="text-gray-400 text-sm">选择体质后显示描述</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 基本信息 */}
                    <div className="grid md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <User className="w-4 h-4" />
                                用户名
                            </label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                placeholder="请输入用户名"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <Mail className="w-4 h-4" />
                                电子邮箱
                            </label>
                            <input
                                type="email"
                                value={user?.email}
                                disabled
                                className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed outline-none"
                            />
                            <p className="text-[10px] text-gray-400">邮箱地址暂不支持修改</p>
                        </div>
                    </div>

                    {/* 详细资料 */}
                    <div className="grid md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                年龄
                            </label>
                            <input
                                type="number"
                                name="profile.age"
                                value={formData.profile.age}
                                onChange={handleChange}
                                min="1"
                                max="120"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                placeholder="请输入年龄"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <UserCircle className="w-4 h-4" />
                                性别
                            </label>
                            <div className="flex gap-4">
                                {['男', '女', '其他'].map((option) => (
                                    <label key={option} className="flex-1">
                                        <input
                                            type="radio"
                                            name="profile.gender"
                                            value={option}
                                            checked={formData.profile.gender === option}
                                            onChange={handleChange}
                                            className="sr-only peer"
                                        />
                                        <div className="text-center py-3 rounded-xl border border-gray-200 cursor-pointer peer-checked:bg-primary/10 peer-checked:border-primary peer-checked:text-primary hover:bg-gray-50 transition-all">
                                            {option}
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 提示信息 */}
                    {message.text && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className={`flex items-center gap-3 p-4 rounded-xl ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
                                }`}
                        >
                            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                            <span className="text-sm font-medium">{message.text}</span>
                        </motion.div>
                    )}

                    {/* 提交按钮 */}
                    <div className="pt-6">
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full md:w-auto px-10 py-4 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 ${loading ? 'opacity-70 cursor-not-allowed' : ''
                                }`}
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Save className="w-5 h-5" />
                            )}
                            保存修改
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};

export default Profile;
