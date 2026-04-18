import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * ProtectedRoute - 路由守卫组件
 *
 * 功能说明：
 * - 拦截需要认证的页面访问，未登录用户自动跳转登录页
 * - 支持角色级访问控制（如仅 admin 可访问）
 * - 登录页可通过 state.from 获取原始目标路径，实现登录后回跳
 *
 * 数据流：
 * 1. 从 AuthContext 读取 loading / isAuthenticated / user
 * 2. loading 阶段显示统一加载占位
 * 3. 未登录时重定向到 /login，并记录来源路径
 * 4. 需要角色校验时，若角色不匹配重定向到首页
 * 5. 校验通过后正常渲染 children
 *
 * @param {Object} props 组件参数
 * @param {React.ReactNode} props.children 受保护的页面组件
 * @param {string[]} [props.roles] 可选角色白名单
 */
const ProtectedRoute = ({ children, roles }) => {
    const { user, loading, isAuthenticated } = useAuth();
    const location = useLocation();

    // 认证初始化中：先显示加载态，避免页面闪烁或误跳转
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

    // 未登录：重定向到登录页，并携带原访问路径
    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location.pathname }} replace />;
    }

    // 角色校验：若配置了 roles 且当前用户角色不在白名单内，则拒绝访问
    if (roles && !roles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    // 校验通过：放行渲染目标页面
    return children;
};

export default ProtectedRoute;
