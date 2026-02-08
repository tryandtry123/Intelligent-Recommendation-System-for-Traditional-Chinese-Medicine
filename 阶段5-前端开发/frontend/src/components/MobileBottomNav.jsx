import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, BookOpen, User, Stethoscope } from 'lucide-react';

/**
 * 移动端底部导航栏组件
 * 仅在小屏幕（<768px）显示，为老年用户提供更直观的导航体验
 */
const MobileBottomNav = () => {
    const location = useLocation();

    const navItems = [
        { path: '/', label: '首页', icon: Home },
        { path: '/recommend', label: '辨证', icon: Search },
        { path: '/doctors', label: '问诊', icon: Stethoscope },
        { path: '/herbs', label: '百科', icon: BookOpen },
        { path: '/profile', label: '我的', icon: User },
    ];

    return (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-area-bottom">
            <div className="flex justify-around items-center h-16">
                {navItems.map((item) => {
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
