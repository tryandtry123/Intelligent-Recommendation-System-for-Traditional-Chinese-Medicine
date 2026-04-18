import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, BookOpen, User, Stethoscope } from 'lucide-react';

/**
 * MobileBottomNav - 移动端底部导航栏
 *
 * 功能说明：
 * - 仅在移动端显示（`md:hidden`），提供常用页面的快速入口
 * - 根据当前路由高亮激活项，增强定位感与可用性
 * - 使用图标 + 文字双重表达，降低学习成本
 *
 * 数据流：
 * 1. 通过 useLocation 获取当前 pathname
 * 2. 遍历 navItems 生成底部导航按钮
 * 3. 当 pathname 与 item.path 相等时应用激活态样式
 *
 * 依赖：
 * - react-router-dom: Link / useLocation
 * - lucide-react: 底部导航图标
 */
const MobileBottomNav = () => {
    const location = useLocation();

    // 底部导航配置：移动端高频入口
    const navItems = [
        { path: '/', label: '首页', icon: Home },
        { path: '/recommend', label: '辨证', icon: Search },
        { path: '/doctors', label: '问诊', icon: Stethoscope },
        { path: '/herbs', label: '百科', icon: BookOpen },
        { path: '/profile', label: '我的', icon: User },
    ];

    return (
        /* 固定底部导航容器（仅移动端显示，适配安全区） */
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-area-bottom">
            <div className="flex justify-around items-center h-16">
                {navItems.map((item) => {
                    // 激活态：当前路由与导航路径完全匹配
                    const isActive = location.pathname === item.path;
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex flex-col items-center justify-center w-full h-full py-2 transition-colors ${isActive
                                ? 'text-primary'
                                : 'text-gray-500 hover:text-primary'
                                }`}
                        >
                            <Icon className={`w-6 h-6 mb-1 ${isActive ? 'scale-110' : ''} transition-transform`} />
                            <span className={`text-xs ${isActive ? 'font-bold' : 'font-medium'}`}>
                                {item.label}
                            </span>
                            {isActive && (
                                <span className="absolute bottom-1 w-1 h-1 bg-primary rounded-full" />
                            )}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};

export default MobileBottomNav;
