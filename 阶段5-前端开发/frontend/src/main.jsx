import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Recommendation from './pages/Recommendation';
import './index.css';

const App = () => {
    return (
        <BrowserRouter>
            <Layout>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/recommend" element={<Recommendation />} />
                    <Route path="/herbs" element={<div className="text-center py-20">本草百科功能开发中...</div>} />
                    <Route path="/prescriptions" element={<div className="text-center py-20">方剂大全功能开发中...</div>} />
                    <Route path="/login" element={<div className="text-center py-20">登录功能开发中...</div>} />
                </Routes>
            </Layout>
        </BrowserRouter>
    );
};

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
