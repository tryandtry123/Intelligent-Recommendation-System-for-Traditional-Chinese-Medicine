import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doctorsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
    Search, Star, MessageCircle, Clock, CheckCircle,
    User, Stethoscope, Award, Filter, ChevronRight,
    Heart, Shield, Sparkles, TrendingUp, History
} from 'lucide-react';
import { SkeletonGrid } from '../components/SkeletonCard';

const Doctors = () => {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);

    const specialties = [
        { name: '全部', icon: '🏥' },
        { name: '脾胃病', icon: '🫃' },
        { name: '月经不调', icon: '🌸' },
        { name: '失眠', icon: '😴' },
        { name: '颈椎病', icon: '🦴' },
        { name: '体质调理', icon: '💪' },
        { name: '湿疹', icon: '🩹' },
        { name: '痤疮', icon: '✨' }
    ];

    useEffect(() => {
        fetchDoctors();
    }, [selectedSpecialty]);

    const fetchDoctors = async () => {
        try {
            setLoading(true);
            const params = {};
            if (selectedSpecialty && selectedSpecialty !== '全部') {
                params.specialty = selectedSpecialty;
            }
            const res = await doctorsAPI.getDoctors(params);
            if (res.data.success) {
                setDoctors(res.data.data);
            }
        } catch (error) {
            console.error('获取医生列表失败:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredDoctors = doctors.filter(doctor =>
        doctor.name.includes(searchTerm) ||
        doctor.hospital.includes(searchTerm) ||
        doctor.specialties.some(s => s.includes(searchTerm))
    );

    const handleConsult = (doctor, e) => {
        e?.stopPropagation();
        if (!isAuthenticated) {
            setShowLoginModal(true);
            return;
        }
        navigate(`/consultation/new?doctorId=${doctor._id}`);
    };

    const viewDoctorDetail = (doctor) => {
        setSelectedDoctor(doctor);
    };

    return (
        <div className="min-h-screen pb-20 bg-gradient-to-b from-emerald-50 via-white to-emerald-50/30">
            {/* 顶部标题区 - 更高级的设计 */}
            <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-teal-500 to-cyan-600" />
                <div className="absolute inset-0 opacity-30">
                    <div className="absolute top-10 left-10 w-32 h-32 bg-white/20 rounded-full blur-3xl" />
                    <div className="absolute bottom-10 right-20 w-48 h-48 bg-yellow-300/20 rounded-full blur-3xl" />
                </div>

                <div className="relative text-white py-10 px-4">
                    <div className="container mx-auto">
                        {/* 快捷入口 */}
                        <div className="flex flex-wrap gap-3 mb-6">
                            {isAuthenticated && (
                                <Link
                                    to="/my-consultations"
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-full text-sm backdrop-blur-sm transition"
                                >
                                    <History className="w-4 h-4" />
                                    我的问诊记录
                                    <ChevronRight className="w-4 h-4" />
                                </Link>
                            )}
                            <Link
                                to="/doctor-apply"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-400/90 hover:bg-yellow-400 text-gray-900 rounded-full text-sm font-medium transition"
                            >
                                <Award className="w-4 h-4" />
                                我是医生，申请入驻
                                <ChevronRight className="w-4 h-4" />
                            </Link>
                        </div>

                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
                                <Stethoscope className="w-10 h-10" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold">名医问诊</h1>
                                <p className="text-emerald-100 text-sm mt-1">资深中医师在线，守护您的健康</p>
                            </div>
                        </div>

                        {/* 统计数据 */}
                        <div className="flex gap-6 mb-6 text-sm">
                            <div className="flex items-center gap-2">
                                <Shield className="w-4 h-4 text-emerald-200" />
                                <span>执业认证</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-yellow-300" />
                                <span>专业问诊</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Heart className="w-4 h-4 text-pink-300" />
                                <span>贴心服务</span>
                            </div>
                        </div>

                        {/* 搜索框 */}
                        <div className="relative max-w-xl">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="搜索医生姓名、医院或擅长领域..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 rounded-2xl text-gray-800 shadow-xl focus:ring-4 focus:ring-emerald-300/50 outline-none text-base"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* 筛选标签 - 带图标 */}
            <div className="container mx-auto px-4 py-4 -mt-2">
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {specialties.map((specialty) => (
                        <button
                            key={specialty.name}
                            onClick={() => setSelectedSpecialty(specialty.name === '全部' ? '' : specialty.name)}
                            className={`px-4 py-2 rounded-xl text-sm whitespace-nowrap transition flex items-center gap-2 ${(specialty.name === '全部' && !selectedSpecialty) || selectedSpecialty === specialty.name
                                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                                : 'bg-white text-gray-600 border hover:border-emerald-300 hover:shadow-md'
                                }`}
                        >
                            <span>{specialty.icon}</span>
                            {specialty.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* 医生列表 */}
            <div className="container mx-auto px-4">
                {loading ? (
                    <SkeletonGrid count={4} type="card" columns="grid-cols-1 md:grid-cols-2" />
                ) : filteredDoctors.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                            <User className="w-12 h-12 text-gray-300" />
                        </div>
                        <p className="text-gray-500">暂无符合条件的医生</p>
                        <button
                            onClick={() => setSelectedSpecialty('')}
                            className="mt-4 text-emerald-600 hover:underline"
                        >
                            查看全部医生
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {filteredDoctors.map((doctor, index) => (
                            <motion.div
                                key={doctor._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.08 }}
                                onClick={() => viewDoctorDetail(doctor)}
                                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-xl hover:border-emerald-200 transition-all duration-300 cursor-pointer group"
                            >
                                <div className="flex gap-4">
                                    {/* 头像 */}
                                    <div className="relative flex-shrink-0">
                                        <img
                                            src={doctor.avatar}
                                            alt={doctor.name}
                                            className="w-24 h-24 rounded-2xl object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                        {doctor.isOnline ? (
                                            <span className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-green-500 text-white text-xs rounded-full flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                                                在线
                                            </span>
                                        ) : (
                                            <span className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-gray-400 text-white text-xs rounded-full">
                                                离线
                                            </span>
                                        )}
                                    </div>

                                    {/* 信息 */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="text-xl font-bold text-gray-800">{doctor.name}</h3>
                                            <span className="px-2 py-0.5 bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700 text-xs rounded-full font-medium">
                                                {doctor.title}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-500 mb-3 truncate">{doctor.hospital}</p>

                                        {/* 擅长领域 */}
                                        <div className="flex flex-wrap gap-1.5 mb-3">
                                            {doctor.specialties.slice(0, 4).map((specialty, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2.5 py-1 bg-gray-50 text-gray-600 text-xs rounded-lg border border-gray-100"
                                                >
                                                    {specialty}
                                                </span>
                                            ))}
                                        </div>

                                        {/* 统计数据 */}
                                        <div className="flex items-center gap-4 text-sm">
                                            <span className="flex items-center gap-1 text-yellow-600">
                                                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                                <span className="font-bold">{doctor.rating.toFixed(1)}</span>
                                            </span>
                                            <span className="flex items-center gap-1 text-gray-500">
                                                <MessageCircle className="w-4 h-4" />
                                                {doctor.consultationCount}人问诊
                                            </span>
                                            <span className="flex items-center gap-1 text-gray-500">
                                                <TrendingUp className="w-4 h-4" />
                                                {doctor.experience}年经验
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 底部操作区 */}
                                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                                    <div>
                                        {doctor.consultationFee === 0 ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-2xl font-bold text-emerald-600">免费</span>
                                                <span className="text-xs text-gray-400 bg-emerald-50 px-2 py-0.5 rounded">限时优惠</span>
                                            </div>
                                        ) : (
                                            <div>
                                                <span className="text-sm text-gray-400">问诊费</span>
                                                <span className="text-2xl font-bold text-emerald-600 ml-1">¥{doctor.consultationFee}</span>
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        onClick={(e) => handleConsult(doctor, e)}
                                        disabled={!doctor.isOnline}
                                        className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 ${doctor.isOnline
                                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:shadow-lg hover:shadow-emerald-200 hover:-translate-y-0.5'
                                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                            }`}
                                    >
                                        {doctor.isOnline ? '立即咨询' : '暂不在线'}
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* 医生详情弹窗 */}
            <AnimatePresence>
                {selectedDoctor && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedDoctor(null)}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ y: 100, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 100, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-t-3xl md:rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
                        >
                            {/* 头部 */}
                            <div className="relative">
                                <div className="h-32 bg-gradient-to-br from-emerald-500 to-teal-600" />
                                <div className="absolute -bottom-12 left-6">
                                    <img
                                        src={selectedDoctor.avatar}
                                        alt={selectedDoctor.name}
                                        className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg"
                                    />
                                </div>
                            </div>

                            {/* 内容 */}
                            <div className="pt-14 px-6 pb-6">
                                <div className="flex items-center gap-2 mb-1">
                                    <h2 className="text-2xl font-bold">{selectedDoctor.name}</h2>
                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-sm rounded-full">
                                        {selectedDoctor.title}
                                    </span>
                                    {selectedDoctor.isOnline && (
                                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                                            在线
                                        </span>
                                    )}
                                </div>
                                <p className="text-gray-500 mb-4">{selectedDoctor.hospital} · {selectedDoctor.department}</p>

                                {/* 统计 */}
                                <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-2xl">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-emerald-600">{selectedDoctor.experience}</div>
                                        <div className="text-xs text-gray-500">从业年限</div>
                                    </div>
                                    <div className="text-center border-x border-gray-200">
                                        <div className="text-2xl font-bold text-yellow-500">{selectedDoctor.rating}</div>
                                        <div className="text-xs text-gray-500">服务评分</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-blue-500">{selectedDoctor.consultationCount}</div>
                                        <div className="text-xs text-gray-500">问诊人次</div>
                                    </div>
                                </div>

                                {/* 擅长领域 */}
                                <div className="mb-6">
                                    <h3 className="font-bold text-gray-700 mb-2">擅长领域</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedDoctor.specialties.map((s, i) => (
                                            <span key={i} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm">
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* 简介 */}
                                <div className="mb-6">
                                    <h3 className="font-bold text-gray-700 mb-2">医生简介</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed">
                                        {selectedDoctor.introduction}
                                    </p>
                                </div>

                                {/* 操作按钮 */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setSelectedDoctor(null)}
                                        className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition"
                                    >
                                        关闭
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            setSelectedDoctor(null);
                                            handleConsult(selectedDoctor, e);
                                        }}
                                        disabled={!selectedDoctor.isOnline}
                                        className={`flex-1 py-3 rounded-xl font-bold transition ${selectedDoctor.isOnline
                                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white'
                                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                            }`}
                                    >
                                        {selectedDoctor.isOnline ? '立即咨询' : '暂不在线'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 登录提示弹窗 */}
            <AnimatePresence>
                {showLoginModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white rounded-3xl p-8 w-full max-w-sm text-center"
                        >
                            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full flex items-center justify-center">
                                <Stethoscope className="w-10 h-10 text-emerald-600" />
                            </div>
                            <h2 className="text-xl font-bold mb-2">请先登录</h2>
                            <p className="text-gray-600 mb-6">登录后即可向专业中医师发起问诊</p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowLoginModal(false)}
                                    className="flex-1 px-4 py-3 text-gray-600 hover:bg-gray-100 rounded-xl transition font-medium"
                                >
                                    取消
                                </button>
                                <button
                                    onClick={() => navigate('/login')}
                                    className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-bold hover:shadow-lg transition"
                                >
                                    去登录
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Doctors;
