import React from 'react';
import Navbar from './Navbar';
import MobileBottomNav from './MobileBottomNav';

const Layout = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            {/* 手机端底部导航需要额外间距避免内容被遮挡 */}
            <main className="flex-grow pt-24 px-4 pb-32 md:pb-12 overflow-x-hidden">
                <div className="container max-w-full">
                    {children}
                </div>
            </main>
            {/* 桌面端显示的页脚 - 手机端隐藏，因为有底部导航 */}
            <footer className="hidden md:block bg-white border-t border-gray-100 py-8 mt-auto">
                <div className="container text-center text-gray-500 text-sm">
                    <p>© 2025 中医药智能推荐系统. All rights reserved.</p>
                    <p className="mt-2">传承精华 · 守正创新</p>
                </div>
            </footer>
            {/* 移动端底部导航 - 仅在手机端显示 */}
            <MobileBottomNav />
        </div>
    );
};

export default Layout;

