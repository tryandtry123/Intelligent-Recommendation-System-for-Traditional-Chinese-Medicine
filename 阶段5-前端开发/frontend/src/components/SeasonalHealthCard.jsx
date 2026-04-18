import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Leaf } from 'lucide-react';
import SeasonalAnimation from './SeasonalAnimation';

/**
 * SeasonalHealthCard - 节气养生信息卡组件
 *
 * 功能说明：
 * - 拉取“当前节气”数据并展示节气名称、养生建议、宜吃食物
 * - 叠加 SeasonalAnimation 粒子背景增强节气氛围
 * - 提供加载骨架态与静默失败策略，避免页面噪音
 * - 使用内联样式定义卡片视觉风格与响应式布局
 *
 * 数据流：
 * 1. 组件挂载后请求 /seasonal/current
 * 2. 成功时写入 seasonalData 并渲染内容
 * 3. 失败时记录 error，并静默不展示卡片
 * 4. loading 状态下展示骨架占位
 *
 * 依赖：
 * - SeasonalAnimation: 节气粒子背景组件
 * - framer-motion: 卡片入场与食物标签 hover 动效
 * - lucide-react: 图标
 */
const SeasonalHealthCard = () => {
    /**
     * 组件核心状态
     * - seasonalData: 当前节气接口返回数据
     * - loading: 数据请求加载状态
     * - error: 请求失败信息（当前策略为静默失败）
     */
    const [seasonalData, setSeasonalData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    /**
     * 副作用：拉取当前节气数据。
     * 接口：GET /seasonal/current
     */
    useEffect(() => {
        const fetchSeasonalData = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL}/seasonal/current`);
                if (!response.ok) {
                    throw new Error('Failed to fetch seasonal data');
                }
                const data = await response.json();
                setSeasonalData(data);
            } catch (err) {
                console.error('Error fetching seasonal data:', err);
                setError('暂时无法获取节气信息');
            } finally {
                setLoading(false);
            }
        };

        fetchSeasonalData();
    }, []);

    // 加载态：显示骨架屏占位
    if (loading) {
        return (
            <div className="seasonal-health-card loading">
                <div className="animate-pulse space-y-4">
                    <div className="h-8 bg-gray-200 rounded w-1/3"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                    <div className="h-20 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    // 异常或无数据：静默失败，不渲染卡片
    if (error || !seasonalData) {
        return null; // 静默失败，不显示错误信息
    }

    // 解构当前节气对象，供模板渲染使用
    const { solarTerm } = seasonalData;

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="seasonal-health-card"
        >
            {/* 背景动画层：节气粒子动画 */}
            <div className="seasonal-health-card-bg">
                <SeasonalAnimation solarTermName={solarTerm.name} particleCount={15} />
            </div>

            {/* 内容层：节气信息、建议、食物推荐 */}
            <div className="seasonal-health-card-content">
                {/* 标题区域：节气名与日期 */}
                <div className="seasonal-health-header">
                    <div className="flex items-center gap-3 mb-2">
                        <Calendar className="w-6 h-6 text-primary" />
                        <span className="text-sm text-gray-600 font-medium">今日节气</span>
                    </div>
                    <h3 className="seasonal-term-name">{solarTerm.name}</h3>
                    <p className="seasonal-term-date">
                        {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}
                    </p>
                </div>

                {/* 养生建议区 */}
                <div className="seasonal-health-advice">
                    <div className="flex items-center gap-2 mb-3">
                        <Leaf className="w-5 h-5 text-green-600" />
                        <h4 className="text-lg font-semibold text-gray-800">养生建议</h4>
                    </div>
                    <p className="seasonal-advice-text">{solarTerm.advice}</p>
                </div>

                {/* 宜吃食物推荐（最多展示 3 项） */}
                <div className="seasonal-foods">
                    <h5 className="seasonal-foods-title">宜吃食物</h5>
                    <div className="seasonal-foods-grid">
                        {solarTerm.foods.slice(0, 3).map((food, index) => (
                            <motion.div
                                key={index}
                                whileHover={{ scale: 1.05 }}
                                className="seasonal-food-tag"
                            >
                                🍲 {food}
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 组件内联样式：卡片结构、色彩层次与响应式规则 */}
            <style jsx>{`
                .seasonal-health-card {
                    position: relative;
                    border-radius: 24px;
                    overflow: hidden;
                    background: linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(249, 250, 251, 0.95) 100%);
                    backdrop-filter: blur(10px);
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.08);
                    border: 1px solid rgba(255, 255, 255, 0.8);
                    min-height: 400px;
                }

                .seasonal-health-card.loading {
                    padding: 2rem;
                }

                .seasonal-health-card-bg {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: 0;
                }

                .seasonal-health-card-content {
                    position: relative;
                    z-index: 1;
                    padding: 2.5rem;
                }

                .seasonal-health-header {
                    text-align: center;
                    margin-bottom: 2rem;
                    padding-bottom: 1.5rem;
                    border-bottom: 2px solid rgba(0, 0, 0, 0.05);
                }

                .seasonal-term-name {
                    font-size: 3rem;
                    font-weight: 800;
                    background: linear-gradient(135deg, #059669 0%, #10b981 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    background-clip: text;
                    margin-bottom: 0.5rem;
                    letter-spacing: 0.05em;
                }

                .seasonal-term-date {
                    color: #6b7280;
                    font-size: 0.95rem;
                }

                .seasonal-health-advice {
                    margin-bottom: 1.75rem;
                    padding: 1.5rem;
                    background: rgba(255, 255, 255, 0.6);
                    border-radius: 16px;
                    border-left: 4px solid #10b981;
                }

                .seasonal-advice-text {
                    color: #374151;
                    line-height: 1.75;
                    font-size: 1rem;
                }

                .seasonal-foods {
                    margin-top: 1.5rem;
                }

                .seasonal-foods-title {
                    font-size: 0.875rem;
                    font-weight: 600;
                    color: #6b7280;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    margin-bottom: 1rem;
                }

                .seasonal-foods-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
                    gap: 0.75rem;
                }

                .seasonal-food-tag {
                    padding: 0.75rem 1rem;
                    background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
                    border-radius: 12px;
                    text-align: center;
                    font-weight: 600;
                    color: #065f46;
                    font-size: 0.95rem;
                    cursor: default;
                    transition: all 0.2s ease;
                    border: 1px solid rgba(16, 185, 129, 0.2);
                }

                .seasonal-food-tag:hover {
                    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
                }

                /* 响应式设计 */
                @media (max-width: 768px) {
                    .seasonal-health-card-content {
                        padding: 1.5rem;
                    }

                    .seasonal-term-name {
                        font-size: 2.25rem;
                    }

                    .seasonal-foods-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </motion.div>
    );
};

export default SeasonalHealthCard;
