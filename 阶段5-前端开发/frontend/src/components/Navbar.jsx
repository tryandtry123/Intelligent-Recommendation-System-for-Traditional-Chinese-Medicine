import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Sprout, Search, BookOpen, User, LogOut, History as HistoryIcon,
    Settings, Calendar, Menu, X, MessageCircle, Home, Cpu, Utensils, Leaf, Stethoscope
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

/**
 * Navbar - 全局导航栏组件
 *
 * 功能说明：
 * - 提供桌面端顶部核心导航与“更多”侧滑菜单入口
 * - 提供移动端汉堡菜单与全量分组导航
 * - 根据登录状态动态展示用户区（登录按钮 / 用户信息 + 退出）
 * - 根据用户角色动态追加管理员菜单分组
 *
 * 数据流：
 * 1. 从 useAuth 获取 user、isAuthenticated、logout
 * 2. 依据登录态和角色动态生成 menuGroups
 * 3. 依据 location.pathname 高亮当前激活菜单
 * 4. 退出登录后跳转首页并关闭侧滑菜单
 *
 * 依赖：
 * - react-router-dom: Link/useLocation/useNavigate 处理导航与跳转
 * - useAuth: 认证状态与登出能力
 * - lucide-react: 导航图标
 */
const Navbar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isAuthenticated, logout } = useAuth();

    // 控制“更多”侧滑菜单开关状态
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    /**
     * 退出登录处理：
     * 1. 清除认证状态
     * 2. 回到首页
     * 3. 关闭侧滑菜单
     */
    const handleLogout = () => {
        logout();
        navigate('/');
        setIsMenuOpen(false);
    };

    // 侧滑菜单分组配置（含角色与登录态动态项）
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
                { path: '/doctors', label: '名医问诊', icon: Stethoscope },
                { path: '/algorithm', label: '算法演示', icon: Cpu }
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

    // 顶部导航仅展示高频核心入口
    const topNavItems = [
        { path: '/', label: '首页', icon: Home },
        { path: '/recommend', label: '智能辨证', icon: Search },
        { path: '/doctors', label: '名医问诊', icon: Stethoscope },
        { path: '/herbs', label: '本草百科', icon: Leaf },
        { path: '/community', label: '社区', icon: MessageCircle }
    ];

    return (
        <>
            {/* 顶部固定导航栏 */}
            <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-t-0 border-x-0 rounded-none px-6 py-4">
                <div className="container flex items-center justify-between">
                    {/* 品牌 Logo 区 */}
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

                    {/* 桌面端主导航：核心入口 + 更多按钮 */}
                    <div className="hidden md:flex items-center gap-2">
                        {topNavItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`relative px-5 py-3 min-h-[48px] rounded-full flex items-center gap-2 transition-all duration-300 group overflow-hidden text-base
                                    ${location.pathname === item.path
                                        ? 'text-primary font-bold bg-primary/10 shadow-sm ring-1 ring-primary/20'
                                        : 'text-gray-600 hover:text-primary hover:bg-gray-50'
                                    }`}
                            >
                                {item.icon && (
                                    <item.icon className={`w-5 h-5 transition-all duration-300 ${location.pathname === item.path ? 'scale-110' : 'group-hover:scale-110 group-hover:rotate-6'}`} />
                                )}
                                <span className="relative z-10">{item.label}</span>
                                {location.pathname === item.path && (
                                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-primary rounded-full" />
                                )}
                            </Link>
                        ))}

                        {/* “更多”按钮：打开右侧全量导航菜单 */}
                        <button
                            onClick={() => setIsMenuOpen(true)}
                            className="px-5 py-3 min-h-[48px] rounded-full flex items-center gap-2 text-gray-600 hover:text-primary hover:bg-gray-50 transition-all text-base"
                        >
                            <Menu className="w-5 h-5" />
                            <span>更多</span>
                        </button>
                    </div>

                    {/* 移动端汉堡菜单入口 */}
                    <button
                        onClick={() => setIsMenuOpen(true)}
                        className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                        <Menu className="w-6 h-6" />
                    </button>

                    {/* 桌面端用户区：登录态与未登录态分支 */}
                    <div className="hidden md:flex items-center gap-4">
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

            {/* 侧滑菜单遮罩：点击遮罩关闭菜单 */}
            <div
                className={`fixed inset-0 bg-black/50 z-[60] transition-opacity duration-300 ${isMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setIsMenuOpen(false)}
            />

            {/* 右侧侧滑菜单：展示完整导航与用户操作 */}
            <div className={`fixed top-0 right-0 h-full w-80 bg-white z-[70] shadow-2xl transform transition-transform duration-300 ease-out ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="flex flex-col h-full">
                    {/* 菜单头部：标题 + 关闭按钮 */}
                    <div className="flex items-center justify-between p-6 border-b">
                        <span className="text-lg font-bold text-gray-800">导航菜单</span>
                        <button
                            onClick={() => setIsMenuOpen(false)}
                            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* 菜单内容：按分组渲染导航项 */}
                    <div className="flex-1 overflow-y-auto p-4">
                        {menuGroups.map((group, groupIdx) => (
                            <div key={groupIdx} className="mb-6">
                                {group.title !== '首页' && (
                                    <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-3">
                                        {group.title}
                                    </div>
                                )}
                                <div className="space-y-2">
                                    {group.items.map((item) => (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            onClick={() => setIsMenuOpen(false)}
                                            className={`flex items-center gap-3 px-4 py-4 min-h-[56px] rounded-xl transition-all duration-200 text-lg
                                                ${location.pathname === item.path
                                                    ? 'bg-primary/10 text-primary font-medium'
                                                    : 'text-gray-600 hover:bg-gray-50 hover:text-primary'
                                                }`}
                                        >
                                            <item.icon className="w-6 h-6" />
                                            <span>{item.label}</span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* 菜单底部用户区：个人入口与认证操作 */}
                    <div className="p-4 border-t">
                        {isAuthenticated ? (
                            <div className="space-y-2">
                                <Link
                                    to="/profile"
                                    onClick={() => setIsMenuOpen(false)}
                                    className="flex items-center gap-3 px-3 py-3 rounded-xl bg-primary/5 text-primary"
                                >
                                    <User className="w-5 h-5" />
                                    <span className="font-medium">{user?.username}</span>
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center gap-3 px-3 py-3 rounded-xl text-red-500 hover:bg-red-50 w-full transition-colors"
                                >
                                    <LogOut className="w-5 h-5" />
                                    <span>退出登录</span>
                                </button>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center justify-center gap-2 w-full py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors"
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
