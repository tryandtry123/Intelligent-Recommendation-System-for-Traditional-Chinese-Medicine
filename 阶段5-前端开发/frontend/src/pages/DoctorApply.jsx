/**
 * DoctorApply - 医生入驻申请表单页面
 *
 * 功能说明：
 * - 面向有意入驻平台的医生，提供完整的入驻申请表单
 * - 支持动态添加/删除擅长领域（预设标签 + 自定义输入）
 * - 提交前做业务校验：简介至少 50 字、至少添加一个擅长领域
 * - 提交成功后显示申请已受理提示页
 * - 申请提交至后端后由管理员在 AdminDoctors 页面审核
 *
 * 数据流：
 * 1. 用户填写表单各字段（基本信息、工作信息、擅长领域、简介、联系方式、问诊设置）
 * 2. 点击提交按钮后进行前端校验（简介字数 + 擅长领域数量）
 * 3. 校验通过后调用 doctorsAPI.applyDoctor 提交申请
 * 4. 成功后切换至 success 状态，显示受理成功提示页
 * 5. 用户可点击"返回医生列表"跳转
 *
 * 依赖：
 * - doctorsAPI: 来自 ../services/api，封装了医生入驻申请接口
 * - framer-motion: 用于错误提示的淡入淡出动画和成功页的缩放入场动画
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import {
    Stethoscope, User, Building2, Award, BookOpen,
    Phone, Mail, FileText, DollarSign, ArrowLeft,
    CheckCircle, AlertCircle, Loader2, Plus, X
} from 'lucide-react';

/**
 * 医生入驻申请表单组件
 *
 * 状态说明：
 * - formData: 表单数据对象，包含 name/title/hospital/department/specialties 等所有字段
 * - loading: 提交中状态，控制按钮禁用和加载动画
 * - success: 提交成功状态，为 true 时显示成功提示页面
 * - error: 错误提示文案，为空字符串时隐藏错误提示
 * - newSpecialty: 自定义擅长领域输入框的临时值
 *
 * 预设数据：
 * - titles: 职称下拉选项数组
 * - commonSpecialties: 预设擅长领域快速标签数组
 */
