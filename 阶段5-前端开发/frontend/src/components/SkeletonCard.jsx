import React from 'react';
import { motion } from 'framer-motion';

// 单个骨架卡片
export const SkeletonCard = ({ className = '' }) => {
    return (
        <div className={`rounded-xl bg-white border border-gray-100 overflow-hidden ${className}`}>
            <div className="animate-pulse">
                {/* 图片占位 */}
                <div className="h-32 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer" />
                {/* 内容占位 */}
                <div className="p-4 space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                    <div className="flex gap-2">
                        <div className="h-5 w-12 bg-gray-100 rounded-full" />
                        <div className="h-5 w-12 bg-gray-100 rounded-full" />
                    </div>
                </div>
            </div>
        </div>
    );
};

// 水平卡片骨架（用于中药材列表）
export const SkeletonCardHorizontal = ({ className = '' }) => {
    return (
        <div className={`rounded-xl bg-white border border-gray-100 p-2 flex items-center gap-2 ${className}`}>
            <div className="animate-pulse flex items-center gap-2 w-full">
                {/* 左侧图片占位 */}
                <div className="w-16 h-16 rounded-lg bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer flex-shrink-0" />
                {/* 右侧内容占位 */}
                <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-16" />
                    <div className="flex gap-1">
                        <div className="h-4 w-8 bg-gray-100 rounded-full" />
                        <div className="h-4 w-8 bg-gray-100 rounded-full" />
                    </div>
                    <div className="h-3 bg-gray-100 rounded w-full" />
                </div>
            </div>
        </div>
    );
};

// 帖子列表骨架（用于社区）
export const SkeletonPost = ({ className = '' }) => {
    return (
        <div className={`rounded-xl bg-white border border-gray-100 p-4 ${className}`}>
            <div className="animate-pulse space-y-3">
                {/* 用户信息 */}
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-200" />
                    <div className="space-y-1.5 flex-1">
                        <div className="h-4 bg-gray-200 rounded w-24" />
                        <div className="h-3 bg-gray-100 rounded w-32" />
                    </div>
                </div>
                {/* 标题 */}
                <div className="h-5 bg-gray-200 rounded w-3/4" />
                {/* 内容 */}
                <div className="space-y-2">
                    <div className="h-3 bg-gray-100 rounded w-full" />
                    <div className="h-3 bg-gray-100 rounded w-5/6" />
                </div>
                {/* 操作区 */}
                <div className="flex gap-4 pt-2">
                    <div className="h-4 w-16 bg-gray-100 rounded" />
                    <div className="h-4 w-16 bg-gray-100 rounded" />
                </div>
            </div>
        </div>
    );
};

// 骨架网格容器
export const SkeletonGrid = ({
    count = 6,
    type = 'card',
    columns = 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    gap = 'gap-4'
}) => {
    const SkeletonComponent = type === 'horizontal' ? SkeletonCardHorizontal
        : type === 'post' ? SkeletonPost
            : SkeletonCard;

    return (
        <div className={`grid ${columns} ${gap}`}>
            {Array.from({ length: count }).map((_, i) => (
                <motion.div
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.05 }}
                >
                    <SkeletonComponent />
                </motion.div>
            ))}
        </div>
    );
};

export default SkeletonCard;
