/**
 * AdminPrescriptions - 方剂管理后台页面
 *
 * 功能说明：
 * - 管理员对方剂（经典中药配方）进行 CRUD 操作（增删查改）
 * - 支持分页浏览方剂列表，每页 10 条记录
 * - 支持按方剂名称或拼音关键字搜索过滤
 * - 新增/编辑方剂时需填写完整信息：名称、分类、功效、主治、组成、适宜体质等
 * - 删除操作有二次确认提示，且不可撤销
 *
 * 数据流：
 * 1. 页面加载时调用 fetchPrescriptions 获取第一页方剂列表
 * 2. 切换分页或修改搜索词时重新调用 fetchPrescriptions
 * 3. 点击"新增"打开空表单弹窗；点击"编辑"打开预填充表单弹窗
 * 4. 表单提交时根据 editingId 判断调用 POST（新增）或 PUT（编辑）接口
 * 5. 操作完成后关闭弹窗、刷新列表、显示成功提示，3 秒后自动清除提示
 *
 * 依赖：
 * - api: 来自 ../services/api，封装了所有后端接口（含 prescriptions 相关）
 * - framer-motion: 用于成功/错误提示消息的淡入淡出动画，以及弹窗动画
 * - lucide-react: 提供 BookOpen/Search/Edit2 等业务图标
 */

import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus, Search, Edit2, Trash2, X, Save, AlertCircle,
    CheckCircle2, Loader2, ChevronLeft, ChevronRight,
    BookOpen, Tag, Info, ClipboardList, User
} from 'lucide-react';

/**
 * 方剂管理后台页面组件
 *
 * 状态说明：
 * - prescriptions: 方剂列表数据
 * - loading: 接口请求中状态，控制提交按钮禁用与列表加载态
 * - error / success: 操作反馈消息（新增/编辑/删除成功或失败）
 * - page / totalPages: 分页状态
 * - searchTerm: 搜索关键字
 * - isModalOpen: 弹窗展开状态
 * - editingId: 正在编辑的方剂 ID，为 null 时表示新增模式
 * - formData: 弹窗表单数据（名称、拼音、分类、功效等所有字段）
 */
