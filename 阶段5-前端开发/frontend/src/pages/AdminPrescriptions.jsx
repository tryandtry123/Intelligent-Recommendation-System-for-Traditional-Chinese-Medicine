import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus, Search, Edit2, Trash2, X, Save, AlertCircle,
    CheckCircle2, Loader2, ChevronLeft, ChevronRight,
    BookOpen, Tag, Info, ClipboardList, User
} from 'lucide-react';

const AdminPrescriptions = () => {
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    // Pagination & Search
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');

    // Modal State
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

    useEffect(() => {
        fetchPrescriptions();
    }, [page, searchTerm]);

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

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingId(null);
        setError(null);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleArrayInputChange = (name, value) => {
        // For comma separated strings to arrays
        const array = value.split(/[，,]/).map(item => item.trim()).filter(item => item !== '');
        setFormData(prev => ({ ...prev, [name]: array }));
    };

    const handleCompositionChange = (index, field, value) => {
        const newComposition = [...formData.composition];
        newComposition[index] = { ...newComposition[index], [field]: value };
        setFormData(prev => ({ ...prev, composition: newComposition }));
    };

    const addCompositionItem = () => {
        setFormData(prev => ({
            ...prev,
            composition: [...prev.composition, { herbName: '', dosage: '', role: '' }]
        }));
    };

    const removeCompositionItem = (index) => {
        const newComposition = formData.composition.filter((_, i) => i !== index);
        setFormData(prev => ({ ...prev, composition: newComposition }));
    };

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

            {/* Search & Filter */}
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

            {/* Feedback Messages */}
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

            {/* Table */}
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
                            {loading && prescriptions.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center">
                                        <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-2" />
                                        <p className="text-gray-500">正在加载方剂...</p>
                                    </td>
                                </tr>
                            ) : prescriptions.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                                        未找到匹配的方剂
                                    </td>
                                </tr>
                            ) : (
                                prescriptions.map((p) => (
                                    <tr key={p._id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-gray-800">{p.name}</div>
                                            <div className="text-xs text-gray-400">{p.pinyin}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="px-2 py-1 bg-primary/5 text-primary text-xs rounded-md">
                                                {p.category}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-sm text-gray-600 line-clamp-1 max-w-xs">
                                                {p.functions}
                                            </p>
                                        </td>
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

                {/* Pagination */}
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                    <div className="text-sm text-gray-500">
                        第 {page} 页，共 {totalPages} 页
                    </div>
                    <div className="flex gap-2">
                        <button
                            disabled={page === 1}
                            onClick={() => setPage(p => p - 1)}
                            className="p-2 rounded-lg border border-gray-200 bg-white disabled:opacity-50 hover:bg-gray-50 transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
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

            {/* Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={handleCloseModal}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden relative z-10 flex flex-col"
                        >
                            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                                <h2 className="text-xl font-bold text-gray-800">
                                    {editingId ? '编辑方剂' : '新增方剂'}
                                </h2>
                                <button onClick={handleCloseModal} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
                                <div className="grid md:grid-cols-2 gap-6">
                                    {/* Basic Info */}
                                    <div className="space-y-4">
                                        <h3 className="font-bold text-primary flex items-center gap-2">
                                            <Info className="w-4 h-4" /> 基本信息
                                        </h3>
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

                                    {/* Clinical Info */}
                                    <div className="space-y-4">
                                        <h3 className="font-bold text-primary flex items-center gap-2">
                                            <ClipboardList className="w-4 h-4" /> 临床信息
                                        </h3>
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
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">用法</label>
                                            <input
                                                name="usage"
                                                value={formData.usage}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 outline-none"
                                            />
                                        </div>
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

                                {/* Composition */}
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
                                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {formData.composition.map((item, index) => (
                                            <div key={index} className="p-4 bg-gray-50 border border-gray-100 rounded-xl relative group">
                                                <button
                                                    type="button"
                                                    onClick={() => removeCompositionItem(index)}
                                                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                                <div className="space-y-2">
                                                    <input
                                                        placeholder="药名"
                                                        value={item.herbName}
                                                        onChange={(e) => handleCompositionChange(index, 'herbName', e.target.value)}
                                                        className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm outline-none"
                                                    />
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

                                {/* Target Constitution */}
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
