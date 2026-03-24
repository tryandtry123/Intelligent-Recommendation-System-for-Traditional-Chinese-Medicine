import React, { useEffect, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AgentChat from './components/AgentChat';
import api from './services/api';

import './index.css';

// Lazy load page components for code splitting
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
const DoctorApply = React.lazy(() => import('./pages/DoctorApply'));
const AdminDoctors = React.lazy(() => import('./pages/AdminDoctors'));

const LoadingFallback = () => (
    <div className="flex h-screen items-center justify-center bg-gray-50 text-emerald-600">
        <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-emerald-700 font-medium">加载中...</p>
        </div>
    </div>
);

const App = () => {
    // 应用启动时预热后端 API，避免冷启动延迟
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
        <AuthProvider>
            <BrowserRouter>
                <Layout>
                    <Suspense fallback={<LoadingFallback />}>
                        <Routes>
                            {/* 公开路由 */}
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

                            {/* 需要登录的路由 */}
                            <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
                            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                            <Route path="/account-security" element={<ProtectedRoute><AccountSecurity /></ProtectedRoute>} />
                            <Route path="/consultation/:id" element={<ProtectedRoute><Consultation /></ProtectedRoute>} />
                            <Route path="/my-consultations" element={<ProtectedRoute><MyConsultations /></ProtectedRoute>} />

                            {/* 管理员路由 */}
                            <Route path="/admin/prescriptions" element={<ProtectedRoute roles={['admin']}><AdminPrescriptions /></ProtectedRoute>} />
                            <Route path="/admin/doctors" element={<ProtectedRoute roles={['admin']}><AdminDoctors /></ProtectedRoute>} />
                        </Routes>
                    </Suspense>
                </Layout>
                <AgentChat />
            </BrowserRouter>
        </AuthProvider>
    );
};

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
