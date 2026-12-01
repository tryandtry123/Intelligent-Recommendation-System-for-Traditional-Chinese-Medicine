import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import Navbar from './Navbar';
import MobileBottomNav from './MobileBottomNav';

/**
 * Layout - 全局页面骨架组件
 *
 * 功能说明：
 * - 为全站提供统一的顶部导航、响应式内容区域、新中式品牌页脚与移动端底部导航
 * - 区分全画幅沉浸页（如首页、节气养生）与带横幅/容器的普通业务页，消除生硬白边
 */
const FULL_BLEED_HERO_ROUTES = ['/', '/seasonal'];
const FULL_BLEED_BANNER_ROUTES = ['/herbs', '/prescriptions', '/recipes', '/doctors', '/knowledge', '/tongue', '/knowledge-graph', '/report', '/recommend'];

const Layout = ({ children }) => {
    const location = useLocation();
    const isHeroBleed = FULL_BLEED_HERO_ROUTES.includes(location.pathname);
    const isBannerBleed = FULL_BLEED_BANNER_ROUTES.includes(location.pathname);
    const isFullBleed = isHeroBleed || isBannerBleed;

    return (
        <div className="min-h-screen flex flex-col">
            <Navbar transparentOverHero={isHeroBleed} />

            <main
                className={`flex-grow overflow-x-hidden ${
                    isHeroBleed
                        ? 'pt-0 pb-20 md:pb-0'
                        : isBannerBleed
                            ? 'pt-[76px] pb-24 md:pb-12'
                            : 'pt-24 px-4 pb-28 md:pb-12'
                }`}
            >
                {isFullBleed ? (
                    children
                ) : (
                    <div className="container max-w-full">
                        {children}
                    </div>
                )}
            </main>

            {/* 新中式典雅桌面端页脚 */}
            <footer className="hidden md:block bg-[#162C1C] text-[#E6E2D8] border-t border-[#C49152]/20 mt-auto">
                <div className="container py-12">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-white/10">
                        <div className="md:col-span-2">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 rounded-xl bg-white/10 border border-[#E6C79C]/30 flex items-center justify-center">
                                    <Sprout className="w-5 h-5 text-[#E6C79C]" />
                                </div>
                                <div>
                                    <div className="font-serif text-xl font-bold text-white tracking-wider">
                                        岐黄智推 · 中医智库
                                    </div>
                                    <div className="text-[11px] uppercase tracking-[0.2em] text-[#E6C79C]/80">
                                        TCM AI Apothecary &amp; Wellness
                                    </div>
                                </div>
                            </div>
                            <p className="text-sm text-white/65 max-w-md leading-relaxed">
                                秉承“传承精华，守正创新”理念，以知识图谱与现代智能算法连接九种体质辨识、经典方剂百科、二十四节气养生与 AI 预问诊服务。
                            </p>
                        </div>

                        <div>
                            <h4 className="font-serif text-sm font-bold !text-[#E6C79C] mb-3 tracking-wider">
                                核心功能
                            </h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li><Link to="/recommend" className="hover:text-white transition">智能辨证推荐</Link></li>
                                <li><Link to="/tongue" className="hover:text-white transition">AI 望舌辨证</Link></li>
                                <li><Link to="/knowledge-graph" className="hover:text-white transition">知识图谱探索</Link></li>
                                <li><Link to="/report" className="hover:text-white transition">个人调养卷轴</Link></li>
                                <li><Link to="/doctors" className="hover:text-white transition">名医 AI 预问诊</Link></li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="font-serif text-sm font-bold !text-[#E6C79C] mb-3 tracking-wider">
                                治未病养生
                            </h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li><Link to="/seasonal" className="hover:text-white transition">二十四节气养生</Link></li>
                                <li><Link to="/recipes" className="hover:text-white transition">药膳食疗推荐</Link></li>
                                <li><Link to="/knowledge" className="hover:text-white transition">中医科普知识库</Link></li>
                                <li><Link to="/community" className="hover:text-white transition">健康交流社区</Link></li>
                            </ul>
                        </div>
                    </div>

                    <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/50">
                        <p>© {new Date().getFullYear()} 岐黄智推 · 中医药智能推荐系统. All rights reserved.</p>
                        <p>健康指引仅供参考，急重症或具体处方用药请遵执业医师面诊医嘱</p>
                    </div>
                </div>
            </footer>

            <MobileBottomNav />
        </div>
    );
};

export default Layout;
