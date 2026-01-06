import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

/**
 * LiveClock - 实时时钟组件
 * 显示当前时间和日期
 */
const LiveClock = () => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const formatTime = (date) => {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const seconds = date.getSeconds().toString().padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    };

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
            <div className="flex items-center gap-3 mb-2">
                <Clock className="w-5 h-5 text-white/80" />
                <span className="text-xs text-white/60 font-medium uppercase tracking-wider">当前时间</span>
            </div>
            <div className="time-display text-5xl font-bold text-white drop-shadow-2xl tracking-tight mb-1">
                {formatTime(currentTime)}
            </div>
            <div className="date-display text-sm text-white/70 font-medium">
                {formatDate(currentTime)}
            </div>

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
