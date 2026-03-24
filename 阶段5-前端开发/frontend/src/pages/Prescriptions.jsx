import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { authAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, BookOpen, ChevronRight, X, Tag, Heart } from 'lucide-react';
import PrescriptionModal from '../components/PrescriptionModal';
import { SkeletonGrid } from '../components/SkeletonCard';

const Prescriptions = () => {
    const [searchParams] = useSearchParams();
    const { user, updateProfile } = useAuth(); // 获取用户信息以检查收藏状态
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
    const [selectedCategory, setSelectedCategory] = useState('全部');
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [favorites, setFavorites] = useState([]);

    // 提取所有分类
    const categories = ['全部', ...new Set(prescriptions.map(p => p.category.split('-')[0]))];

    useEffect(() => {
        fetchPrescriptions();
        if (user) {
            fetchFavorites();
        }
    }, [user]);

    // 监听 URL 参数变化
    useEffect(() => {
        const query = searchParams.get('search');
        if (query) {
            setSearchTerm(query);
        }
    }, [searchParams]);

    const fetchPrescriptions = async () => {
        try {
            const response = await api.get('/prescriptions?limit=500');
            if (response.data.success) {
                setPrescriptions(response.data.data);
            }
        } catch (error) {
            console.error('获取方剂失败:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchFavorites = async () => {
        try {
            const res = await authAPI.getMe();
            if (res.data.success) {
                setFavorites(res.data.data.favorites || []);
            }
        } catch (error) {
            console.error('获取收藏失败:', error);
        }
    };

    const toggleFavorite = async (e, prescriptionId) => {
        e.stopPropagation(); // 防止触发卡片点击
        if (!user) {
            alert('请先登录');
            return;
        }

        try {
            const res = await authAPI.toggleFavorite(prescriptionId);
            if (res.data.success) {
                setFavorites(res.data.favorites);
            }
        } catch (error) {
            console.error('操作失败:', error);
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

                    {/* 数量统计 */}
                    <div className="mb-8 flex justify-center items-center gap-4 text-sm">
                        <div className="bg-white/80 backdrop-blur px-4 py-2 rounded-full shadow-sm border border-primary/10">
                            <span className="text-gray-500">全部方剂：</span>
                            <span className="font-bold text-primary">{prescriptions.length}</span>
                        </div>
                        {searchTerm && (
                            <div className="bg-primary/10 px-4 py-2 rounded-full border border-primary/20">
                                <span className="text-primary/70">搜索结果：</span>
                                <span className="font-bold text-primary">{filteredPrescriptions.length}</span>
                            </div>
                        )}
                    </div>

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
                    <SkeletonGrid count={9} type="card" columns="grid-cols-1 md:grid-cols-2 lg:grid-cols-3" gap="gap-6" />
                ) : filteredPrescriptions.length === 0 ? (
                    <div className="text-center py-20">
                        <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-bold text-gray-400 mb-2">未找到相关方剂</h3>
                        <p className="text-gray-400">试试其他关键词或切换分类</p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredPrescriptions.map((prescription, index) => {
                            const isFavorited = favorites.includes(prescription._id);
                            return (
                                <motion.div
                                    key={prescription._id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    whileHover={{ y: -5 }}
                                    onClick={() => setSelectedPrescription(prescription)}
                                    className="glass-card p-6 cursor-pointer group hover:shadow-xl transition-all border-l-4 border-l-transparent hover:border-l-primary relative"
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
                                        <div className="flex gap-2">
                                            <motion.button
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={(e) => toggleFavorite(e, prescription._id)}
                                                className={`p-2 rounded-full transition-colors ${isFavorited ? 'text-red-500 bg-red-50' : 'text-gray-300 hover:text-red-400 hover:bg-red-50'}`}
                                            >
                                                <Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} />
                                            </motion.button>
                                            <BookOpen className="w-5 h-5 text-gray-300 group-hover:text-primary transition-colors mt-2" />
                                        </div>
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
                            );
                        })}
                    </div>
                )}
            </div>

            {/* 详情弹窗 */}
            <AnimatePresence>
                {selectedPrescription && (
                    <PrescriptionModal
                        prescription={selectedPrescription}
                        onClose={() => setSelectedPrescription(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default Prescriptions;
