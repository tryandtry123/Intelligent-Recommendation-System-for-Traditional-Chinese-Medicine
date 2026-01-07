import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * 季节性动画组件 - 根据节气类型显示不同的粒子动画效果
 * @param {string} solarTermName - 节气名称
 * @param {number} particleCount - 粒子数量（默认20）
 */
const SeasonalAnimation = ({ solarTermName, particleCount = 20 }) => {
    // 根据节气确定动画类型和样式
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

    // 生成粒子数组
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
