import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * 路由守卫组件
 * 未登录用户将被重定向到登录页面，登录后自动跳回原页面
 * @param {Object} props
 * @param {React.ReactNode} props.children - 需要保护的子组件
 * @param {string[]} [props.roles] - 可选，限制可访问的用户角色
 */
const ProtectedRoute = ({ children, roles }) => {
    const { user, loading, isAuthenticated } = useAuth();
    const location = useLocation();

    // 等待认证状态加载完成
    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50 text-emerald-600">
                <div className="flex flex-col items-center">
                    <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="mt-4 text-emerald-700 font-medium">加载中...</p>
                </div>
            </div>
        );
    }

    // 未登录，重定向到登录页
    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location.pathname }} replace />;
    }

    // 角色校验（如限制仅 admin 访问）
    if (roles && !roles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
};

export default ProtectedRoute;
