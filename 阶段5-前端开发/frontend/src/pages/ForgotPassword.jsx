import React from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Mail, Phone, ArrowLeft } from 'lucide-react';

const ForgotPassword = () => {
    return (
        <div className="min-h-screen flex items-center justify-center px-4" style={{ paddingTop: '80px' }}>
            <div className="glass-card w-full max-w-md p-8 animate-fade-in">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                        <KeyRound className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-primary mb-2">忘记密码</h1>
                    <p className="text-gray-600">请联系管理员重置您的密码</p>
                </div>

                {/* Contact Information */}
                <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <Mail className="w-5 h-5 text-primary" />
                            联系方式
                        </h3>

                        <div className="space-y-3 text-sm">
                            <div className="flex items-start gap-2">
                                <Phone className="w-4 h-4 text-gray-500 mt-0.5" />
                                <div>
                                    <p className="text-gray-700 font-medium">客服电话</p>
                                    <p className="text-gray-600">400-XXX-XXXX</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-2">
                                <Mail className="w-4 h-4 text-gray-500 mt-0.5" />
                                <div>
                                    <p className="text-gray-700 font-medium">客服邮箱</p>
                                    <p className="text-gray-600">support@tcm-system.com</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-sm text-gray-700">
                            <strong>温馨提示：</strong>为了您的账户安全，请提供您的注册手机号和用户名以便客服人员核实您的身份。
                        </p>
                    </div>

                    {/* Future Feature Notice */}
                    <div className="text-center text-sm text-gray-500">
                        <p>手机验证码重置功能即将上线，敬请期待！</p>
                    </div>

                    {/* Back to Login */}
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
