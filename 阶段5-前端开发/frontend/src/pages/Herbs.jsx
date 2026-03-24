import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, X } from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';


const Herbs = () => {
    const [herbs, setHerbs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedHerb, setSelectedHerb] = useState(null);

    useEffect(() => {
        fetchHerbs();
    }, []);

    const fetchHerbs = async () => {
        try {
            const response = await api.get('/herbs?limit=100');
            if (response.data.success) {
                setHerbs(response.data.data);
            }
        } catch (error) {
            console.error('获取中药材失败:', error);
        } finally {
            setLoading(false);
        }
    };

    // 过滤逻辑
    const filteredHerbs = herbs.filter(herb => {
        // 过滤掉无效数据
        if (!herb.name || herb.name.includes('???') || herb.name === '??') return false;

        return herb.name.includes(searchTerm) ||
            (herb.pinyin && herb.pinyin.toLowerCase().includes(searchTerm.toLowerCase()));
    });

    // 图片加载处理
    const getHerbImage = (herb) => {
        // 优先使用数据库中的 imageUrl 字段
        if (herb.imageUrl) {
            return herb.imageUrl;
        }
        // 回退：使用拼音构造路径
        if (!herb.pinyin) return '';
        return `/images/herbs/${herb.pinyin}.jpg`;
    };

    // 数据标准化辅助函数
    const ensureArray = (data) => {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        if (typeof data === 'string') {
            // 尝试分割字符串，处理可能的逗号分隔
            return data.split(/[,，、]/).map(item => item.trim()).filter(Boolean);
        }
        return [String(data)];
    };

    return (
        <div className="min-h-screen pb-20">
            {/* 顶部搜索区 */}
            <div className="bg-primary/5 py-12 mb-8">
                <div className="container text-center">
                    <h1 className="text-4xl font-bold mb-6 text-primary">本草百科</h1>
                    <div className="max-w-xl mx-auto relative mb-8">
                        <input
                            type="text"
                            placeholder="搜索中药材（名称或拼音）..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 rounded-full border-none shadow-lg focus:ring-2 focus:ring-primary/50 outline-none text-lg"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
                    </div>

                    {/* 数量统计 */}
                    <div className="flex justify-center items-center gap-4 text-sm">
                        <div className="bg-white/80 backdrop-blur px-4 py-2 rounded-full shadow-sm border border-primary/10">
                            <span className="text-gray-500">全部药材：</span>
                            <span className="font-bold text-primary">{herbs.length}</span>
                        </div>
                        {searchTerm && (
                            <div className="bg-primary/10 px-4 py-2 rounded-full border border-primary/20">
                                <span className="text-primary/70">搜索结果：</span>
                                <span className="font-bold text-primary">{filteredHerbs.length}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 列表展示区 */}
            <div className="container">
                {loading ? (
                    <SkeletonGrid
                        count={12}
                        type="horizontal"
                        columns="grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6"
                    />
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {filteredHerbs.map((herb, index) => (
                            <motion.div
                                key={herb._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                whileHover={{ y: -2, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
                                onClick={() => setSelectedHerb(herb)}
                                className="glass-card overflow-hidden cursor-pointer group flex flex-row items-center p-2 gap-2"
                            >
                                {/* 左侧图片 - 小尺寸 */}
                                <div className="w-16 h-16 flex-shrink-0 bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg overflow-hidden relative">
                                    <img
                                        src={getHerbImage(herb)}
                                        alt={herb.name}
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                        loading="lazy"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            // 使用更美观的占位图方案：显示草药名称首字
                                            e.target.style.display = 'none';
                                            e.target.parentNode.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-200"><span class="text-2xl font-bold text-green-700">${herb.name.charAt(0)}</span></div>`;
                                        }}
                                    />
                                </div>

                                {/* 右侧信息区域 */}
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-sm font-bold text-gray-800 mb-0.5 truncate">{herb.name}</h3>
                                    <div className="flex flex-wrap gap-1 mb-0.5">
                                        <span className="text-[10px] px-1.5 py-0.5 bg-green-50 text-green-700 rounded-full border border-green-100">
                                            {herb.properties}
                                        </span>
                                        {ensureArray(herb.taste).slice(0, 1).map(f => (
                                            <span key={f} className="text-[10px] px-1.5 py-0.5 bg-yellow-50 text-yellow-700 rounded-full border border-yellow-100">
                                                {f}
                                            </span>
                                        ))}
                                    </div>
                                    <p className="text-[10px] text-gray-500 line-clamp-1">
                                        {herb.functions}
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 详情弹窗 */}
            <AnimatePresence>
                {selectedHerb && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedHerb(null)}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative z-10"
                        >
                            <button
                                onClick={() => setSelectedHerb(null)}
                                className="sticky top-4 float-right p-2 bg-white/90 rounded-full hover:bg-gray-100 transition-colors z-20 shadow-md"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            {/* 顶部大图 */}
                            <div className="w-full h-64 bg-gradient-to-br from-green-50 to-emerald-100 relative" id="herb-detail-img-container">
                                <img
                                    src={getHerbImage(selectedHerb)}
                                    alt={selectedHerb.name}
                                    className="w-full h-full object-contain"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.style.display = 'none';
                                        e.target.parentNode.innerHTML = `<div class="w-full h-full flex items-center justify-center"><span class="text-8xl font-bold text-green-600/30">${selectedHerb.name}</span></div>`;
                                    }}
                                />
                            </div>

                            {/* 详情内容 */}
                            <div className="w-full p-6">
                                <div className="mb-6">
                                    <h2 className="text-3xl font-bold text-primary mb-2">{selectedHerb.name}</h2>
                                    <p className="text-gray-500 italic font-serif">拼音：{selectedHerb.pinyin}</p>
                                </div>

                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-green-50 p-4 rounded-lg">
                                            <span className="block text-xs text-green-600 mb-1">性味</span>
                                            <span className="font-bold text-gray-800">
                                                {selectedHerb.properties}，{ensureArray(selectedHerb.taste).join('、')}
                                            </span>
                                        </div>
                                        <div className="bg-yellow-50 p-4 rounded-lg">
                                            <span className="block text-xs text-yellow-600 mb-1">归经</span>
                                            <span className="font-bold text-gray-800">
                                                {ensureArray(selectedHerb.meridians).join('、')}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-lg font-bold text-gray-800 mb-2 border-l-4 border-primary pl-3">
                                            功效与主治
                                        </h3>
                                        <p className="text-gray-600 leading-relaxed mb-4">
                                            <span className="font-bold text-gray-700">功效：</span>
                                            {selectedHerb.functions}
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                            {ensureArray(selectedHerb.indications).map((ind, i) => (
                                                <span key={i} className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
                                                    {ind}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-lg font-bold text-gray-800 mb-2 border-l-4 border-primary pl-3">
                                            用法用量
                                        </h3>
                                        <p className="text-gray-600">
                                            {selectedHerb.dosage}
                                        </p>
                                    </div>

                                    {selectedHerb.contraindications && (
                                        <div className="bg-red-50 p-4 rounded-lg border border-red-100">
                                            <h4 className="text-red-800 font-bold mb-1 flex items-center text-sm">
                                                <Filter className="w-4 h-4 mr-2" />
                                                使用禁忌
                                            </h4>
                                            <p className="text-red-700 text-sm">
                                                {selectedHerb.contraindications}
                                            </p>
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

export default Herbs;
