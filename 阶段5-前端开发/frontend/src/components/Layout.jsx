import React from 'react';
import Navbar from './Navbar';
import MobileBottomNav from './MobileBottomNav';

/**
 * Layout - 全局页面骨架组件
 *
 * 功能说明：
 * - 为所有页面提供统一布局结构（顶部导航 + 主内容区 + 页脚/底部导航）
 * - 处理桌面端与移动端的差异化导航展示
 * - 为主内容区域预留顶部与底部安全间距，避免被固定导航遮挡
 *
 * 数据流：
 * 1. 接收路由页面传入的 children
 * 2. children 渲染在主内容容器 main 内
 * 3. Navbar 与 MobileBottomNav 作为全局导航常驻显示
 *
 * 依赖：
 * - Navbar: 顶部导航组件
 * - MobileBottomNav: 移动端底部导航组件
 */
const Layout = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col">
            {/* 顶部导航：全端显示 */}
            <Navbar />

            {/* 主内容区：预留顶部导航和移动端底部导航间距 */}
            <main className="flex-grow pt-24 px-4 pb-32 md:pb-12 overflow-x-hidden">
                {/* 内容容器：统一页面宽度与水平边距 */}
                <div className="container max-w-full">
                    {children}
                </div>
            </main>

            {/* 桌面端页脚：中大屏显示，移动端隐藏 */}
            <footer className="hidden md:block bg-white border-t border-gray-100 py-8 mt-auto">
                <div className="container text-center text-gray-500 text-sm">
                    <p>© 2025 中医药智能推荐系统. All rights reserved.</p>
                    <p className="mt-2">传承精华 · 守正创新</p>
                </div>
            </footer>

            {/* 移动端底部导航：仅小屏显示 */}
            <MobileBottomNav />
        </div>
    );
};

export default Layout;
