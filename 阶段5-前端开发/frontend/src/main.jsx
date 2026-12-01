import React, { useEffect, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AgentChat from './components/AgentChat';
import api from './services/api';

import './index.css';

/**
 * main.jsx - 前端应用入口文件
 *
 * 功能说明：
 * - 负责创建并挂载 React 根节点，启动整个前端应用
 * - 配置全局路由结构（公开路由、登录保护路由、管理员路由）
 * - 统一接入 AuthProvider 提供全局认证状态
 * - 使用 React.lazy + Suspense 实现页面级按需加载（代码分割）
 * - 在应用启动时预热后端 health 接口，降低首次请求冷启动延迟
 * - 在路由层外挂载 AgentChat，实现全局可用的智能助手入口
 *
 * 数据流：
 * 1. ReactDOM.createRoot 挂载 <App />
 * 2. App 通过 AuthProvider 注入全局用户上下文
 * 3. BrowserRouter + Routes 根据 URL 匹配页面组件
 * 4. ProtectedRoute 根据登录状态/角色控制页面访问权限
 * 5. App 首次渲染时 useEffect 触发后端预热请求
 *
 * 依赖：
 * - react-router-dom: 路由系统（BrowserRouter / Routes / Route）
 * - AuthProvider: 认证上下文容器
 * - ProtectedRoute: 路由守卫组件（登录/角色控制）
 * - React.lazy / Suspense: 懒加载与加载兜底
 * - api: 后端请求实例（用于启动预热）
 */

// 页面组件懒加载配置：按路由维度拆分打包体积，提升首屏加载体验
const Home = React.lazy(() => import('./pages/Home'));
const Recommendation = React.lazy(() => import('./pages/Recommendation'));
const Herbs = React.lazy(() => import('./pages/Herbs'));
const Prescriptions = React.lazy(() => import('./pages/Prescriptions'));
const Recipes = React.lazy(() => import('./pages/Recipes'));
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const History = React.lazy(() => import('./pages/History'));
const Profile = React.lazy(() => import('./pages/Profile'));
const AccountSecurity = React.lazy(() => import('./pages/AccountSecurity'));
const AdminPrescriptions = React.lazy(() => import('./pages/AdminPrescriptions'));
const AlgorithmDemo = React.lazy(() => import('./pages/AlgorithmDemo'));
const SeasonalHealth = React.lazy(() => import('./pages/SeasonalHealth'));
const KnowledgeBase = React.lazy(() => import('./pages/KnowledgeBase'));
const Community = React.lazy(() => import('./pages/Community'));
const PostDetail = React.lazy(() => import('./pages/PostDetail'));
const Doctors = React.lazy(() => import('./pages/Doctors'));
const Consultation = React.lazy(() => import('./pages/Consultation'));
const MyConsultations = React.lazy(() => import('./pages/MyConsultations'));
const MyOrders = React.lazy(() => import('./pages/MyOrders'));
const DoctorApply = React.lazy(() => import('./pages/DoctorApply'));
const AdminDoctors = React.lazy(() => import('./pages/AdminDoctors'));
const TongueDiagnosis = React.lazy(() => import('./pages/TongueDiagnosis'));
const KnowledgeGraph = React.lazy(() => import('./pages/KnowledgeGraph'));
const HealthReport = React.lazy(() => import('./pages/HealthReport'));

/**
 * 懒加载兜底组件。
 * 当页面 chunk 还未加载完成时显示统一 loading 视图。
 */
const LoadingFallback = () => (
    <div className="flex h-screen items-center justify-center bg-gray-50 text-emerald-600">
        <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-emerald-700 font-medium">加载中...</p>
        </div>
    </div>
);

/**
 * 应用根组件。
 * 负责全局 Provider、路由树、懒加载边界与应用启动副作用。
 */
const App = () => {
    /**
     * 副作用：应用启动预热
     * 静默调用 /health，减少用户首次业务请求等待时间。
     */
    useEffect(() => {
        const warmupBackend = async () => {
            try {
                // 静默调用 health 接口预热后端
                await api.get('/health');
                console.log('[Warmup] Backend API 预热成功');
            } catch (error) {
                // 预热失败不影响应用正常运行
                console.log('[Warmup] Backend API 预热中...');
            }
        };
        warmupBackend();
    }, []);

    return (
        <ThemeProvider>
        <AuthProvider>
            <BrowserRouter>
                <Layout>
                    <Suspense fallback={<LoadingFallback />}>
                        <Routes>
                            {/* 公开路由：无需登录即可访问 */}
                            <Route path="/" element={<Home />} />
                            <Route path="/recommend" element={<Recommendation />} />
                            <Route path="/algorithm" element={<AlgorithmDemo />} />
                            <Route path="/herbs" element={<Herbs />} />
                            <Route path="/prescriptions" element={<Prescriptions />} />
                            <Route path="/recipes" element={<Recipes />} />
                            <Route path="/login" element={<Login />} />
                            <Route path="/register" element={<Register />} />
                            <Route path="/forgot-password" element={<ForgotPassword />} />
                            <Route path="/seasonal" element={<SeasonalHealth />} />
                            <Route path="/knowledge" element={<KnowledgeBase />} />
                            <Route path="/community" element={<Community />} />
                            <Route path="/community/:id" element={<PostDetail />} />
                            <Route path="/doctors" element={<Doctors />} />
                            <Route path="/doctor-apply" element={<DoctorApply />} />
                            <Route path="/tongue" element={<TongueDiagnosis />} />
                            <Route path="/knowledge-graph" element={<KnowledgeGraph />} />
                            <Route path="/report" element={<HealthReport />} />

                            {/* 登录保护路由：必须认证通过后才能访问 */}
                            <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
                            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                            <Route path="/account-security" element={<ProtectedRoute><AccountSecurity /></ProtectedRoute>} />
                            <Route path="/consultation/:id" element={<ProtectedRoute><Consultation /></ProtectedRoute>} />
                            <Route path="/my-consultations" element={<ProtectedRoute><MyConsultations /></ProtectedRoute>} />
                            <Route path="/my-orders" element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />

                            {/* 管理员路由：需满足 admin 角色 */}
                            <Route path="/admin/prescriptions" element={<ProtectedRoute roles={['admin']}><AdminPrescriptions /></ProtectedRoute>} />
                            <Route path="/admin/doctors" element={<ProtectedRoute roles={['admin']}><AdminDoctors /></ProtectedRoute>} />
                        </Routes>
                    </Suspense>
                </Layout>
                {/* 全局智能助手：常驻在路由容器外层 */}
                <AgentChat />
            </BrowserRouter>
        </AuthProvider>
        </ThemeProvider>
    );
};

// 应用挂载入口：渲染到 public/index.html 中 id 为 root 的节点
ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
