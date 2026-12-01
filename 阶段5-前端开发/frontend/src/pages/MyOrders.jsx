import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    ArrowLeft, Receipt, CheckCircle2, Clock, XCircle, RotateCcw,
    MessageCircle, CreditCard, Sparkles, Stethoscope, ChevronRight
} from 'lucide-react';
import { ordersAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { SOURCE_LABELS } from '../utils/conversion';
import { SkeletonGrid } from '../components/SkeletonCard';
import PaymentCheckoutModal from '../components/PaymentCheckoutModal';

/**
 * MyOrders - 问诊订单中心页面
 *
 * 功能说明：
 * - 展示用户的全部问诊订单，支持按状态筛选（全部 / 待支付 / 已支付 / 已取消与退款）
 * - 支持待支付订单继续唤起模拟收银台支付或取消订单
 * - 支持已支付订单一键进入关联问诊室，以及演示环境自助模拟退款
 */
const MyOrders = () => {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all');
    const [checkoutOrder, setCheckoutOrder] = useState(null);
    const [actionLoadingId, setActionLoadingId] = useState(null);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        fetchOrders();
    }, [isAuthenticated]);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const res = await ordersAPI.getMyOrders();
            if (res.data.success) {
                setOrders(res.data.data || []);
            }
        } catch (err) {
            console.error('获取订单列表失败:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelOrder = async (orderId) => {
        if (!window.confirm('确认取消该待支付订单吗？')) return;
        try {
            setActionLoadingId(orderId);
            const res = await ordersAPI.cancelOrder(orderId);
            if (res.data.success) {
                await fetchOrders();
            }
        } catch (err) {
            alert(err.response?.data?.message || '取消失败');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleRefundOrder = async (orderId) => {
        if (!window.confirm('确认申请模拟退款吗？退款后对应进行中的问诊将关闭。')) return;
        try {
            setActionLoadingId(orderId);
            const res = await ordersAPI.refundOrder(orderId);
            if (res.data.success) {
                await fetchOrders();
            }
        } catch (err) {
            alert(err.response?.data?.message || '退款失败');
        } finally {
            setActionLoadingId(null);
        }
    };

    const filteredOrders = orders.filter((order) => {
        if (activeTab === 'all') return true;
        if (activeTab === 'closed') return ['cancelled', 'refunded'].includes(order.status);
        return order.status === activeTab;
    });

    const getStatusBadge = (status) => {
        switch (status) {
            case 'paid':
                return { label: '已支付', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 };
            case 'pending':
                return { label: '待支付', color: 'bg-amber-100 text-amber-700', icon: Clock };
            case 'refunded':
                return { label: '已退款', color: 'bg-purple-100 text-purple-700', icon: RotateCcw };
            case 'cancelled':
            default:
                return { label: '已取消', color: 'bg-gray-100 text-gray-500', icon: XCircle };
        }
    };

    const paymentMethodLabel = (method) => {
        if (method === 'wechat_mock') return '微信支付(模拟)';
        if (method === 'alipay_mock') return '支付宝(模拟)';
        return '公益义诊';
    };

    const stats = {
        total: orders.length,
        pending: orders.filter(o => o.status === 'pending').length,
        paid: orders.filter(o => o.status === 'paid').length
    };

    return (
        <div className="min-h-screen pb-20 bg-gray-50">
            {/* 顶部导航 */}
            <div className="bg-white border-b sticky top-0 z-10">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3">
                            <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full">
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <div>
                                <h1 className="text-lg font-bold flex items-center gap-2">
                                    <Receipt className="w-5 h-5 text-emerald-600" />
                                    问诊订单中心
                                </h1>
                                <p className="text-xs text-gray-400">查看问诊支付状态、服务包与售后记录</p>
                            </div>
                        </div>
                        <Link
                            to="/my-consultations"
                            className="text-sm text-emerald-600 hover:underline flex items-center gap-1"
                        >
                            我的问诊 <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>

                    {/* 统计栏 */}
                    <div className="grid grid-cols-3 gap-3 px-4 pb-3">
                        <div className="bg-gray-50 rounded-xl p-2.5 text-center">
                            <div className="text-lg font-bold text-gray-800">{stats.total}</div>
                            <div className="text-xs text-gray-400">全部订单</div>
                        </div>
                        <div className="bg-amber-50 rounded-xl p-2.5 text-center">
                            <div className="text-lg font-bold text-amber-600">{stats.pending}</div>
                            <div className="text-xs text-amber-700/70">待支付</div>
                        </div>
                        <div className="bg-emerald-50 rounded-xl p-2.5 text-center">
                            <div className="text-lg font-bold text-emerald-600">{stats.paid}</div>
                            <div className="text-xs text-emerald-700/70">已支付</div>
                        </div>
                    </div>

                    {/* 标签页 */}
                    <div className="flex border-t">
                        {[
                            { key: 'all', label: '全部' },
                            { key: 'pending', label: '待支付' },
                            { key: 'paid', label: '已支付' },
                            { key: 'closed', label: '已取消/退款' }
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`flex-1 py-3 text-sm font-medium relative transition ${
                                    activeTab === tab.key ? 'text-emerald-600' : 'text-gray-500'
                                }`}
                            >
                                {tab.label}
                                {activeTab === tab.key && (
                                    <motion.div
                                        layoutId="orderTabIndicator"
                                        className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-emerald-600 rounded-full"
                                    />
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 订单列表 */}
            <div className="max-w-4xl mx-auto p-4">
                {loading ? (
                    <SkeletonGrid count={3} type="horizontal" columns="grid-cols-1" />
                ) : filteredOrders.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-3xl border border-gray-100">
                        <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                            <Receipt className="w-10 h-10 text-gray-300" />
                        </div>
                        <p className="text-gray-500 mb-4">暂无符合条件的订单记录</p>
                        <Link
                            to="/doctors"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition font-medium"
                        >
                            <Stethoscope className="w-4 h-4" />
                            前往名医问诊
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredOrders.map((order) => {
                            const badge = getStatusBadge(order.status);
                            const BadgeIcon = badge.icon;
                            const consultationId = order.consultation?._id || order.consultation;
                            const canRefund =
                                order.status === 'paid' &&
                                !(order.consultation?.status === 'completed' && order.consultation?.rating?.ratedAt);

                            return (
                                <motion.div
                                    key={order._id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 text-xs text-gray-400">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-gray-500">{order.orderNo}</span>
                                            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                                来自：{SOURCE_LABELS[order.source] || '名医问诊'}
                                            </span>
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-full font-medium flex items-center gap-1 ${badge.color}`}>
                                            <BadgeIcon className="w-3.5 h-3.5" />
                                            {badge.label}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-4 py-4">
                                        <img
                                            src={
                                                order.doctor?.avatar ||
                                                'https://ui-avatars.com/api/?name=医&background=10b981&color=fff'
                                            }
                                            alt=""
                                            className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-bold text-gray-800">{order.title}</h3>
                                                {order.addonCode === 'care_pack' && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs border border-amber-200">
                                                        <Sparkles className="w-3 h-3" />
                                                        深度调理方案包
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {order.doctor?.hospital} · {paymentMethodLabel(order.paymentMethod)}
                                            </p>
                                            {order.symptoms && (
                                                <p className="text-xs text-gray-400 mt-1 truncate">
                                                    主诉：{order.symptoms}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xl font-bold text-emerald-600">
                                                {order.amount === 0 ? '免费' : `¥${Number(order.amount).toFixed(2)}`}
                                            </div>
                                            <div className="text-[11px] text-gray-400 mt-0.5">
                                                {new Date(order.createdAt).toLocaleString('zh-CN', {
                                                    month: 'numeric',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                                        {order.status === 'pending' && (
                                            <>
                                                <button
                                                    onClick={() => handleCancelOrder(order._id)}
                                                    disabled={actionLoadingId === order._id}
                                                    className="px-4 py-2 text-sm text-gray-500 hover:bg-gray-100 rounded-xl transition"
                                                >
                                                    取消订单
                                                </button>
                                                <button
                                                    onClick={() => setCheckoutOrder(order)}
                                                    className="px-5 py-2 text-sm bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold rounded-xl shadow hover:shadow-md transition flex items-center gap-1.5"
                                                >
                                                    <CreditCard className="w-4 h-4" />
                                                    立即支付
                                                </button>
                                            </>
                                        )}

                                        {order.status === 'paid' && (
                                            <>
                                                {canRefund && (
                                                    <button
                                                        onClick={() => handleRefundOrder(order._id)}
                                                        disabled={actionLoadingId === order._id}
                                                        className="px-4 py-2 text-sm text-gray-500 hover:bg-gray-100 rounded-xl transition"
                                                    >
                                                        模拟退款
                                                    </button>
                                                )}
                                                {consultationId && (
                                                    <button
                                                        onClick={() => navigate(`/consultation/${consultationId}`)}
                                                        className="px-5 py-2 text-sm bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 transition flex items-center gap-1.5"
                                                    >
                                                        <MessageCircle className="w-4 h-4" />
                                                        进入 AI 预问诊室
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>

            <PaymentCheckoutModal
                isOpen={Boolean(checkoutOrder)}
                order={checkoutOrder}
                onClose={() => setCheckoutOrder(null)}
                onPaid={(data) => {
                    setCheckoutOrder(null);
                    if (data?.consultation?._id) {
                        navigate(`/consultation/${data.consultation._id}`);
                    } else {
                        fetchOrders();
                    }
                }}
            />
        </div>
    );
};

export default MyOrders;
