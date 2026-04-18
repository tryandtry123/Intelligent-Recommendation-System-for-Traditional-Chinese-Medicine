/**
 * ForgotPassword - 忘记密码页面
 *
 * 功能说明：
 * - 展示密码找回的引导页面，提示用户联系管理员人工重置密码
 * - 显示客服联系方式（电话和邮箱）
 * - 底部提供"返回登录"入口
 * - 当前为静态提示页面，无实际后端短信/邮箱验证码重置功能（预留提示）
 *
 * 数据流：
 * - 无网络请求，纯静态展示页面
 * - 用户联系管理员后由管理员在后端人工重置密码
 *
 * 依赖：
 * - react-router-dom: 提供导航 Link 组件跳转回登录页
 * - lucide-react: 提供 KeyRound/Mail/Phone/ArrowLeft 等业务图标
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Mail, Phone, ArrowLeft } from 'lucide-react';

/**
 * 忘记密码页面组件
 *
 * 说明：
 * - 这是一个纯静态展示页面，无状态，无表单提交逻辑
 * - 目的：在真实的后端邮件/短信验证码重置功能上线前，
 *         作为占位页面引导用户联系平台客服人工处理
 */
const ForgotPassword = () => {
    return (
        <div className="min-h-screen flex items-center justify-center px-4" style={{ paddingTop: '80px' }}>
            <div className="glass-card w-full max-w-md p-8 animate-fade-in">
                {/* 页面标题区：图标 + 主标题 + 副标题 */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                        <KeyRound className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-primary mb-2">忘记密码</h1>
                    <p className="text-gray-600">请联系管理员重置您的密码</p>
                </div>

                {/* 联系方式卡片 */}
                <div className="space-y-6">
                    {/* 客服联系方式区 */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <Mail className="w-5 h-5 text-primary" />
                            联系方式
                        </h3>

                        <div className="space-y-3 text-sm">
                            {/* 客服电话 */}
                            <div className="flex items-start gap-2">
                                <Phone className="w-4 h-4 text-gray-500 mt-0.5" />
                                <div>
                                    <p className="text-gray-700 font-medium">客服电话</p>
                                    <p className="text-gray-600">400-XXX-XXXX</p>
                                </div>
                            </div>

                            {/* 客服邮箱 */}
                            <div className="flex items-start gap-2">
                                <Mail className="w-4 h-4 text-gray-500 mt-0.5" />
                                <div>
                                    <p className="text-gray-700 font-medium">客服邮箱</p>
                                    <p className="text-gray-600">support@tcm-system.com</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 安全提示区 */}
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-sm text-gray-700">
                            <strong>温馨提示：</strong>
                            为了您的账户安全，请提供您的注册手机号和用户名以便客服人员核实您的身份。
                        </p>
                    </div>

                    {/* 未来功能预告区 */}
                    <div className="text-center text-sm text-gray-500">
                        <p>手机验证码重置功能即将上线，敬请期待！</p>
                    </div>

                    {/* 返回登录入口 */}
                    <Link
                        to="/login"
                        className="flex items-center justify-center gap-2 w-full py-3 text-primary border-2 border-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        返回登录
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
