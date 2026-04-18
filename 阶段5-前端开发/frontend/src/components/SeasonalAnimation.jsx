import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * SeasonalAnimation - 节气动态粒子背景组件
 *
 * 功能说明：
 * - 根据节气名称自动切换粒子类型（雪花、花瓣、雨滴、光点、落叶等）
 * - 支持通过粒子数量控制动画密度
 * - 使用 framer-motion 实现持续下落与旋转动画
 * - 内置移动端性能优化（小屏减少粒子数量）
 *
 * 数据流：
 * 1. 接收 solarTermName，匹配对应 animationConfig
 * 2. 基于 animationConfig 与 particleCount 生成粒子数组 particles
 * 3. 遍历 particles 渲染 motion.div 并应用随机参数
 * 4. 内联样式区按粒子类型补充视觉特效
 *
 * @param {Object} props 组件参数
 * @param {string} props.solarTermName 节气名称
 * @param {number} [props.particleCount=20] 粒子数量
 */
const SeasonalAnimation = ({ solarTermName, particleCount = 20 }) => {
    /**
     * 根据节气名称计算动画配置。
     * 包含粒子类型、emoji、主色和时长范围。
     */
    const animationConfig = useMemo(() => {
        const configs = {
            // 冬季 - 雪花效果
            '小寒': { type: 'snow', emoji: '❄️', color: '#E0F2FE', duration: [8, 12] },
            '大寒': { type: 'snow', emoji: '❄️', color: '#DBEAFE', duration: [6, 10] },
            '立冬': { type: 'snow', emoji: '🌨️', color: '#E0F2FE', duration: [9, 13] },
            '小雪': { type: 'snow', emoji: '❄️', color: '#F0F9FF', duration: [10, 14] },
            '大雪': { type: 'snow', emoji: '☃️', color: '#DBEAFE', duration: [7, 11] },
            '冬至': { type: 'snow', emoji: '❄️', color: '#E0F2FE', duration: [8, 12] },

            // 春季 - 花瓣效果
            '立春': { type: 'petal', emoji: '🌸', color: '#FCE7F3', duration: [10, 15] },
            '雨水': { type: 'rain', emoji: '💧', color: '#DBEAFE', duration: [3, 5] },
            '惊蛰': { type: 'leaf', emoji: '🌱', color: '#DCFCE7', duration: [12, 16] },
            '春分': { type: 'petal', emoji: '🌸', color: '#FEE2E2', duration: [11, 15] },
            '清明': { type: 'petal', emoji: '🌸', color: '#FBCFE8', duration: [10, 14] },
            '谷雨': { type: 'rain', emoji: '🌧️', color: '#E0F2FE', duration: [4, 6] },

            // 夏季 - 光点效果
            '立夏': { type: 'light', emoji: '✨', color: '#FEF3C7', duration: [8, 12] },
            '小满': { type: 'grain', emoji: '🌾', color: '#FEF3C7', duration: [12, 18] },
            '芒种': { type: 'grain', emoji: '🌾', color: '#FDE68A', duration: [11, 16] },
            '夏至': { type: 'light', emoji: '☀️', color: '#FEF3C7', duration: [7, 11] },
            '小暑': { type: 'light', emoji: '✨', color: '#FED7AA', duration: [9, 13] },
            '大暑': { type: 'light', emoji: '🔥', color: '#FECACA', duration: [8, 12] },

            // 秋季 - 落叶效果
            '立秋': { type: 'leaf', emoji: '🍂', color: '#FED7AA', duration: [10, 14] },
            '处暑': { type: 'leaf', emoji: '🍃', color: '#FEF3C7', duration: [11, 15] },
            '白露': { type: 'dew', emoji: '💧', color: '#E0F2FE', duration: [15, 20] },
            '秋分': { type: 'leaf', emoji: '🍁', color: '#FCA5A5', duration: [9, 13] },
            '寒露': { type: 'leaf', emoji: '🍂', color: '#FDBA74', duration: [10, 14] },
            '霜降': { type: 'leaf', emoji: '🍂', color: '#FED7AA', duration: [8, 12] },
        };

        return configs[solarTermName] || configs['小寒']; // 默认使用小寒效果
    }, [solarTermName]);

    /**
     * 生成粒子随机参数数组。
     * 每个粒子包含位置、延迟、时长、尺寸、初始旋转角度。
     */
    const particles = useMemo(() => {
        return Array.from({ length: particleCount }, (_, i) => ({
            id: i,
            left: Math.random() * 100,
            delay: Math.random() * 5,
            duration: animationConfig.duration[0] + Math.random() * (animationConfig.duration[1] - animationConfig.duration[0]),
            size: 0.8 + Math.random() * 0.6,
            rotation: Math.random() * 360,
        }));
    }, [particleCount, animationConfig]);

    return (
        <div className="seasonal-animation-container">
            {/* 粒子层：遍历渲染节气粒子动画 */}
            {particles.map((particle) => (
                <motion.div
                    key={particle.id}
                    className={`seasonal-particle ${animationConfig.type}`}
                    initial={{
                        x: `${particle.left}vw`,
                        y: -20,
                        opacity: 0,
                        rotate: particle.rotation,
                    }}
                    animate={{
                        y: '110vh',
                        opacity: [0, 1, 1, 0.5],
                        rotate: particle.rotation + 360,
                    }}
                    transition={{
                        duration: particle.duration,
                        delay: particle.delay,
                        repeat: Infinity,
                        ease: 'linear',
                    }}
                    style={{
                        fontSize: `${particle.size}rem`,
                        color: animationConfig.color,
                        textShadow: `0 0 10px ${animationConfig.color}80`,
                        position: 'absolute',
                        pointerEvents: 'none',
                        zIndex: 0,
                    }}
                >
                    {animationConfig.emoji}
                </motion.div>
            ))}

            {/* 组件内联样式：容器层、类型特效、移动端优化 */}
            <style jsx>{`
                .seasonal-animation-container {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    overflow: hidden;
                    pointer-events: none;
                    z-index: 0;
                }
                
                .seasonal-particle {
                    will-change: transform, opacity;
                }
                
                /* 不同类型粒子的特殊效果 */
                .seasonal-particle.snow {
                    filter: drop-shadow(0 0 3px rgba(147, 197, 253, 0.5));
                }
                
                .seasonal-particle.petal {
                    filter: drop-shadow(0 0 2px rgba(251, 207, 232, 0.6));
                }
                
                .seasonal-particle.leaf {
                    filter: drop-shadow(0 0 2px rgba(251, 146, 60, 0.4));
                }
                
                .seasonal-particle.light {
                    filter: drop-shadow(0 0 4px rgba(253, 224, 71, 0.8));
                    animation: twinkle 1.5s ease-in-out infinite;
                }
                
                .seasonal-particle.rain {
                    filter: blur(0.5px);
                }
                
                @keyframes twinkle {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.4; }
                }
                
                /* 移动设备优化 - 减少粒子 */
                @media (max-width: 768px) {
                    .seasonal-particle:nth-child(n+11) {
                        display: none;
                    }
                }
            `}</style>
        </div>
    );
};

export default SeasonalAnimation;
