import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Activity, Database, ShieldCheck } from 'lucide-react';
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

    return (
        <div className="space-y-20">
            {/* Hero Section */}
            <section className="text-center space-y-8 py-12 md:py-20">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                >
                    <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight text-primary">
                        岐黄薪火 <br />
                        <span className="text-secondary">智慧传承</span>
                    </h1>
                    <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
                        融合传统中医智慧与现代人工智能，为您提供个性化的健康调理方案。
                        让中医养生更简单、更科学。
                    </p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                    className="flex justify-center gap-4"
                >
                    <Link to="/recommend" className="btn btn-primary text-lg px-8 py-4 shadow-xl hover:shadow-2xl">
                        开始辨证
                        <ArrowRight className="ml-2 w-5 h-5" />
                    </Link>
                    <Link to="/herbs" className="btn btn-outline text-lg px-8 py-4">
                        浏览本草
                    </Link>
                </motion.div>
            </section>

            {/* Features Section */}
            <section className="grid md:grid-cols-3 gap-8">
                {features.map((feature, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.2 }}
                        className="glass-card p-8 text-center hover:translate-y-[-5px] transition-transform duration-300"
                    >
                        <div className="bg-green-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                            {feature.icon}
                        </div>
                        <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                        <p className="text-gray-600 leading-relaxed">
                            {feature.desc}
                        </p>
                    </motion.div>
                ))}
            </section>
        </div>
    );
};

export default Home;
