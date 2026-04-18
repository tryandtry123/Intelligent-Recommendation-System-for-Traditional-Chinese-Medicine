import React from 'react';
import { motion } from 'framer-motion';

/**
 * SkeletonCard 组件库
 * 
 * 功能描述：
 * 该文件定义了一系列“骨架屏（Skeleton Screen）”组件。
 * 骨架屏是在页面数据加载过程中，展示出的一个模拟真实内容布局的预览界面，
 * 旨在通过视觉上的占位减少用户的焦虑感，提升等待数据加载时的用户体验。
 * 
 * 包含组件：
 * 1. SkeletonCard: 标准垂直卡片骨架
 * 2. SkeletonCardHorizontal: 水平方向卡片骨架（常用于列表项）
 * 3. SkeletonPost: 社交帖子/社区动态风格骨架
 * 4. SkeletonGrid: 骨架屏网格容器，用于批量生成上述占位组件
 */

// 单个标准垂直骨架卡片（常用于药方、食疗建议等栅格布局）
export const SkeletonCard = ({ className = '' }) => {
    return (
        <div className={`rounded-xl bg-white border border-gray-100 overflow-hidden ${className}`}>
            {/* animate-pulse 是 Tailwind 内置的脉冲动画，能产生均匀的呼吸灯效果 */}
            <div className="animate-pulse">
                {/* 图片占位：使用渐变色和 animate-shimmer 模拟光影流动效果 */}
                <div className="h-32 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer" />
                
                {/* 内容占位 */}
                <div className="p-4 space-y-3">
                    {/* 标题行占位：宽度 3/4 */}
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    {/* 辅助信息占位：宽度 1/2 */}
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                    {/* 标签占位：模拟多个小药丸标签 */}
                    <div className="flex gap-2">
                        <div className="h-5 w-12 bg-gray-100 rounded-full" />
                        <div className="h-5 w-12 bg-gray-100 rounded-full" />
                    </div>
                </div>
            </div>
        </div>
    );
};

// 水平布局骨架卡片（专为中药材、食谱列表项设计）
export const SkeletonCardHorizontal = ({ className = '' }) => {
    return (
        <div className={`rounded-xl bg-white border border-gray-100 p-2 flex items-center gap-2 ${className}`}>
            <div className="animate-pulse flex items-center gap-2 w-full">
                {/* 左侧方形缩略图占位 */}
                <div className="w-16 h-16 rounded-lg bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer flex-shrink-0" />
                
                {/* 右侧文本内容占位 */}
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

// 社区/帖子风格骨架屏
export const SkeletonPost = ({ className = '' }) => {
    return (
        <div className={`rounded-xl bg-white border border-gray-100 p-4 ${className}`}>
            <div className="animate-pulse space-y-3">
                {/* 用户头像及信息区 */}
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-200" />
                    <div className="space-y-1.5 flex-1">
                        <div className="h-4 bg-gray-200 rounded w-24" />
                        <div className="h-3 bg-gray-100 rounded w-32" />
                    </div>
                </div>
                {/* 帖子标题占位 */}
                <div className="h-5 bg-gray-200 rounded w-3/4" />
                {/* 帖子内容正文占位（两行） */}
                <div className="space-y-2">
                    <div className="h-3 bg-gray-100 rounded w-full" />
                    <div className="h-3 bg-gray-100 rounded w-5/6" />
                </div>
                {/* 底部点赞/评论等操作占位 */}
                <div className="flex gap-4 pt-2">
                    <div className="h-4 w-16 bg-gray-100 rounded" />
                    <div className="h-4 w-16 bg-gray-100 rounded" />
                </div>
            </div>
        </div>
    );
};

/**
 * 骨架网格容器组件
 * 用于一次性渲染多个骨架占位符，模拟数据列表的加载布局
 * 
 * @param {number} count - 要渲染的骨架卡片数量
 * @param {string} type - 骨架类型：'card' (默认垂直)、'horizontal' (横向)、'post' (社区帖子)
 * @param {string} columns - Tailwind 网格列样式
 * @param {string} gap - 网格间距样式
 */
export const SkeletonGrid = ({
    count = 6,
    type = 'card',
    columns = 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    gap = 'gap-4'
}) => {
    // 根据 type 显式选择内部使用的基础骨架组件
    const SkeletonComponent = type === 'horizontal' ? SkeletonCardHorizontal
        : type === 'post' ? SkeletonPost
            : SkeletonCard;

    return (
        <div className={`grid ${columns} ${gap}`}>
            {/* 使用 Array.from 生成指定数量的数组并映射为组件 */}
            {Array.from({ length: count }).map((_, i) => (
                <motion.div
                    key={i}
                    // 使用 Framer Motion 添加淡入动画，使加载过程更加自然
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
