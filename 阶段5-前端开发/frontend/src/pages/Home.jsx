import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Activity, Database, ShieldCheck, BookOpen, Leaf, Heart, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const Home = () => {
    const features = [
        {
            icon: <Activity className="w-8 h-8 text-primary" />,
            title: "智能辨证",
            desc: "基于传统中医理论，结合现代算法，为您提供精准的体质辨识与方剂推荐。"
        },
        {
            icon: <Database className="w-8 h-8 text-primary" />,
            title: "海量数据",
            desc: "收录权威中药材与经典方剂数据，构建完整的中医药知识图谱。"
        },
        {
            icon: <ShieldCheck className="w-8 h-8 text-primary" />,
            title: "科学严谨",
            desc: "所有数据源自权威典籍，推荐逻辑经过严格校验，确保安全可靠。"
        }
    ];

    const stats = [
        { number: "300+", label: "中药材收录" },
        { number: "200+", label: "经典方剂" },
        { number: "9种", label: "体质辨识" },
        { number: "24/7", label: "智能服务" }
    ];

    const quickEntries = [
        {
            icon: <Leaf className="w-10 h-10" />,
            title: "本草百科",
            desc: "探索中药材的神奇功效",
            link: "/herbs",
            color: "from-green-500 to-emerald-600"
        },
        {
            icon: <BookOpen className="w-10 h-10" />,
            title: "方剂大全",
            desc: "经典古方智慧传承",
            link: "/prescriptions",
            color: "from-amber-500 to-orange-600"
        },
        {
            icon: <Heart className="w-10 h-10" />,
            title: "体质辨识",
            desc: "了解您的中医体质",
            link: "/recommend",
            color: "from-rose-500 to-pink-600"
        }
    ];

    return (
        <div className="space-y-0">
            {/* Hero Section */}
            <section className="hero-section">
                <div className="hero-bg"></div>
                <div className="hero-overlay"></div>
                <div className="hero-content container">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-6">
                            <Sparkles className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-primary">AI 驱动的中医健康顾问</span>
                        </div>

                        <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight">
                            <span className="text-primary">岐黄薪火</span>
                            <br />
                            <span className="gradient-text">智慧传承</span>
                        </h1>

                        <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed mb-10">
                            融合传统中医智慧与现代人工智能，为您提供个性化的健康调理方案。
                            让中医养生更简单、更科学。
                        </p>

                        <div className="flex flex-col sm:flex-row justify-center gap-4">
                            <Link
                                to="/recommend"
                                className="btn btn-primary text-lg px-8 py-4 shadow-xl hover:shadow-2xl"
                            >
                                开始体质辨识
                                <ArrowRight className="ml-2 w-5 h-5" />
                            </Link>
                            <Link
                                to="/herbs"
                                className="btn btn-outline text-lg px-8 py-4"
                            >
                                浏览本草百科
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Stats Bar */}
            <section className="stats-bar">
                <div className="container">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {stats.map((stat, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                                className="stat-item"
                            >
                                <div className="stat-number">{stat.number}</div>
                                <div className="stat-label">{stat.label}</div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Quick Entry Section */}
            <section className="py-20 bg-gradient-to-b from-white to-gray-50">
                <div className="container">
                    <div className="section-title">
                        <div className="decorative-line"></div>
                        <h2>快速入口</h2>
                        <p>选择您感兴趣的功能，开启中医健康之旅</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {quickEntries.map((entry, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.15 }}
                            >
                                <Link to={entry.link} className="quick-entry-card block">
                                    <div className={`quick-entry-icon bg-gradient-to-br ${entry.color}`}>
                                        {entry.icon}
                                    </div>
                                    <h3 className="text-xl font-bold mb-2">{entry.title}</h3>
                                    <p className="text-gray-600">{entry.desc}</p>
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
                                transition={{ delay: index * 0.2 }}
                                className="feature-card"
                            >
                                <div className="feature-icon-wrapper">
                                    {feature.icon}
                                </div>
                                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                                <p className="text-gray-600 leading-relaxed">
                                    {feature.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-20 bg-gradient-to-br from-primary to-primary-light text-white">
                <div className="container text-center">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                    >
                        <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">
                            开启您的中医健康之旅
                        </h2>
                        <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
                            立即开始体质辨识，获取专属于您的健康调理方案
                        </p>
                        <Link
                            to="/recommend"
                            className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-colors shadow-xl"
                        >
                            立即体验
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                    </motion.div>
                </div>
            </section>
        </div>
    );
};

export default Home;
