import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

/**
 * LiveClock - 实时时钟组件
 *
 * 功能说明：
 * - 以 1 秒频率实时刷新当前时间
 * - 显示“时:分:秒”格式时间与“年/月/日 + 星期”日期
 * - 提供轻量内联样式，适配首页视觉氛围
 *
 * 数据流：
 * 1. 初始化 currentTime 为当前 Date
 * 2. useEffect 中开启 setInterval 每秒更新 currentTime
 * 3. 组件卸载时清理定时器，避免内存泄漏
 * 4. 渲染层通过 formatTime / formatDate 生成展示文本
 *
 * 依赖：
 * - React: useState / useEffect
 * - lucide-react: Clock 图标
 */
const LiveClock = () => {
    // 当前时间状态（每秒刷新）
    const [currentTime, setCurrentTime] = useState(new Date());

    /**
     * 副作用：启动实时时钟并在卸载时清理定时器。
     */
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    /**
     * 格式化时间：HH:mm:ss
     *
     * @param {Date} date 日期对象
     * @returns {string} 格式化后的时间字符串
     */
    const formatTime = (date) => {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const seconds = date.getSeconds().toString().padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    };

    /**
     * 格式化日期：YYYY年MM月DD日 星期X
     *
     * @param {Date} date 日期对象
     * @returns {string} 格式化后的日期字符串
     */
    const formatDate = (date) => {
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
        const weekday = weekdays[date.getDay()];
        return `${year}年${month}月${day}日 ${weekday}`;
    };

    return (
        <div className="live-clock-container">
            {/* 标题区：时钟图标 + 文本标签 */}
            <div className="flex items-center gap-3 mb-2">
                <Clock className="w-5 h-5 text-white/80" />
                <span className="text-xs text-white/60 font-medium uppercase tracking-wider">当前时间</span>
            </div>

            {/* 主时间显示区 */}
            <div className="time-display text-5xl font-bold text-white drop-shadow-2xl tracking-tight mb-1">
                {formatTime(currentTime)}
            </div>

            {/* 日期显示区 */}
            <div className="date-display text-sm text-white/70 font-medium">
                {formatDate(currentTime)}
            </div>

            {/* 组件内联样式：仅作用于当前时钟组件 */}
            <style jsx>{`
                .live-clock-container {
                    padding-bottom: 1rem;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.15);
                }

                .time-display {
                    font-family: 'Courier New', monospace;
                    text-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
                }

                .date-display {
                    letter-spacing: 0.05em;
                }
            `}</style>
        </div>
    );
};

export default LiveClock;
