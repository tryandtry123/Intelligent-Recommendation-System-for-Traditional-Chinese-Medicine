import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sprout, Search, BookOpen, User } from 'lucide-react';

const Navbar = () => {
    const location = useLocation();

    const isActive = (path) => {
        return location.pathname === path ? 'text-primary font-bold' : 'text-gray-600 hover:text-primary';
    };

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-t-0 border-x-0 rounded-none px-6 py-4">
            <div className="container flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="p-2 bg-primary/10 rounded-full group-hover:bg-primary/20 transition-colors">
                        <Sprout className="w-6 h-6 text-primary" />
                    </div>
                    <span className="text-xl font-bold text-primary tracking-tight">
                        中医智推 <span className="text-sm font-normal text-gray-500">TCM AI</span>
                    </span>
                </Link>

                <div className="hidden md:flex items-center gap-8">
                    <Link to="/" className={`flex items-center gap-1 transition-colors ${isActive('/')}`}>
                        首页
                    </Link>
                    <Link to="/recommend" className={`flex items-center gap-1 transition-colors ${isActive('/recommend')}`}>
                        <Search className="w-4 h-4" />
                        智能辨证
                    </Link>
                    <Link to="/herbs" className={`flex items-center gap-1 transition-colors ${isActive('/herbs')}`}>
                        <BookOpen className="w-4 h-4" />
                        本草百科
                    </Link>
                    <Link to="/prescriptions" className={`flex items-center gap-1 transition-colors ${isActive('/prescriptions')}`}>
                        <BookOpen className="w-4 h-4" />
                        方剂大全
                    </Link>
                </div>

                <div className="flex items-center gap-4">
                    <Link to="/login" className="btn btn-primary py-2 px-4 text-sm">
                        <User className="w-4 h-4 mr-2" />
                        登录
                    </Link>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
