import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, BookOpen, User, Stethoscope } from 'lucide-react';

/**
 * MobileBottomNav - 移动端底部导航栏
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
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#FAF7F0]/95 backdrop-blur-xl border-t border-[#234F2D]/12 z-50 safe-area-bottom shadow-[0_-8px_24px_rgba(23,53,29,0.08)]">
            <div className="flex justify-around items-center h-16 px-2">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`relative flex flex-col items-center justify-center w-full h-full py-1.5 transition-colors ${
                                isActive ? 'text-[#234F2D]' : 'text-[#5A655D] hover:text-[#234F2D]'
                            }`}
                        >
                            <div
                                className={`px-3 py-1 rounded-full transition-all ${
                                    isActive ? 'bg-[#234F2D]/12' : ''
                                }`}
                            >
                                <Icon className={`w-5 h-5 ${isActive ? 'scale-105' : ''} transition-transform`} />
                            </div>
                            <span className={`text-[11px] mt-0.5 ${isActive ? 'font-bold' : 'font-medium'}`}>
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};

export default MobileBottomNav;
