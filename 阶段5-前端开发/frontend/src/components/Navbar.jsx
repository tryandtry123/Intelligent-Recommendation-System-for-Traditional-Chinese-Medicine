import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Sprout, Search, BookOpen, User, LogOut, History as HistoryIcon,
    Settings, Calendar, Menu, X, MessageCircle, Home, Cpu, Utensils, Leaf, Stethoscope, Receipt, ScanLine, Network, ScrollText, Sun, Moon
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Navbar - 全局导航栏组件
 *
 * 视觉升级：
 * - 在全画幅 Hero 页面顶部采用深林半透明玻璃态，滚动后平滑过渡为温润宣纸磨砂导航栏
 * - 统一的松烟绿(#234F2D) + 琥珀金(#C49152)印章式品牌视觉语言
 */
const Navbar = ({ transparentOverHero = false }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isAuthenticated, logout } = useAuth();
    const { isDark, toggleTheme } = useTheme();

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 36);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const overDarkHero = transparentOverHero && !isScrolled;

    const handleLogout = () => {
        logout();
        navigate('/');
        setIsMenuOpen(false);
    };

    const menuGroups = [
        {
            title: '首页',
            items: [
                { path: '/', label: '首页', icon: Home }
            ]
        },
        {
            title: '智能工具',
            items: [
                { path: '/recommend', label: '智能辨证', icon: Search },
                { path: '/tongue', label: 'AI 望舌辨证', icon: ScanLine },
                { path: '/knowledge-graph', label: '知识图谱漫游', icon: Network },
                { path: '/report', label: '调养卷轴报告', icon: ScrollText },
                { path: '/doctors', label: '名医问诊', icon: Stethoscope },
                { path: '/algorithm', label: '算法演示', icon: Cpu },
                ...(isAuthenticated ? [
                    { path: '/my-consultations', label: '我的问诊', icon: MessageCircle },
                    { path: '/my-orders', label: '我的订单', icon: Receipt }
                ] : [])
            ]
        },
        {
            title: '中医知识库',
            items: [
                { path: '/herbs', label: '本草百科', icon: Leaf },
                { path: '/prescriptions', label: '方剂大全', icon: BookOpen },
                { path: '/knowledge', label: '科普知识', icon: BookOpen }
            ]
        },
        {
            title: '养生专区',
            items: [
                { path: '/recipes', label: '药膳食疗', icon: Utensils },
                { path: '/seasonal', label: '四季养生', icon: Calendar }
            ]
        },
        {
            title: '社区互动',
            items: [
                { path: '/community', label: '社区问答', icon: MessageCircle },
                ...(isAuthenticated ? [{ path: '/history', label: '辨证历史', icon: HistoryIcon }] : [])
            ]
        },
        ...(user?.role === 'admin' ? [{
            title: '管理',
            items: [
                { path: '/admin/prescriptions', label: '方剂管理', icon: Settings },
                { path: '/admin/doctors', label: '医生审核', icon: Stethoscope }
            ]
        }] : [])
    ];

    const topNavItems = [
        { path: '/', label: '首页', icon: Home },
        { path: '/recommend', label: '智能辨证', icon: Search },
        { path: '/tongue', label: 'AI望舌', icon: ScanLine },
        { path: '/knowledge-graph', label: '知识图谱', icon: Network },
        { path: '/doctors', label: '问诊', icon: Stethoscope },
        { path: '/herbs', label: '本草', icon: Leaf }
    ];

    return (
        <>
            <nav
                className={`fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 transition-all duration-300 ${
                    overDarkHero
                        ? 'py-3.5 bg-[#122618]/45 backdrop-blur-md border-b border-white/10'
                        : isDark
                            ? 'py-3 bg-[#0F1B14]/92 backdrop-blur-xl border-b border-[#E6C79C]/15 shadow-md'
                            : 'py-3 bg-[#FAF7F0]/90 backdrop-blur-xl border-b border-[#234F2D]/10 shadow-sm'
                }`}
            >
                <div className="container flex items-center justify-between">
                    {/* 品牌 Logo 印章区 */}
                    <Link to="/" className="flex items-center gap-3 group">
                        <div
                            className={`relative p-2.5 rounded-xl border transition-all duration-300 group-hover:scale-105 ${
                                overDarkHero
                                    ? 'bg-white/15 border-[#E6C79C]/40 text-[#E6C79C]'
                                    : 'bg-gradient-to-br from-[#234F2D] to-[#3E7249] border-[#C49152]/30 text-[#FAF7F0] shadow-md shadow-[#234F2D]/20'
                            }`}
                        >
                            <Sprout className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col">
                            <span
                                className={`text-xl sm:text-2xl font-bold tracking-wider font-serif transition-colors ${
                                    overDarkHero ? 'text-white' : 'gradient-text'
                                }`}
                            >
                                岐黄智推
                            </span>
                            <span
                                className={`text-[10px] font-medium tracking-[0.22em] uppercase -mt-0.5 ${
                                    overDarkHero ? 'text-[#E6C79C]/85' : 'text-[#9B6C33]/80'
                                }`}
                            >
                                TCM AI Apothecary
                            </span>
                        </div>
                    </Link>

                    {/* 桌面端主导航 */}
                    <div className="hidden md:flex items-center gap-1.5">
                        {topNavItems.map((item) => {
                            const active = location.pathname === item.path;
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={`relative px-4 py-2.5 rounded-full flex items-center gap-2 transition-all duration-200 text-sm font-medium ${
                                        overDarkHero
                                            ? active
                                                ? 'text-[#E6C79C] bg-white/15 border border-[#E6C79C]/35 font-semibold'
                                                : 'text-white/85 hover:text-white hover:bg-white/10'
                                            : isDark
                                                ? active
                                                    ? 'text-[#E6C79C] bg-[#234F2D]/60 ring-1 ring-[#E6C79C]/40 font-semibold'
                                                    : 'text-[#B2BFB6] hover:text-white hover:bg-white/10'
                                                : active
                                                    ? 'text-[#234F2D] bg-[#234F2D]/10 ring-1 ring-[#234F2D]/20 font-semibold'
                                                    : 'text-[#5A655D] hover:text-[#234F2D] hover:bg-[#234F2D]/5'
                                    }`}
                                >
                                    {item.icon && <item.icon className="w-4 h-4" />}
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}

                        <button
                            onClick={() => setIsMenuOpen(true)}
                            className={`px-4 py-2.5 rounded-full flex items-center gap-1.5 text-sm font-medium transition-all ${
                                overDarkHero || isDark
                                    ? 'text-white/85 hover:text-white hover:bg-white/10'
                                    : 'text-[#5A655D] hover:text-[#234F2D] hover:bg-[#234F2D]/5'
                            }`}
                        >
                            <Menu className="w-4 h-4" />
                            <span>更多</span>
                        </button>
                    </div>

                    {/* 移动端主题切换 + 汉堡菜单入口 */}
                    <div className="md:hidden flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={toggleTheme}
                            title={isDark ? '切换为宣纸日间模式' : '切换为墨玉夜间模式'}
                            aria-label="切换日夜主题"
                            className={`p-2 rounded-xl transition-colors ${
                                overDarkHero || isDark
                                    ? 'text-[#E6C79C] hover:bg-white/15'
                                    : 'text-[#234F2D] hover:bg-[#234F2D]/10'
                            }`}
                        >
                            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                        <button
                            onClick={() => setIsMenuOpen(true)}
                            className={`p-2.5 rounded-xl transition-colors ${
                                overDarkHero || isDark
                                    ? 'text-white hover:bg-white/15'
                                    : 'text-[#234F2D] hover:bg-[#234F2D]/10'
                            }`}
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                    </div>

                    {/* 桌面端主题切换 + 用户区 */}
                    <div className="hidden md:flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={toggleTheme}
                            title={isDark ? '当前：墨玉夜间（点击切为宣纸日间）' : '当前：宣纸日间（点击切为墨玉夜间）'}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-bold transition-all ${
                                overDarkHero
                                    ? 'bg-white/12 border-[#E6C79C]/35 text-[#E6C79C] hover:bg-white/20'
                                    : isDark
                                        ? 'bg-[#1A2D21] border-[#E6C79C]/30 text-[#E6C79C] hover:bg-[#22392B]'
                                        : 'bg-white/80 border-[#234F2D]/15 text-[#234F2D] hover:bg-[#234F2D]/8'
                            }`}
                        >
                            {isDark ? <Sun className="w-3.5 h-3.5 text-[#E6C79C]" /> : <Moon className="w-3.5 h-3.5 text-[#9B6C33]" />}
                            <span>{isDark ? '宣纸日间' : '墨玉夜间'}</span>
                        </button>

                        {isAuthenticated ? (
                            <div className="flex items-center gap-2.5">
                                <Link
                                    to="/profile"
                                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full border transition-colors ${
                                        overDarkHero
                                            ? 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                                            : 'bg-[#234F2D]/8 border-[#234F2D]/15 text-[#234F2D] hover:bg-[#234F2D]/15'
                                    }`}
                                >
                                    <User className="w-4 h-4" />
                                    <span className="text-sm font-semibold">{user?.username}</span>
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    className={`flex items-center gap-1 px-3 py-2 rounded-full text-sm transition-colors ${
                                        overDarkHero
                                            ? 'text-white/80 hover:text-red-300 hover:bg-white/10'
                                            : 'text-[#5A655D] hover:text-red-600 hover:bg-red-50'
                                    }`}
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>退出</span>
                                </button>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className={`inline-flex items-center gap-2 py-2 px-5 rounded-full text-sm font-semibold transition-all ${
                                    overDarkHero
                                        ? 'bg-[#E6C79C] text-[#17351D] hover:bg-[#f0d8b6] shadow-lg'
                                        : 'bg-gradient-to-r from-[#234F2D] to-[#3E7249] text-white shadow-md hover:shadow-lg'
                                }`}
                            >
                                <User className="w-4 h-4" />
                                <span>登录</span>
                            </Link>
                        )}
                    </div>
                </div>
            </nav>

            {/* 侧滑菜单遮罩 */}
            <div
                className={`fixed inset-0 bg-black/50 backdrop-blur-xs z-[60] transition-opacity duration-300 ${
                    isMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
                onClick={() => setIsMenuOpen(false)}
            />

            {/* 右侧侧滑菜单 */}
            <div
                className={`fixed top-0 right-0 h-full w-80 z-[70] shadow-2xl border-l transform transition-transform duration-300 ease-out ${
                    isDark
                        ? 'bg-[#0F1B14] border-[#E6C79C]/15 text-[#EFEAE0]'
                        : 'bg-[#FAF7F0] border-[#234F2D]/10 text-[#1B241E]'
                } ${
                    isMenuOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                <div className="flex flex-col h-full">
                    <div className={`flex items-center justify-between p-6 border-b ${
                        isDark ? 'border-[#E6C79C]/15 bg-[#15241B]' : 'border-[#234F2D]/10 bg-white/60'
                    }`}>
                        <span className="text-lg font-bold font-serif text-[#234F2D]">岐黄导航菜单</span>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={toggleTheme}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
                                    isDark
                                        ? 'bg-[#1E3326] text-[#E6C79C] hover:bg-[#274231]'
                                        : 'bg-[#234F2D]/10 text-[#234F2D] hover:bg-[#234F2D]/15'
                                }`}
                            >
                                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                                <span>{isDark ? '宣纸' : '墨玉'}</span>
                            </button>
                            <button
                                onClick={() => setIsMenuOpen(false)}
                                className="p-2 rounded-lg text-[#5A655D] hover:bg-[#234F2D]/10 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4">
                        {menuGroups.map((group, groupIdx) => (
                            <div key={groupIdx} className="mb-5">
                                {group.title !== '首页' && (
                                    <div className="text-[11px] font-semibold text-[#9B6C33] uppercase tracking-widest mb-2 px-3">
                                        {group.title}
                                    </div>
                                )}
                                <div className="space-y-1">
                                    {group.items.map((item) => {
                                        const active = location.pathname === item.path;
                                        return (
                                            <Link
                                                key={item.path}
                                                to={item.path}
                                                onClick={() => setIsMenuOpen(false)}
                                                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-base ${
                                                    active
                                                        ? 'bg-[#234F2D] text-white font-semibold shadow-md shadow-[#234F2D]/20'
                                                        : 'text-[#1B241E] hover:bg-[#234F2D]/8 hover:text-[#234F2D]'
                                                }`}
                                            >
                                                <item.icon className="w-5 h-5" />
                                                <span>{item.label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="p-4 border-t border-[#234F2D]/10 bg-white/70">
                        {isAuthenticated ? (
                            <div className="space-y-2">
                                <Link
                                    to="/profile"
                                    onClick={() => setIsMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#234F2D]/8 text-[#234F2D]"
                                >
                                    <User className="w-5 h-5" />
                                    <span className="font-semibold">{user?.username}</span>
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 w-full transition-colors"
                                >
                                    <LogOut className="w-5 h-5" />
                                    <span>退出登录</span>
                                </button>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center justify-center gap-2 w-full py-3 bg-[#234F2D] text-white rounded-xl font-semibold hover:bg-[#3E7249] transition-colors"
                            >
                                <User className="w-5 h-5" />
                                <span>登录 / 注册</span>
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default Navbar;
