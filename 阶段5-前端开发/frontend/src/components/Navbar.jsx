import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Sprout, Search, BookOpen, User, LogOut, History as HistoryIcon,
    Settings, Calendar
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Navbar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isAuthenticated, logout } = useAuth();

    const isActive = (path) => {
        return location.pathname === path ? 'text-primary font-bold' : 'text-gray-600 hover:text-primary';
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-t-0 border-x-0 rounded-none px-6 py-4">
            <div className="container flex items-center justify-between">
                <Link to="/" className="flex items-center gap-3 group">
                    <div className="relative p-2 rounded-xl bg-gradient-to-br from-primary/10 to-secondary/20 group-hover:from-primary/20 group-hover:to-secondary/30 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                        <Sprout className="w-6 h-6 text-primary group-hover:text-primary-dark transition-colors" />
                        <div className="absolute inset-0 rounded-xl bg-primary/5 blur-sm group-hover:blur-md transition-all opacity-0 group-hover:opacity-100" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-2xl font-bold gradient-text tracking-wide font-serif group-hover:opacity-80 transition-opacity">
                            中医智推
                        </span>
                        <span className="text-[10px] font-medium text-primary/60 tracking-[0.2em] uppercase -mt-1 group-hover:tracking-[0.3em] transition-all duration-300">
                            TCM AI System
                        </span>
                    </div>
                </Link>

                <div className="hidden md:flex items-center gap-2">
                    {[
                        { path: '/', label: '首页', icon: null },
                        { path: '/recommend', label: '智能辨证', icon: Search },
                        { path: '/algorithm', label: '算法演示', icon: Sprout },
                        { path: '/herbs', label: '本草百科', icon: BookOpen },
                        { path: '/prescriptions', label: '方剂大全', icon: BookOpen },
                        { path: '/recipes', label: '药膳食疗', icon: BookOpen },
                        { path: '/seasonal', label: '四季养生', icon: Calendar },
                        { path: '/knowledge', label: '科普知识', icon: BookOpen },
                        ...(isAuthenticated ? [{ path: '/history', label: '辨证历史', icon: HistoryIcon }] : []),
                        ...(user?.role === 'admin' ? [{ path: '/admin/prescriptions', label: '管理后台', icon: Settings }] : [])
                    ].map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`relative px-4 py-2 rounded-full flex items-center gap-2 transition-all duration-300 group overflow-hidden
                                ${location.pathname === item.path
                                    ? 'text-primary font-bold bg-primary/10 shadow-sm ring-1 ring-primary/20'
                                    : 'text-gray-600 hover:text-primary hover:bg-gray-50'
                                }`}
                        >
                            {location.pathname === item.path && (
                                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50" />
                            )}
                            {item.icon && (
                                <item.icon className={`w-4 h-4 transition-transform duration-300 ${location.pathname === item.path ? 'scale-110' : 'group-hover:scale-110 group-hover:rotate-6'}`} />
                            )}
                            <span className="relative z-10">{item.label}</span>
                            {location.pathname === item.path && (
                                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                            )}
                        </Link>
                    ))}
                </div>

                <div className="flex items-center gap-4">
                    {isAuthenticated ? (
                        <div className="flex items-center gap-3">
                            <Link
                                to="/profile"
                                className="flex items-center gap-2 px-3 py-2 bg-primary/10 rounded-full hover:bg-primary/20 transition-colors"
                            >
                                <User className="w-4 h-4 text-primary" />
                                <span className="text-sm font-medium text-primary">{user?.username}</span>
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-red-500 transition-colors"
                            >
                                <LogOut className="w-4 h-4" />
                                退出
                            </button>
                        </div>
                    ) : (
                        <Link to="/login" className="btn btn-primary py-2 px-4 text-sm">
                            <User className="w-4 h-4 mr-2" />
                            登录
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;

