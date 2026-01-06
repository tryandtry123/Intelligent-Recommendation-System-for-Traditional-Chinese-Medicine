import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Activity, Database, ShieldCheck, BookOpen, Leaf, Heart, Sparkles, Calendar, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import SeasonalAnimation from '../components/SeasonalAnimation';

const Home = () => {
    const features = [
        {
            icon: <Activity className="w-8 h-8 text-primary" />,
            title: "智能辨证",
            desc: "基于TransE知识图谱算法，精准分析体质"
        },
        {
            icon: <Database className="w-8 h-8 text-primary" />,
            title: "知识图谱",
            desc: "整合海量中医数据，挖掘深层关联"
        },
        {
            icon: <ShieldCheck className="w-8 h-8 text-primary" />,
            title: "科学准确",
            desc: "遵循中医理论，结合现代AI技术"
        }
    ];

    const quickEntries = [
        {
            name: "本草百科",
            desc: "浏览2000+中草药信息",
            path: "/herbs",
            icon: "🌿",
            color: "from-green-400 to-emerald-500"
        },
        {
            name: "方剂大全",
            desc: "查询经典方剂配伍",
            path: "/prescriptions",
            icon: "📋",
            color: "from-blue-400 to-cyan-500"
        },
        {
            name: "体质辨识",
            desc: "开始AI智能体质分析",
            path: "/recommend",
            icon: "🔬",
            color: "from-purple-400 to-pink-500"
        },
    ];

    const [seasonalData, setSeasonalData] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const fetchSeasonalData = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL}/seasonal/current`);
                if (response.ok) {
                    const data = await response.json();
                    setSeasonalData(data);
                }
            } catch (err) {
                console.error('Error fetching seasonal data:', err);
            }
        };
        fetchSeasonalData();

        // Update clock every second
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="space-y-0">
            {/* Hero Section */}
            <section className="hero-section relative">
                <div className="hero-bg"></div>
                <div className="hero-overlay"></div>

                {/* Seasonal Animation Background */}
                {seasonalData?.solarTerm && (
                    <div className="absolute inset-0 z-0">
                        <SeasonalAnimation solarTermName={seasonalData.solarTerm.name} particleCount={20} />
                    </div>
                )}

                <div className="hero-content container relative z-10">
                    {/* Floating Seasonal Card - Top Right */}
                    {seasonalData?.solarTerm && (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.3 }}
                            className="absolute top-2 right-2 md:top-6 md:right-6 z-20 w-72"
                            style={{ maxWidth: '90vw' }}
                        >
                            <div className="glass-card-float p-4 rounded-2xl border border-white/30">
                                {/* Clock */}
                                <div className="mb-2 pb-2 border-b border-white/15">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Clock className="w-4 h-4 text-white/60" />
                                        <div className="text-xl font-bold text-white font-mono">
                                            {currentTime.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </div>
                                    </div>
                                    <div className="text-xs text-white/70 pl-6">
                                        {currentTime.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })} {['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][currentTime.getDay()]}
                                    </div>
                                </div>

                                {/* Solar Term */}
                                <div className="flex items-center gap-2 mb-2">
                                    <Calendar className="w-4 h-4 text-white/70" />
                                    <div className="text-xs text-white/50">今日节气</div>
                                    <div className="text-xl font-bold text-white">{seasonalData.solarTerm.name}</div>
                                </div>

                                {/* Advice */}
                                <div className="mb-2 p-2 bg-white/10 rounded-lg">
                                    <p className="text-xs text-white/90 leading-relaxed">{seasonalData.solarTerm.advice}</p>
                                </div>

                                {/* Foods */}
                                <div className="flex flex-wrap gap-1">
                                    {seasonalData.solarTerm.foods.slice(0, 3).map((food, index) => (
                                        <span key={index} className="px-2 py-0.5 bg-white/15 text-white/90 rounded text-xs">
                                            {food}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Centered Main Content */}
                    <div className="flex items-center justify-center min-h-[75vh]">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8 }}
                            className="text-center max-w-4xl px-4"
                        >
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 backdrop-blur-sm rounded-full mb-6">
                                <Sparkles className="w-4 h-4 text-white" />
                                <span className="text-sm font-medium text-white">AI 驱动的中医健康顾问</span>
                            </div>

                            <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold mb-6 tracking-tight text-white drop-shadow-2xl">
                                岐黄薪火
                                <br />
                                <span className="bg-gradient-to-r from-green-300 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
                                    智慧传承
                                </span>
                            </h1>

                            <p className="text-xl md:text-2xl text-white/90 leading-relaxed mb-10 drop-shadow-lg max-w-2xl mx-auto">
                                融合传统中医智慧与现代人工智能
                                <br />
                                为您提供个性化的健康调理方案
                            </p>

                            <div className="flex flex-col sm:flex-row justify-center gap-4">
                                <Link
                                    to="/recommend"
                                    className="btn btn-primary text-lg px-10 py-4 shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all"
                                >
                                    开始体质辨识
                                    <ArrowRight className="ml-2 w-5 h-5" />
                                </Link>
                                <Link
                                    to="/herbs"
                                    className="btn-glass-custom text-lg px-10 py-4"
                                >
                                    浏览本草百科
                                </Link>
                            </div>
                        </motion.div>
                    </div>
                </div>

                <style jsx>{`
                    .glass-card-float {
                        background: linear-gradient(135deg, 
                            rgba(255, 255, 255, 0.25) 0%, 
                            rgba(255, 255, 255, 0.15) 100%);
                        backdrop-filter: blur(25px) saturate(180%);
                        box-shadow: 
                            0 8px 32px rgba(0, 0, 0, 0.3),
                            inset 0 1px 0 rgba(255, 255, 255, 0.5);
                    }
                    
                    .btn-glass-custom {
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        padding: 1rem 2.5rem;
                        border-radius: 0.5rem;
                        font-weight: 600;
                        transition: all 0.3s ease;
                        background: rgba(255, 255, 255, 0.2);
                        backdrop-filter: blur(10px);
                        color: white;
                        border: 2px solid rgba(255, 255, 255, 0.5);
                    }
                    
                    .btn-glass-custom:hover {
                        background: rgba(255, 255, 255, 0.3);
                        transform: scale(1.05);
                        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.2);
                    }
                `}</style>
            </section>

            {/* Stats Bar */}
            <section className="stats-bar">
                <div className="container">
                    <div className="stats-grid">
                        <div className="stat-item">
                            <div className="stat-value">2000+</div>
                            <div className="stat-label">本草药材</div>
                        </div>
                        <div className="stat-item">
                            <div className="stat-value">500+</div>
                            <div className="stat-label">经典方剂</div>
                        </div>
                        <div className="stat-item">
                            <div className="stat-value">98%</div>
                            <div className="stat-label">准确率</div>
                        </div>
                        <div className="stat-item">
                            <div className="stat-value">24/7</div>
                            <div className="stat-label">在线服务</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Quick Entry Section */}
            <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2>快速入口</h2>
                        <p>选择你感兴趣的功能，开启中医养生之旅</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {quickEntries.map((entry, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                                <Link to={entry.path} className={`quick-entry-card bg-gradient-to-br ${entry.color}`}>
                                    <div className="text-5xl mb-4">{entry.icon}</div>
                                    <h3 className="text-2xl font-bold text-white mb-2">{entry.name}</h3>
                                    <p className="text-white/90">{entry.desc}</p>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-20">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2>为什么选择我们</h2>
                        <p>传统智慧与现代科技的完美融合</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {features.map((feature, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                className="feature-card group"
                            >
                                <div className="feature-icon">{feature.icon}</div>
                                <h3 className="text-xl font-bold mb-3 text-gray-800">{feature.title}</h3>
                                <p className="text-gray-600">{feature.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-20 bg-gradient-to-r from-primary to-secondary text-white">
                <div className="container text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                    >
                        <h2 className="text-4xl font-bold mb-6">准备好开始你的中医养生之旅了吗？</h2>
                        <p className="text-xl mb-8 opacity-90">立即体验AI驱动的智能辨证系统</p>
                        <Link
                            to="/recommend"
                            className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-full text-lg font-semibold hover:bg-gray-100 transition-colors shadow-xl"
                        >
                            开始体质辨识
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                    </motion.div>
                </div>
            </section>
        </div>
    );
};

export default Home;
