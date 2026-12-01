import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, ShieldCheck, CheckCircle2, CreditCard, Smartphone,
    Sparkles, Loader2, AlertCircle
} from 'lucide-react';
import { ordersAPI } from '../services/api';

/**
 * PaymentCheckoutModal - 问诊模拟收银台弹窗
 *
 * 功能说明：
 * - 在演示环境中呈现完整的商业收银台流程（支持微信/支付宝模拟支付或 ¥0 义诊确认）
 * - 支付成功后由后端原子激活订单并生成 AI 预问诊会话
 */
const PaymentCheckoutModal = ({ isOpen, order, onClose, onPaid }) => {
    const [paymentMethod, setPaymentMethod] = useState('wechat_mock');
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (order) {
            setPaymentMethod(order.amount === 0 ? 'free' : 'wechat_mock');
            setError('');
        }
    }, [order]);

    if (!isOpen || !order) return null;

    const isFree = Number(order.amount || 0) === 0;

    const handleConfirmPay = async () => {
        try {
            setPaying(true);
            setError('');
            const method = isFree ? 'free' : paymentMethod;
            const res = await ordersAPI.payOrder(order._id, method);
            if (res.data.success) {
                onPaid?.(res.data.data);
            }
        } catch (err) {
            setError(err.response?.data?.message || '支付处理失败，请重试');
        } finally {
            setPaying(false);
        }
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
            >
                <motion.div
                    initial={{ scale: 0.94, opacity: 0, y: 16 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.94, opacity: 0, y: 16 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
                >
                    {/* 顶部栏 */}
                    <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white relative">
                        <button
                            onClick={onClose}
                            disabled={paying}
                            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-xs mb-3">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            演示环境 · 模拟支付（不会真实扣款）
                        </div>
                        <h3 className="text-xl font-bold">确认订单并支付</h3>
                        <p className="text-emerald-100 text-xs mt-1">订单号：{order.orderNo}</p>
                    </div>

                    {/* 内容区 */}
                    <div className="p-6 space-y-5">
                        {/* 服务摘要 */}
                        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-2.5">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-500">咨询项目</span>
                                <span className="font-semibold text-gray-800 text-right max-w-[220px] truncate">
                                    {order.title}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-500">基础问诊费</span>
                                <span className="text-gray-700">¥{Number(order.baseFee || 0).toFixed(2)}</span>
                            </div>
                            {Number(order.addonFee || 0) > 0 && (
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-emerald-600 flex items-center gap-1">
                                        <Sparkles className="w-3.5 h-3.5" />
                                        深度辨证调理方案包
                                    </span>
                                    <span className="text-emerald-700 font-medium">
                                        +¥{Number(order.addonFee).toFixed(2)}
                                    </span>
                                </div>
                            )}
                            <div className="pt-2.5 border-t border-gray-200 flex items-center justify-between">
                                <span className="font-bold text-gray-800">应付金额</span>
                                <span className="text-2xl font-bold text-emerald-600">
                                    ¥{Number(order.amount || 0).toFixed(2)}
                                </span>
                            </div>
                        </div>

                        {/* 支付方式选择 */}
                        {!isFree ? (
                            <div className="space-y-2.5">
                                <p className="text-sm font-semibold text-gray-700">选择模拟支付方式</p>
                                {[
                                    {
                                        id: 'wechat_mock',
                                        label: '微信支付（模拟）',
                                        desc: '推荐 · 即时确认开启 AI 预问诊',
                                        icon: Smartphone,
                                        accent: 'text-green-600 bg-green-50'
                                    },
                                    {
                                        id: 'alipay_mock',
                                        label: '支付宝（模拟）',
                                        desc: '快捷支付通道演示',
                                        icon: CreditCard,
                                        accent: 'text-blue-600 bg-blue-50'
                                    }
                                ].map((item) => {
                                    const Icon = item.icon;
                                    const active = paymentMethod === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setPaymentMethod(item.id)}
                                            className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center justify-between transition ${
                                                active
                                                    ? 'border-emerald-500 bg-emerald-50/40'
                                                    : 'border-gray-100 hover:border-gray-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.accent}`}>
                                                    <Icon className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-800 text-sm">{item.label}</div>
                                                    <div className="text-xs text-gray-400">{item.desc}</div>
                                                </div>
                                            </div>
                                            <CheckCircle2
                                                className={`w-5 h-5 ${active ? 'text-emerald-600' : 'text-gray-200'}`}
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-sm text-emerald-700 flex items-center gap-2.5">
                                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                                <span>本次为公益义诊免单服务，确认后立即进入 AI 预问诊室。</span>
                            </div>
                        )}

                        {error && (
                            <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="flex gap-3 pt-1">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={paying}
                                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition"
                            >
                                暂不支付
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmPay}
                                disabled={paying}
                                className="flex-[1.5] py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold shadow-lg shadow-emerald-200 hover:shadow-xl transition flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                                {paying ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        处理中...
                                    </>
                                ) : isFree ? (
                                    '确认开启问诊'
                                ) : (
                                    `确认模拟支付 ¥${Number(order.amount).toFixed(2)}`
                                )}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default PaymentCheckoutModal;