const DoctorApply = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        title: '主治医师',
        hospital: '',
        department: '中医科',
        specialties: [],
        experience: '',
        introduction: '',
        phone: '',
        email: '',
        licenseNumber: '',
        consultationFee: 0
    });

    /** 自定义擅长领域的输入框临时值 */
    const [newSpecialty, setNewSpecialty] = useState('');

    /** 职称选项：主任医师 → 住院医师，由高到低排列 */
    const titles = ['主任医师', '副主任医师', '主治医师', '住院医师', '中医师'];
    /** 预设擅长领域快速标签，减少用户输入成本 */
    const commonSpecialties = ['脾胃病', '月经不调', '失眠', '颈椎病', '体质调理', '湿疹', '痤疮', '糖尿病'];

    /**
     * 通用表单字段变化处理
     * @param {Event} e - 原生 change 事件对象
     */
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    /**
     * 添加擅长领域
     *
     * @param {string} specialty - 要添加的擅长领域名称
     *
     * 去重逻辑：已存在则不重复添加
     * 添加后清空 newSpecialty 输入框
     */
    const addSpecialty = (specialty) => {
        if (specialty && !formData.specialties.includes(specialty)) {
            setFormData(prev => ({
                ...prev,
                specialties: [...prev.specialties, specialty]
            }));
        }
        setNewSpecialty('');
    };

    /**
     * 移除擅长领域
     * @param {string} specialty - 要移除的擅长领域名称
     */
    const removeSpecialty = (specialty) => {
        setFormData(prev => ({
            ...prev,
            specialties: prev.specialties.filter(s => s !== specialty)
        }));
    };

    /**
     * 提交申请表单
     *
     * 校验规则：
     * 1. 个人简介至少 50 字
     * 2. 至少添加一个擅长领域
     *
     * 调用接口：POST /api/doctors/apply
     * 请求体：formData（experience 和 consultationFee 转为数字类型）
     *
     * 成功后切换 success 状态显示受理成功页
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.introduction.length < 50) {
            setError('个人简介至少需要50字');
            return;
        }

        if (formData.specialties.length === 0) {
            setError('请至少添加一个擅长领域');
            return;
        }

        try {
            setLoading(true);
            const res = await doctorsAPI.applyDoctor({
                ...formData,
                experience: Number(formData.experience),
                consultationFee: Number(formData.consultationFee)
            });

            if (res.data.success) {
                setSuccess(true);
            }
        } catch (err) {
            setError(err.response?.data?.message || '提交失败，请重试');
        } finally {
            setLoading(false);
        }
    };

    /** 提交成功后的受理成功提示页面 */
    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl"
            >
                <div className="w-20 h-20 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2">申请已提交</h2>
                <p className="text-gray-600 mb-6">
                    我们将在 1-3 个工作日内审核您的申请，<br />
                    审核结果将通过邮件/短信通知您。
                </p>
                <button
                    onClick={() => navigate('/doctors')}
                    className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition"
                >
                    返回医生列表
                </button>
            </motion.div>
        </div>
        );
    }

    /**
     * 申请表单主体
     *
     * 表单分区：
     * 1. 基本信息：姓名 + 职称
     * 2. 工作信息：医院 + 科室 + 从业年限 + 执业证号
     * 3. 擅长领域：预设标签（可点选）+ 自定义输入
     * 4. 个人简介：多行文本，最少 50 字
     * 5. 联系方式：手机号 + 邮箱
     * 6. 问诊设置：问诊费用（0 为免费）
     */
    return (
        <div className="min-h-screen pb-20 bg-gray-50">
            {/* 页面顶部渐变背景 Banner */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-8 px-4">
                <div className="container mx-auto">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-emerald-100 hover:text-white mb-4"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        返回
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white/20 rounded-2xl">
                            <Stethoscope className="w-10 h-10" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold">医生入驻申请</h1>
                            <p className="text-emerald-100">加入我们，为更多患者提供专业服务</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 表单主体 */}
            <div className="container mx-auto px-4 -mt-4">
                <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg p-6">
                    {/* 错误提示区：AnimatePresence 实现淡入淡出 */}
                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="mb-4 p-4 bg-red-50 text-red-600 rounded-xl flex items-center gap-2"
                            >
                                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                {error}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* 分区一：基本信息 */}
                    <div className="mb-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <User className="w-5 h-5 text-emerald-600" />
                            基本信息
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">姓名 *</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                    placeholder="请输入真实姓名"
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">职称 *</label>
                                <select
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                >
                                    {titles.map(t => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* 分区二：工作信息 */}
                    <div className="mb-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-emerald-600" />
                            工作信息
                        </h3>
                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">医院 *</label>
                                <input
                                    type="text"
                                    name="hospital"
                                    value={formData.hospital}
                                    onChange={handleChange}
                                    required
                                    placeholder="所在医院名称"
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">科室</label>
                                <input
                                    type="text"
                                    name="department"
                                    value={formData.department}
                                    onChange={handleChange}
                                    placeholder="中医科"
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">从业年限 *</label>
                                <input
                                    type="number"
                                    name="experience"
                                    value={formData.experience}
                                    onChange={handleChange}
                                    required
                                    min="0"
                                    placeholder="年"
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">执业证号 *</label>
                                <input
                                    type="text"
                                    name="licenseNumber"
                                    value={formData.licenseNumber}
                                    onChange={handleChange}
                                    required
                                    placeholder="医师执业证书编号"
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 分区三：擅长领域 */}
                    <div className="mb-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <Award className="w-5 h-5 text-emerald-600" />
                            擅长领域 *
                        </h3>
                        {/* 预设标签快速选择区 */}
                        <div className="flex flex-wrap gap-2 mb-3">
                            {commonSpecialties.map(s => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => addSpecialty(s)}
                                    disabled={formData.specialties.includes(s)}
                                    className={`px-3 py-1.5 rounded-lg text-sm transition ${
                                        formData.specialties.includes(s)
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-gray-100 text-gray-600 hover:bg-emerald-50'
                                    }`}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                        {/* 自定义擅长领域输入行 */}
                        <div className="flex gap-2 mb-3">
                            <input
                                type="text"
                                value={newSpecialty}
                                onChange={(e) => setNewSpecialty(e.target.value)}
                                placeholder="输入其他擅长领域"
                                className="flex-1 px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => addSpecialty(newSpecialty)}
                                className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition"
                            >
                                <Plus className="w-5 h-5" />
                            </button>
                        </div>
                        {/* 已选擅长领域标签（可删除） */}
                        <div className="flex flex-wrap gap-2">
                            {formData.specialties.map(s => (
                                <span
                                    key={s}
                                    className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-sm flex items-center gap-1"
                                >
                                    {s}
                                    <button
                                        type="button"
                                        onClick={() => removeSpecialty(s)}
                                        className="hover:text-red-600"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* 分区四：个人简介 */}
                    <div className="mb-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <BookOpen className="w-5 h-5 text-emerald-600" />
                            个人简介 *
                        </h3>
                        <textarea
                            name="introduction"
                            value={formData.introduction}
                            onChange={handleChange}
                            required
                            rows="4"
                            placeholder="请详细介绍您的学术背景、临床经验和治疗特色（至少50字）"
                            className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                        />
                        <p className="text-sm text-gray-400 mt-1">{formData.introduction.length}/50 字</p>
                    </div>

                    {/* 分区五：联系方式 */}
                    <div className="mb-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <Phone className="w-5 h-5 text-emerald-600" />
                            联系方式
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">手机号 *</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    required
                                    placeholder="请输入手机号"
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">邮箱 *</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                    placeholder="请输入邮箱"
                                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 分区六：问诊设置 */}
                    <div className="mb-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <DollarSign className="w-5 h-5 text-emerald-600" />
                            问诊设置
                        </h3>
                        <div>
                            <label className="block text-sm text-gray-600 mb-1">问诊费用（0为免费）</label>
                            <input
                                type="number"
                                name="consultationFee"
                                value={formData.consultationFee}
                                onChange={handleChange}
                                min="0"
                                placeholder="元/次"
                                className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                            />
                        </div>
                    </div>

                    {/* 提交按钮 */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-bold hover:shadow-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                提交中...
                            </>
                        ) : (
                            '提交申请'
                        )}
                    </button>

                    <p className="text-center text-sm text-gray-400 mt-4">
                        提交即表示您同意平台的服务协议和隐私政策
                    </p>
                </form>
            </div>
        </div>
    );
};

export default DoctorApply;
