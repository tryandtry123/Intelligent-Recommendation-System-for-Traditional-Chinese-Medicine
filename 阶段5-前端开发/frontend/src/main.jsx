import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Recommendation from './pages/Recommendation';
import Herbs from './pages/Herbs';
import Prescriptions from './pages/Prescriptions';
import Recipes from './pages/Recipes';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import History from './pages/History';
import Profile from './pages/Profile';
import AccountSecurity from './pages/AccountSecurity';
import AdminPrescriptions from './pages/AdminPrescriptions';
import AlgorithmDemo from './pages/AlgorithmDemo';
import SeasonalHealth from './pages/SeasonalHealth';
import KnowledgeBase from './pages/KnowledgeBase';
import Community from './pages/Community';
import PostDetail from './pages/PostDetail';
import Doctors from './pages/Doctors';
import Consultation from './pages/Consultation';
import MyConsultations from './pages/MyConsultations';
import DoctorApply from './pages/DoctorApply';
import AdminDoctors from './pages/AdminDoctors';
import api from './services/api';


import './index.css';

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
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/recommend" element={<Recommendation />} />
                        <Route path="/algorithm" element={<AlgorithmDemo />} />
                        <Route path="/herbs" element={<Herbs />} />
                        <Route path="/prescriptions" element={<Prescriptions />} />
                        <Route path="/recipes" element={<Recipes />} />
                        <Route path="/login" element={<Login />} />

                        <Route path="/register" element={<Register />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/history" element={<History />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/account-security" element={<AccountSecurity />} />
                        <Route path="/admin/prescriptions" element={<AdminPrescriptions />} />
                        <Route path="/admin/doctors" element={<AdminDoctors />} />
                        <Route path="/seasonal" element={<SeasonalHealth />} />
                        <Route path="/knowledge" element={<KnowledgeBase />} />
                        <Route path="/community" element={<Community />} />
                        <Route path="/community/:id" element={<PostDetail />} />
                        <Route path="/doctors" element={<Doctors />} />
                        <Route path="/consultation/:id" element={<Consultation />} />
                        <Route path="/my-consultations" element={<MyConsultations />} />
                        <Route path="/doctor-apply" element={<DoctorApply />} />
                    </Routes>
                </Layout>
            </BrowserRouter>
        </AuthProvider>
    );
};


ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
