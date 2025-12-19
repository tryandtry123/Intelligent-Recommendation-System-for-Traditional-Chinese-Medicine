import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, BookOpen, ChevronRight, X, Tag } from 'lucide-react';

const Prescriptions = () => {
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('全部');
    const [selectedPrescription, setSelectedPrescription] = useState(null);

    // 提取所有分类
    const categories = ['全部', ...new Set(prescriptions.map(p => p.category.split('-')[0]))];

    useEffect(() => {
        fetchPrescriptions();
    }, []);

    const fetchPrescriptions = async () => {
        try {
            const response = await api.get('/prescriptions?limit=100');
            if (response.data.success) {
                setPrescriptions(response.data.data);
            }
        } catch (error) {
            console.error('获取方剂失败:', error);
        } finally {
            setLoading(false);
        }
    };

    // 过滤逻辑
    const filteredPrescriptions = prescriptions.filter(p => {
        const matchesSearch = p.name.includes(searchTerm) || p.pinyin.includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === '全部' || p.category.startsWith(selectedCategory);
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="min-h-screen pb-20">
            {/* 顶部搜索区 */}
            <div className="bg-primary/5 py-12 mb-8">
                <div className="container text-center">
                    <h1 className="text-4xl font-bold mb-6 text-primary">方剂大全</h1>
                    <div className="max-w-xl mx-auto relative mb-8">
                        <input
                            type="text"
                            placeholder="搜索方剂（名称或拼音）..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 rounded-full border-none shadow-lg focus:ring-2 focus:ring-primary/50 outline-none text-lg"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
                    </div>

                    {/* 分类标签 */}
                    {/* 分类标签 */}
                    <div className="flex flex-wrap justify-center gap-3 max-w-4xl mx-auto px-4">
                        {categories.map(cat => (
                            <motion.button
                                key={cat}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-5 py-2.5 rounded-xl text-sm font-bold tracking-wide transition-all border ${selectedCategory === cat
                                    ? 'bg-primary text-white border-primary shadow-lg shadow-primary/30'
                                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary/50 hover:bg-gray-50 hover:text-primary'
                                    }`}
                            >
                                {cat}
                            </motion.button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 列表展示区 */}
            <div className="container">
                {loading ? (
                    <div className="text-center py-20 text-gray-500">加载中...</div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredPrescriptions.map((prescription, index) => (
                            <motion.div
                                key={prescription._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                whileHover={{ y: -5 }}
                                onClick={() => setSelectedPrescription(prescription)}
                                className="glass-card p-6 cursor-pointer group hover:shadow-xl transition-all border-l-4 border-l-transparent hover:border-l-primary"
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-800 group-hover:text-primary transition-colors">
                                            {prescription.name}
                                        </h3>
                                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded mt-1 inline-block">
                                            {prescription.category}
                                        </span>
                                    </div>
                                    <BookOpen className="w-5 h-5 text-gray-300 group-hover:text-primary transition-colors" />
                                </div>

                                <div className="mb-4">
                                    <div className="text-sm text-gray-500 mb-1">组成：</div>
                                    <div className="flex flex-wrap gap-1">
                                        {prescription.composition.slice(0, 5).map((item, i) => (
                                            <span key={i} className="text-sm font-medium text-gray-700">
                                                {item.herbName}
                                                {i < prescription.composition.length - 1 && i < 4 ? '、' : ''}
                                            </span>
                                        ))}
                                        {prescription.composition.length > 5 && <span className="text-sm text-gray-400">等</span>}
                                    </div>
                                </div>

                                <div className="text-sm text-gray-600 line-clamp-2 bg-primary/5 p-3 rounded">
                                    <span className="font-bold text-primary/80">功效：</span>
                                    {prescription.functions}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 详情弹窗 */}
            <AnimatePresence>
                {selectedPrescription && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedPrescription(null)}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative z-10"
                        >
                            <button
                                onClick={() => setSelectedPrescription(null)}
                                className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="p-8">
                                <div className="text-center mb-8 border-b border-gray-100 pb-6">
                                    <h2 className="text-3xl font-bold text-primary mb-2">{selectedPrescription.name}</h2>
                                    <p className="text-gray-500">出处：{selectedPrescription.source}</p>
                                </div>

                                <div className="grid md:grid-cols-2 gap-8 mb-8">
                                    <div className="bg-green-50 p-5 rounded-xl">
                                        <h3 className="font-bold text-green-800 mb-3 flex items-center">
                                            <Tag className="w-4 h-4 mr-2" />
                                            功效
                                        </h3>
                                        <p className="text-green-900 font-medium text-lg">{selectedPrescription.functions}</p>
                                    </div>
                                    <div className="bg-blue-50 p-5 rounded-xl">
                                        <h3 className="font-bold text-blue-800 mb-3 flex items-center">
                                            <Tag className="w-4 h-4 mr-2" />
                                            主治
                                        </h3>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedPrescription.indications.map((ind, i) => (
                                                <span key={i} className="bg-white text-blue-700 px-3 py-1 rounded-full text-sm shadow-sm">
                                                    {ind}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-8">
                                    <h3 className="text-xl font-bold text-gray-800 mb-4 border-l-4 border-primary pl-3">
                                        方剂组成 (君臣佐使)
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {selectedPrescription.composition.map((item, i) => (
                                            <div key={i} className="flex items-center p-3 border border-gray-100 rounded-lg hover:shadow-md transition-shadow">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold mr-3 shrink-0
                          ${item.role === '君药' ? 'bg-red-100 text-red-600' :
                                                        item.role === '臣药' ? 'bg-orange-100 text-orange-600' :
                                                            item.role === '佐药' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                                                    }`}>
                                                    {item.role || '药'}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-gray-800">{item.herbName}</div>
                                                    <div className="text-xs text-gray-500">{item.dosage}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4 text-sm text-gray-600 bg-gray-50 p-6 rounded-xl">
                                    <div>
                                        <span className="font-bold text-gray-800">用法：</span>
                                        {selectedPrescription.usage}
                                    </div>
                                    {selectedPrescription.cautions && (
                                        <div>
                                            <span className="font-bold text-red-600">禁忌：</span>
                                            {selectedPrescription.cautions}
                                        </div>
                                    )}
                                    {selectedPrescription.targetConstitution && selectedPrescription.targetConstitution.length > 0 && (
                                        <div>
                                            <span className="font-bold text-gray-800">适宜体质：</span>
                                            {selectedPrescription.targetConstitution.join('、')}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Prescriptions;