const AdminPrescriptions = () => {
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    /** 分页与搜索状态 */
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');

    /** 弹窗与表单状态 */
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        pinyin: '',
        category: '',
        functions: '',
        indications: [],
        source: '',
        usage: '',
        cautions: '',
        targetConstitution: [],
        composition: []
    });

    /**
     * 副作用：每当 page 或 searchTerm 变化时重新拉取列表
     * searchTerm 使用防抖处理（用户停止输入后才会触发），但此处实现为实时搜索
     */
    useEffect(() => {
        fetchPrescriptions();
    }, [page, searchTerm]);

    /**
     * 获取方剂列表
     *
     * 调用接口：GET /api/prescriptions?page={page}&limit=10&search={searchTerm}
     * 返回数据：{ success: true, data: Prescription[], pagination: { pages } }
     *
     * 错误处理：
     * - 接口异常时设置 error 状态，列表区显示错误提示
     * - finally 中关闭 loading 状态
     */
    const fetchPrescriptions = async () => {
        try {
            setLoading(true);
            const response = await api.get('/prescriptions', {
                params: {
                    page,
                    limit: 10,
                    search: searchTerm
                }
            });
            if (response.data.success) {
                setPrescriptions(response.data.data);
                setTotalPages(response.data.pagination.pages);
            }
        } catch (err) {
            setError('获取方剂列表失败');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 打开新增/编辑弹窗
     *
     * @param {Object|null} prescription - 传入已有方剂数据表示编辑，传 null 表示新增
     *
     * 逻辑：
     * - 有数据时：将 editingId 设为该方剂 ID，并将 formData 填充为现有数据
     * - 无数据时：重置 editingId 为 null，formData 恢复默认值
     * - 最后打开弹窗
     */
    const handleOpenModal = (prescription = null) => {
        if (prescription) {
            setEditingId(prescription._id);
            setFormData({
                name: prescription.name || '',
                pinyin: prescription.pinyin || '',
                category: prescription.category || '',
                functions: prescription.functions || '',
                indications: prescription.indications || [],
                source: prescription.source || '',
                usage: prescription.usage || '',
                cautions: prescription.cautions || '',
                targetConstitution: prescription.targetConstitution || [],
                composition: prescription.composition || []
            });
        } else {
            setEditingId(null);
            setFormData({
                name: '',
                pinyin: '',
                category: '',
                functions: '',
                indications: [],
                source: '',
                usage: '',
                cautions: '',
                targetConstitution: [],
                composition: []
            });
        }
        setIsModalOpen(true);
    };

    /** 关闭弹窗并重置相关状态 */
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingId(null);
        setError(null);
    };

    /** 处理普通文本/数字输入框变化 */
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    /**
     * 处理逗号分隔字符串转为数组的输入框变化
     * 支持中英文逗号分隔，自动 trim 去除多余空格，空项会被过滤
     */
    const handleArrayInputChange = (name, value) => {
        const array = value.split(/[，,]/).map(item => item.trim()).filter(item => item !== '');
        setFormData(prev => ({ ...prev, [name]: array }));
    };

    /** 处理方剂组成中某一味药的某个字段变化 */
    const handleCompositionChange = (index, field, value) => {
        const newComposition = [...formData.composition];
        newComposition[index] = { ...newComposition[index], [field]: value };
        setFormData(prev => ({ ...prev, composition: newComposition }));
    };

    /** 向方剂组成列表中添加一味新药（初始化为空对象） */
    const addCompositionItem = () => {
        setFormData(prev => ({
            ...prev,
            composition: [...prev.composition, { herbName: '', dosage: '', role: '' }]
        }));
    };

    /** 从方剂组成列表中移除指定索引的那味药 */
    const removeCompositionItem = (index) => {
        const newComposition = formData.composition.filter((_, i) => i !== index);
        setFormData(prev => ({ ...prev, composition: newComposition }));
    };

    /**
     * 提交新增或编辑表单
     *
     * 判断逻辑：editingId 存在则调用 PUT /prescriptions/:id（更新），否则调用 POST /prescriptions（新增）
     * 成功后：关闭弹窗、刷新列表、显示成功提示，3 秒后自动清除
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            let response;
            if (editingId) {
                response = await api.put(`/prescriptions/${editingId}`, formData);
            } else {
                response = await api.post('/prescriptions', formData);
            }

            if (response.data.success) {
                setSuccess(editingId ? '方剂更新成功' : '方剂创建成功');
                handleCloseModal();
                fetchPrescriptions();
                setTimeout(() => setSuccess(null), 3000);
            }
        } catch (err) {
            setError(err.response?.data?.message || '操作失败');
        } finally {
            setLoading(false);
        }
    };

    /**
     * 删除指定方剂
     *
     * 调用接口：DELETE /api/prescriptions/:id
     * 删除前会弹出 window.confirm 确认框，确认后不可撤销
     */
    const handleDelete = async (id) => {
        if (!window.confirm('确定要删除这个方剂吗？此操作不可撤销。')) return;

        try {
            setLoading(true);
            const response = await api.delete(`/prescriptions/${id}`);
            if (response.data.success) {
                setSuccess('方剂已删除');
                fetchPrescriptions();
                setTimeout(() => setSuccess(null), 3000);
            }
        } catch (err) {
            setError('删除失败');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto px-4 py-8">
            {/* 页面标题区：标题 + 副标题 + 新增按钮 */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <BookOpen className="w-8 h-8 text-primary" />
                        方剂管理后台
                    </h1>
                    <p className="text-gray-500 mt-1">在这里您可以对系统中的方剂进行增删查改</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="btn btn-primary flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    新增方剂
                </button>
            </div>

            {/* 搜索栏 */}
            <div className="glass-card p-4 mb-6 flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="搜索方剂名称或拼音..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* 操作反馈消息：成功（绿色）和错误（红色）提示，使用 AnimatePresence 实现淡入淡出 */}
            <AnimatePresence>
                {success && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="bg-green-50 text-green-600 p-4 rounded-xl mb-6 flex items-center gap-3 border border-green-100"
                    >
                        <CheckCircle2 className="w-5 h-5" />
                        {success}
                    </motion.div>
                )}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 flex items-center gap-3 border border-red-100"
                    >
                        <AlertCircle className="w-5 h-5" />
                        {error}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 方剂列表表格 */}
            <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                                <th className="px-6 py-4 font-bold text-gray-700">方名</th>
                                <th className="px-6 py-4 font-bold text-gray-700">分类</th>
                                <th className="px-6 py-4 font-bold text-gray-700">功效</th>
                                <th className="px-6 py-4 font-bold text-gray-700 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {/* 加载中状态：表格骨架屏 */}
                            {loading && prescriptions.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center">
                                        <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-2" />
                                        <p className="text-gray-500">正在加载方剂...</p>
                                    </td>
                                </tr>
                            ) : prescriptions.length === 0 ? (
                                /* 搜索无结果状态 */
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                                        未找到匹配的方剂
                                    </td>
                                </tr>
                            ) : (
                                /* 方剂数据行 */
                                prescriptions.map((p) => (
                                    <tr key={p._id} className="hover:bg-gray-50/50 transition-colors">
                                        {/* 方名：显示名称和拼音 */}
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-gray-800">{p.name}</div>
                                            <div className="text-xs text-gray-400">{p.pinyin}</div>
                                        </td>
                                        {/* 分类标签 */}
                                        <td className="px-6 py-4">
                                            <span className="px-2 py-1 bg-primary/5 text-primary text-xs rounded-md">
                                                {p.category}
                                            </span>
                                        </td>
                                        {/* 功效：单行截断 */}
                                        <td className="px-6 py-4">
                                            <p className="text-sm text-gray-600 line-clamp-1 max-w-xs">
                                                {p.functions}
                                            </p>
                                        </td>
                                        {/* 操作列：编辑 + 删除按钮 */}
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleOpenModal(p)}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="编辑"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(p._id)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="删除"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* 分页栏 */}
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                    <div className="text-sm text-gray-500">
                        第 {page} 页，共 {totalPages} 页
                    </div>
                    <div className="flex gap-2">
                        {/* 上一页按钮：首页时禁用 */}
                        <button
                            disabled={page === 1}
                            onClick={() => setPage(p => p - 1)}
                            className="p-2 rounded-lg border border-gray-200 bg-white disabled:opacity-50 hover:bg-gray-50 transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        {/* 下一页按钮：末页时禁用 */}
                        <button
                            disabled={page === totalPages}
                            onClick={() => setPage(p => p + 1)}
                            className="p-2 rounded-lg border border-gray-200 bg-white disabled:opacity-50 hover:bg-gray-50 transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* 新增/编辑方剂弹窗 */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                        {/* 遮罩层：点击可关闭弹窗 */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={handleCloseModal}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />
                        {/* 弹窗主体 */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden relative z-10 flex flex-col"
                        >
                            {/* 弹窗头部：标题 + 关闭按钮 */}
                            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                                <h2 className="text-xl font-bold text-gray-800">
                                    {editingId ? '编辑方剂' : '新增方剂'}
                                </h2>
                                <button
                                    onClick={handleCloseModal}
                                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                >
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>

                            {/* 弹窗表单区域 */}
                            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
                                <div className="grid md:grid-cols-2 gap-6">
                                    {/* 左列：基本信息 */}
                                    <div className="space-y-4">
                                        <h3 className="font-bold text-primary flex items-center gap-2">
                                            <Info className="w-4 h-4" /> 基本信息
                                        </h3>
                                        {/* 方剂名称 */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">方剂名称</label>
                                            <input
                                                required
                                                name="name"
                                                value={formData.name}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none"
                                            />
                                        </div>
                                        {/* 拼音 */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">拼音</label>
                                            <input
                                                required
                                                name="pinyin"
                                                value={formData.pinyin}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none"
                                            />
                                        </div>
                                        {/* 分类 */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
                                            <input
                                                required
                                                name="category"
                                                value={formData.category}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none"
                                            />
                                        </div>
                                        {/* 出处 */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">出处</label>
                                            <input
                                                name="source"
                                                value={formData.source}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none"
                                            />
                                        </div>
                                    </div>

                                    {/* 右列：临床信息 */}
                                    <div className="space-y-4">
                                        <h3 className="font-bold text-primary flex items-center gap-2">
                                            <ClipboardList className="w-4 h-4" /> 临床信息
                                        </h3>
                                        {/* 功效 */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">功效</label>
                                            <textarea
                                                required
                                                name="functions"
                                                value={formData.functions}
                                                onChange={handleInputChange}
                                                rows="2"
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none resize-none"
                                            />
                                        </div>
                                        {/* 主治（逗号分隔） */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">主治 (逗号分隔)</label>
                                            <textarea
                                                required
                                                placeholder="如：脘腹胀满, 恶心呕吐"
                                                value={formData.indications.join(', ')}
                                                onChange={(e) => handleArrayInputChange('indications', e.target.value)}
                                                rows="2"
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none resize-none"
                                            />
                                        </div>
                                        {/* 用法 */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">用法</label>
                                            <input
                                                name="usage"
                                                value={formData.usage}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none"
                                            />
                                        </div>
                                        {/* 禁忌 */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">禁忌</label>
                                            <input
                                                name="cautions"
                                                value={formData.cautions}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* 方剂组成区块：支持动态增减药味 */}
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-bold text-primary flex items-center gap-2">
                                            <Tag className="w-4 h-4" /> 方剂组成
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={addCompositionItem}
                                            className="text-xs text-primary hover:underline flex items-center gap-1"
                                        >
                                            <Plus className="w-3 h-3" /> 添加药味
                                        </button>
                                    </div>
                                    {/* 药味网格：每味药包含药名、用量、角色（君/臣/佐/使） */}
                                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {formData.composition.map((item, index) => (
                                            <div key={index} className="p-4 bg-gray-50 border border-gray-100 rounded-xl relative group">
                                                {/* 悬停时显示删除按钮 */}
                                                <button
                                                    type="button"
                                                    onClick={() => removeCompositionItem(index)}
                                                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                                <div className="space-y-2">
                                                    {/* 药名输入框 */}
                                                    <input
                                                        placeholder="药名"
                                                        value={item.herbName}
                                                        onChange={(e) => handleCompositionChange(index, 'herbName', e.target.value)}
                                                        className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm outline-none"
                                                    />
                                                    {/* 用量 + 角色下拉框 */}
                                                    <div className="flex gap-2">
                                                        <input
                                                            placeholder="用量"
                                                            value={item.dosage}
                                                            onChange={(e) => handleCompositionChange(index, 'dosage', e.target.value)}
                                                            className="flex-1 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm outline-none"
                                                        />
                                                        <select
                                                            value={item.role}
                                                            onChange={(e) => handleCompositionChange(index, 'role', e.target.value)}
                                                            className="w-20 px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-sm outline-none"
                                                        >
                                                            <option value="">角色</option>
                                                            <option value="君药">君</option>
                                                            <option value="臣药">臣</option>
                                                            <option value="佐药">佐</option>
                                                            <option value="使药">使</option>
                                                        </select>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* 适宜体质区块：九种体质多选复选框 */}
                                <div className="space-y-4">
                                    <h3 className="font-bold text-primary flex items-center gap-2">
                                        <User className="w-4 h-4" /> 适宜体质
                                    </h3>
                                    <div className="flex flex-wrap gap-3">
                                        {['平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质', '血瘀质', '血虚质', '气郁质', '特禀质'].map(c => (
                                            <label key={c} className="flex items-center gap-2 cursor-pointer group">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.targetConstitution.includes(c)}
                                                    onChange={(e) => {
                                                        const newConst = e.target.checked
                                                            ? [...formData.targetConstitution, c]
                                                            : formData.targetConstitution.filter(item => item !== c);
                                                        setFormData(prev => ({ ...prev, targetConstitution: newConst }));
                                                    }}
                                                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                                                />
                                                <span className="text-sm text-gray-600 group-hover:text-primary transition-colors">{c}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </form>

                            {/* 弹窗底部操作栏：取消 + 保存按钮 */}
                            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    className="px-6 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-white transition-colors"
                                >
                                    取消
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className="btn btn-primary px-8 py-2 flex items-center gap-2"
                                >
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    保存方剂
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminPrescriptions;
