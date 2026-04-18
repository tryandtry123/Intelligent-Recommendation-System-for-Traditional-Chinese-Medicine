/**
 * AlgorithmDemo - 智能推荐算法详解页面
 *
 * 功能说明：
 * - 向普通用户科普中医知识图谱推荐系统的基本原理
 * - 提供三个 Tab 页面：为什么可信（intro）、算法流程（algorithm）、推荐演示（recommend）
 * - 算法流程以分步动画形式展示 TransE 的六步工作原理
 * - 推荐演示模拟用户从选择体质到获取推荐结果的全流程
 *
 * 数据流：
 * 1. 用户点击 Tab 切换展示不同内容（无网络请求，纯前端状态驱动）
 * 2. 算法流程 Tab：currentStep 状态控制当前步骤（0-5），支持手动切换和自动播放
 * 3. 推荐演示 Tab：recommendStep 状态控制四步演示流程（选择体质→填写症状→AI分析→推荐结果）
 * 4. 各步骤配合 motion 动画和可视化子组件展示对应的图示说明
 *
 * 依赖：
 * - framer-motion: 用于所有页面切换、步骤切换的入场/退场动画
 * - lucide-react: 提供 Shield/Brain/Network 等科普图标
 * - TransE 算法知识：页面内容需要有一定算法背景才能完全理解
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Play, Pause, RotateCcw, ChevronRight, ChevronLeft, Info,
    Network, Brain, Sparkles, BookOpen, Settings, Target,
    TrendingDown, Zap, ArrowRight, CheckCircle2, XCircle,
    Shield, Heart, Leaf, Users, Award, Lightbulb, Database,
    GitBranch, Cpu, BarChart3, Search, ThumbsUp, Lock, Eye
} from 'lucide-react';

/* ========================================
 *      TransE 算法演示组件 - 科普版
 *      面向普通用户的通俗易懂说明
 * ======================================== */

/**
 * 算法演示主组件
 *
 * 状态说明：
 * - activeTab: 当前 Tab 页，可选值为 'intro' | 'algorithm' | 'recommend'
 * - currentStep: 算法流程当前步骤索引（0-5）
 * - isAutoPlay: 是否开启自动播放模式
 * - recommendStep: 推荐演示当前步骤索引（0-3）
 *
 * 自动播放逻辑：
 * - 当 isAutoPlay 为 true 且未到最终步骤时，每 3 秒自动步进
 * - 到达最终步骤（>=5）后自动停止
 */
const AlgorithmDemo = () => {
    const [activeTab, setActiveTab] = useState('intro');
    const [currentStep, setCurrentStep] = useState(0);
    const [isAutoPlay, setIsAutoPlay] = useState(false);
    const [recommendStep, setRecommendStep] = useState(0);

    /**
     * 自动播放副作用
     *
     * 触发逻辑：
     * - 每当 isAutoPlay 或 currentStep 变化时重新计算
     * - 如果开启了自动播放且未到最后一步，3 秒后步进
     * - 到达最后一步时强制停止自动播放
     */
    useEffect(() => {
        if (isAutoPlay && currentStep < 5) {
            const timer = setTimeout(() => setCurrentStep(prev => prev + 1), 3000);
            return () => clearTimeout(timer);
        } else if (currentStep >= 5) {
            setIsAutoPlay(false);
        }
    }, [isAutoPlay, currentStep]);

    /**
     * ========================================
     *          介绍页面 - 为什么可信赖
     *  renderIntroTab 返回科普宣传内容
     * ========================================
     */
    const renderIntroTab = () => (
        <div className="space-y-8">
            {/* 信任徽章区：四个核心指标卡片 */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { icon: Shield, label: '科学依据', desc: '基于中医经典理论', color: 'emerald' },
                    { icon: Database, label: '海量数据', desc: '102个经典方剂', color: 'blue' },
                    { icon: Cpu, label: 'AI 算法', desc: 'TransE知识图谱嵌入', color: 'purple' },
                    { icon: Award, label: '权威支撑', desc: '结合现代智能技术', color: 'amber' },
                ].map((item, i) => (
                    <motion.div
                        key={item.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className={`bg-gradient-to-br from-${item.color}-50 to-white rounded-2xl p-5 border border-${item.color}-100 shadow-lg`}
                    >
                        <div className={`w-12 h-12 rounded-xl bg-${item.color}-500 flex items-center justify-center mb-3 shadow-lg`}>
                            <item.icon className="text-white" size={24} />
                        </div>
                        <h4 className="font-bold text-gray-800">{item.label}</h4>
                        <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
                    </motion.div>
                ))}
            </div>

            {/* 核心问题解答区：四个 Q&A 卡片 */}
            <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
                <div className="text-center mb-8">
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-20 h-20 mx-auto bg-gradient-to-br from-primary to-emerald-500 rounded-2xl flex items-center justify-center mb-4 shadow-xl"
                    >
                        <Lightbulb className="text-white" size={36} />
                    </motion.div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">为什么我们的推荐值得信赖？</h2>
                    <p className="text-gray-500">我们用通俗的语言，为您解释智能推荐背后的科学原理</p>
                </div>

                {/* 四个问答网格 */}
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Q1：系统如何理解中医知识 */}
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 rounded-2xl p-6 border border-blue-100">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center text-white font-bold">Q1</div>
                            <h3 className="font-bold text-gray-800">系统是如何"理解"中医知识的？</h3>
                        </div>
                        <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                            <p>
                                <span className="font-bold text-blue-600">简单来说：</span>
                                我们把中医知识整理成一个巨大的"关系网"——
                                如 <span className="bg-blue-100 px-1.5 py-0.5 rounded mx-1">人参 → 归入 → 脾经</span>，
                                <span className="bg-green-100 px-1.5 py-0.5 rounded mx-1">四君子汤 → 适合 → 气虚质</span>。
                            </p>
                            <p>
                                然后用名为 <span className="font-bold text-purple-600">TransE</span> 的人工智能算法，
                                让计算机"学习"这些关系，从而理解药材、方剂、体质、症状之间的深层联系。
                            </p>
                        </div>
                    </div>

                    {/* Q2：推荐结果的科学性 */}
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50/50 rounded-2xl p-6 border border-emerald-100">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white font-bold">Q2</div>
                            <h3 className="font-bold text-gray-800">推荐结果的科学性如何保证？</h3>
                        </div>
                        <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                            <p><span className="font-bold text-emerald-600">三重保障：</span></p>
                            <ul className="space-y-2">
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                                    <span><span className="font-medium">数据来源权威</span>：所有方剂均来自《伤寒论》《金匮要略》等经典著作</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                                    <span><span className="font-medium">算法经过验证</span>：TransE算法被广泛应用于医学知识推理领域</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                                    <span><span className="font-medium">匹配度透明</span>：每个推荐都附有匹配度百分比，您可清晰了解推荐依据</span>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Q3：AI 推荐会出错吗 */}
                    <div className="bg-gradient-to-br from-purple-50 to-violet-50/50 rounded-2xl p-6 border border-purple-100">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center text-white font-bold">Q3</div>
                            <h3 className="font-bold text-gray-800">AI 推荐会出错吗？</h3>
                        </div>
                        <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                            <p>
                                <span className="font-bold text-purple-600">请放心：</span>
                                我们的系统是 <span className="bg-purple-100 px-1.5 py-0.5 rounded mx-1">辅助参考工具</span>，
                                而非替代医生的诊断。
                            </p>
                            <p>
                                推荐结果基于您提供的症状和体质信息，用于帮助您
                                <span className="font-medium">了解适合的调理方向</span>，
                                如有严重不适，建议咨询专业中医师。
                            </p>
                        </div>
                    </div>

                    {/* Q4：健康数据安全吗 */}
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50/50 rounded-2xl p-6 border border-amber-100">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-white font-bold">Q4</div>
                            <h3 className="font-bold text-gray-800">我的健康数据安全吗？</h3>
                        </div>
                        <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                            <p><span className="font-bold text-amber-600">绝对安全：</span></p>
                            <ul className="space-y-2">
                                <li className="flex items-start gap-2">
                                    <Lock className="text-amber-500 shrink-0 mt-0.5" size={16} />
                                    <span>所有计算在本地完成，数据不会外传</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Eye className="text-amber-500 shrink-0 mt-0.5" size={16} />
                                    <span>推荐过程完全透明，您可查看每一步的推理逻辑</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* 用户评价区：三列卡片 */}
            <div className="bg-gradient-to-r from-primary/5 to-emerald-500/5 rounded-3xl p-8 border border-primary/10">
                <h3 className="text-xl font-bold text-center text-gray-800 mb-6">用户真实反馈</h3>
                <div className="grid md:grid-cols-3 gap-6">
                    {[
                        { name: '张女士', age: 45, comment: '选了"气虚质"后，推荐的四君子汤我之前吃过，确实有效！', rating: 5 },
                        { name: '李先生', age: 32, comment: '第一次看到把中医推荐解释得这么清楚的系统，很科学。', rating: 5 },
                        { name: '王阿姨', age: 58, comment: '操作简单，推荐的方剂都是经典老方子，放心。', rating: 5 },
                    ].map((user, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 + i * 0.1 }}
                            className="bg-white rounded-2xl p-5 shadow-lg"
                        >
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-primary to-emerald-500 rounded-full flex items-center justify-center text-white font-bold">
                                    {user.name[0]}
                                </div>
                                <div>
                                    <div className="font-medium text-gray-800">{user.name}</div>
                                    <div className="text-xs text-gray-400">{user.age}岁</div>
                                </div>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">"{user.comment}"</p>
                            <div className="flex gap-1">
                                {[...Array(user.rating)].map((_, j) => (
                                    <span key={j} className="text-amber-400">★</span>
                                ))}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );

    /**
     * ========================================
     *          算法流程 Tab - 通俗版
     *  六步分步展示 TransE 推荐原理
     * ========================================
     */

    /**
     * 算法步骤配置数组
     * 每一步包含：标题、副标题、图标、配色、emoji、通俗解释、举例、可视化类型
     */
    const algorithmSteps = [
        {
            id: 0,
            title: '第一步：构建中医知识网络',
            subtitle: '把中医书籍变成计算机能理解的"关系图"',
            icon: Network,
            color: 'blue',
            emoji: '📚',
            /** 面向普通用户的通俗解释 */
            simpleExplanation: '想象一下，我们把《本草纲目》《伤寒论》等中医经典中的知识，整理成一张巨大的"关系网"。',
            /** 形象化举例 */
            example: {
                title: '举个例子',
                content: '就像画一张地图：人参 → 补脾 → 适合气虚体质 → 可以搭配黄芪...',
            },
            /** 对应右侧可视化组件类型 */
            visualization: 'network',
        },
        {
            id: 1,
            title: '第二步：让AI学习这些关系',
            subtitle: 'TransE算法：让计算机理解"谁和谁有关系"',
            icon: Brain,
            color: 'purple',
            emoji: '🧠',
            simpleExplanation: 'TransE算法就像教一个聪明的学生：反复练习后，它能记住"四君子汤适合气虚质"这类关系。',
            example: {
                title: '通俗理解',
                content: '头实体（方剂） + 关系（适合） = 尾实体（体质）\n四君子汤 + 适合 ≈ 气虚质',
            },
            visualization: 'training',
        },
        {
            id: 2,
            title: '第三步：把知识变成"数字指纹"',
            subtitle: '向量嵌入：每个药材、方剂都有独特的数字表示',
            icon: GitBranch,
            color: 'emerald',
            emoji: '🔢',
            simpleExplanation: '就像每个人有独特的指纹一样，每个中药、方剂、体质都被转换成一组数字（向量），相似的知识点数字也接近。',
            example: {
                title: '形象比喻',
                content: '气虚质和补气的方剂在"数字空间"里靠得很近，就像同一个小区的邻居。',
            },
            visualization: 'vectors',
        },
        {
            id: 3,
            title: '第四步：分析您的健康画像',
            subtitle: '您的症状+体质 → 您的专属健康特征',
            icon: Users,
            color: 'cyan',
            emoji: '👤',
            simpleExplanation: '当您选择体质和症状后，系统会生成您的"健康数字画像"——一组代表您当前状态的数字。',
            example: {
                title: '实际场景',
                content: '选择"气虚质" + 症状"乏力、气短" → 生成您的健康画像向量',
            },
            visualization: 'profile',
        },
        {
            id: 4,
            title: '第五步：智能匹配最佳方剂',
            subtitle: '计算相似度，找出最适合您的方剂',
            icon: Target,
            color: 'amber',
            emoji: '🎯',
            simpleExplanation: '系统会拿您的"健康画像"与所有方剂的"数字指纹"进行比对，找出最接近（最适合）的方剂。',
            example: {
                title: '匹配原理',
                content: '您的画像与"四君子汤"相似度95%，与"六味地黄丸"相似度30%...',
            },
            visualization: 'matching',
        },
        {
            id: 5,
            title: '第六步：生成个性化推荐',
            subtitle: '综合排序，呈现最终推荐结果',
            icon: Sparkles,
            color: 'rose',
            emoji: '✨',
            simpleExplanation: '系统会按照匹配度从高到低排列，给您推荐最适合的经典方剂，并告诉您为什么推荐它。',
            example: {
                title: '推荐结果示例',
                content: '1. 四君子汤（匹配度95%）- 益气健脾\n2. 补中益气汤（匹配度88%）- 补中益气',
            },
            visualization: 'result',
        },
    ];

    /**
     * 颜色映射表：每一步对应一组 Tailwind 颜色类名
     * 用于统一标题、背景、边框等视觉色调
     */
    const colorClasses = {
        blue: { bg: 'bg-blue-500', light: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-600' },
        purple: { bg: 'bg-purple-500', light: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-600' },
        emerald: { bg: 'bg-emerald-500', light: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-600' },
        cyan: { bg: 'bg-cyan-500', light: 'bg-cyan-50', border: 'border-cyan-200', text: 'text-cyan-600' },
        amber: { bg: 'bg-amber-500', light: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-600' },
        rose: { bg: 'bg-rose-500', light: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-600' },
    };

    /**
     * 算法流程 Tab 渲染函数
     *
     * 左侧：当前步骤的文字说明卡片（标题、副标题、通俗解释、举例）
     * 右侧：对应步骤的可视化动画区域
     *
     * 顶部：进度指示器（6 个圆点 + 进度条 + 自动播放按钮）
     */
    const renderAlgorithmTab = () => {
        const step = algorithmSteps[currentStep];
        const colors = colorClasses[step.color];

        return (
            <div className="space-y-6">
                {/* 进度指示器区：包含自动播放控制和六步圆点 */}
                <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-gray-800">算法工作流程</h3>
                        <div className="flex items-center gap-2">
                            {/* 自动播放/暂停按钮 */}
                            <button
                                onClick={() => setIsAutoPlay(!isAutoPlay)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                                    isAutoPlay ? 'bg-red-100 text-red-600' : 'bg-primary/10 text-primary hover:bg-primary/20'
                                }`}
                            >
                                {isAutoPlay ? <Pause size={16} /> : <Play size={16} />}
                                {isAutoPlay ? '暂停' : '自动播放'}
                            </button>
                            {/* 重置按钮 */}
                            <button
                                onClick={() => { setCurrentStep(0); setIsAutoPlay(false); }}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <RotateCcw size={18} />
                            </button>
                        </div>
                    </div>

                    {/* 步骤圆点进度条 */}
                    <div className="flex items-center justify-between relative">
                        {/* 灰色底层进度条 */}
                        <div className="absolute left-0 right-0 top-1/2 h-1 bg-gray-100 -translate-y-1/2 rounded-full" />
                        {/* 渐变色已激活进度条，宽度随 currentStep 动态变化 */}
                        <div
                            className="absolute left-0 top-1/2 h-1 bg-gradient-to-r from-primary to-emerald-500 -translate-y-1/2 rounded-full transition-all duration-500"
                            style={{ width: `${(currentStep / (algorithmSteps.length - 1)) * 100}%` }}
                        />
                        {/* 六个步骤圆点 */}
                        {algorithmSteps.map((s, i) => (
                            <button
                                key={s.id}
                                onClick={() => setCurrentStep(i)}
                                className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                                    i <= currentStep
                                        ? `${colorClasses[s.color].bg} text-white shadow-lg scale-110`
                                        : 'bg-gray-200 text-gray-400'
                                }`}
                            >
                                <span className="text-lg">{s.emoji}</span>
                            </button>
                        ))}
                    </div>

                    {/* 步骤标签文字 */}
                    <div className="flex justify-between mt-3">
                        {algorithmSteps.map((s, i) => (
                            <span
                                key={s.id}
                                className={`text-[10px] w-12 text-center font-medium ${
                                    i === currentStep ? colorClasses[s.color].text : 'text-gray-400'
                                }`}
                            >
                                步骤{i + 1}
                            </span>
                        ))}
                    </div>
                </div>

                {/* 步骤详情区：左侧文字 + 右侧可视化 */}
                <div className="grid lg:grid-cols-2 gap-6">
                    {/* 左侧：当前步骤说明卡片 */}
                    <motion.div
                        key={step.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`${colors.light} rounded-3xl p-8 border-2 ${colors.border} shadow-xl`}
                    >
                        {/* 标题区：图标 + 标题 + 副标题 */}
                        <div className="flex items-center gap-4 mb-6">
                            <div className={`w-16 h-16 ${colors.bg} rounded-2xl flex items-center justify-center shadow-lg`}>
                                <step.icon className="text-white" size={32} />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">{step.title}</h2>
                                <p className={`text-sm ${colors.text}`}>{step.subtitle}</p>
                            </div>
                        </div>

                        {/* 通俗理解区 */}
                        <div className="bg-white rounded-2xl p-5 mb-5 shadow-md">
                            <div className="flex items-center gap-2 mb-3">
                                <Lightbulb className={colors.text} size={20} />
                                <span className="font-bold text-gray-700">通俗理解</span>
                            </div>
                            <p className="text-gray-600 leading-relaxed">{step.simpleExplanation}</p>
                        </div>

                        {/* 举例区 */}
                        <div className={`${colors.bg}/10 rounded-2xl p-5 border ${colors.border}`}>
                            <div className="flex items-center gap-2 mb-3">
                                <BookOpen className={colors.text} size={18} />
                                <span className={`font-bold ${colors.text}`}>{step.example.title}</span>
                            </div>
                            <p className="text-gray-700 whitespace-pre-line text-sm leading-relaxed">
                                {step.example.content}
                            </p>
                        </div>

                        {/* 上一步 / 下一步导航按钮 */}
                        <div className="flex justify-between mt-6">
                            <button
                                onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                                disabled={currentStep === 0}
                                className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl shadow hover:shadow-md transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <ChevronLeft size={18} />
                                上一步
                            </button>
                            <button
                                onClick={() => setCurrentStep(Math.min(algorithmSteps.length - 1, currentStep + 1))}
                                disabled={currentStep === algorithmSteps.length - 1}
                                className={`flex items-center gap-2 px-4 py-2 ${colors.bg} text-white rounded-xl shadow hover:shadow-md transition-all disabled:opacity-30 disabled:cursor-not-allowed`}
                            >
                                下一步
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </motion.div>

                    {/* 右侧：可视化动画区域（深色背景） */}
                    <motion.div
                        key={`viz-${step.id}`}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-6 shadow-xl overflow-hidden relative min-h-[400px]"
                    >
                        {/* 背景网格装饰 */}
                        <div className="absolute inset-0 opacity-10" style={{
                            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.3) 1px, transparent 0)',
                            backgroundSize: '30px 30px'
                        }} />

                        {/* 根据当前步骤渲染对应的可视化组件 */}
                        <div className="relative z-10 h-full flex flex-col items-center justify-center">
                            {step.visualization === 'network' && <NetworkVisualization />}
                            {step.visualization === 'training' && <TrainingVisualization />}
                            {step.visualization === 'vectors' && <VectorVisualization />}
                            {step.visualization === 'profile' && <ProfileVisualization />}
                            {step.visualization === 'matching' && <MatchingVisualization />}
                            {step.visualization === 'result' && <ResultVisualization />}
                        </div>
                    </motion.div>
                </div>
            </div>
        );
    };

    /**
     * ========================================
     *          推荐演示 Tab
     *  四步模拟用户从输入到获取推荐的完整流程
     * ========================================
     */
    const renderRecommendTab = () => {
        /**
         * 四步流程配置
         * done: 已完成的步骤（索引小于 recommendStep）
         * active: 当前活动步骤
         */
        const steps = [
            { label: '选择体质', icon: Heart, done: recommendStep >= 0, active: recommendStep === 0 },
            { label: '填写症状', icon: BookOpen, done: recommendStep >= 1, active: recommendStep === 1 },
            { label: 'AI 分析', icon: Cpu, done: recommendStep >= 2, active: recommendStep === 2 },
            { label: '获取推荐', icon: Sparkles, done: recommendStep >= 3, active: recommendStep === 3 },
        ];

        return (
            <div className="space-y-6">
                {/* 流程步骤指示器 */}
                <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
                    <h3 className="text-xl font-bold text-center text-gray-800 mb-8">推荐流程演示</h3>

                    {/* 四步圆点 + 连接线 */}
                    <div className="flex items-center justify-center gap-4 mb-8">
                        {steps.map((s, i) => (
                            <React.Fragment key={i}>
                                <motion.div
                                    className="flex flex-col items-center gap-2"
                                    animate={{ scale: s.active ? 1.1 : 1 }}
                                >
                                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all shadow-lg ${
                                        s.active
                                            ? 'bg-gradient-to-br from-primary to-emerald-500 text-white'
                                            : s.done
                                                ? 'bg-green-500 text-white'
                                                : 'bg-gray-100 text-gray-400'
                                    }`}>
                                        {s.done && !s.active ? <CheckCircle2 size={28} /> : <s.icon size={28} />}
                                    </div>
                                    <span className={`text-sm font-medium ${s.active ? 'text-primary' : 'text-gray-500'}`}>
                                        {s.label}
                                    </span>
                                </motion.div>
                                {/* 步骤间连接线：已完成变为绿色，未完成为灰色 */}
                                {i < steps.length - 1 && (
                                    <div className={`w-16 h-1 rounded-full transition-all ${
                                        recommendStep > i ? 'bg-green-500' : 'bg-gray-200'
                                    }`} />
                                )}
                            </React.Fragment>
                        ))}
                    </div>

                    {/* 演示内容区：根据 recommendStep 切换不同内容 */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={recommendStep}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="bg-gray-50 rounded-2xl p-6"
                        >
                            {/* 步骤 0：选择体质 */}
                            {recommendStep === 0 && (
                                <div className="text-center">
                                    <p className="text-gray-600 mb-4">首先，选择您的中医体质类型</p>
                                    <div className="flex flex-wrap justify-center gap-3">
                                        {['气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质'].map((c, i) => (
                                            <motion.div
                                                key={c}
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 1 }}
                                                transition={{ delay: i * 0.1 }}
                                                className={`px-4 py-2 rounded-xl cursor-pointer transition-all ${
                                                    c === '气虚质'
                                                        ? 'bg-primary text-white shadow-lg'
                                                        : 'bg-white border border-gray-200 hover:border-primary'
                                                }`}
                                            >
                                                {c}
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {/* 步骤 1：填写症状 */}
                            {recommendStep === 1 && (
                                <div className="text-center">
                                    <p className="text-gray-600 mb-4">然后，选择您的主要症状</p>
                                    <div className="flex flex-wrap justify-center gap-2">
                                        {['乏力', '气短', '食欲不振', '自汗', '头晕'].map((s, i) => (
                                            <motion.span
                                                key={s}
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 1 }}
                                                transition={{ delay: i * 0.1 }}
                                                className="px-3 py-1.5 bg-primary/10 text-primary rounded-full text-sm font-medium border border-primary/20"
                                            >
                                                {s}
                                            </motion.span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {/* 步骤 2：AI 分析中 */}
                            {recommendStep === 2 && (
                                <div className="text-center py-8">
                                    <motion.div
                                        animate={{ rotate: 360 }}
                                        transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                                        className="w-16 h-16 mx-auto mb-4 border-4 border-primary border-t-transparent rounded-full"
                                    />
                                    <p className="text-gray-600">AI 正在分析您的健康画像...</p>
                                    <p className="text-sm text-gray-400 mt-2">计算与 102 个方剂的匹配度</p>
                                </div>
                            )}
                            {/* 步骤 3：推荐结果 */}
                            {recommendStep === 3 && (
                                <div>
                                    <p className="text-center text-gray-600 mb-4">🎉 为您推荐以下方剂</p>
                                    <div className="grid md:grid-cols-3 gap-4">
                                        {[
                                            { name: '四君子汤', score: 95, desc: '益气健脾', source: '《太平惠民和剂局方》' },
                                            { name: '补中益气汤', score: 88, desc: '补中益气', source: '《脾胃论》' },
                                            { name: '参苓白术散', score: 82, desc: '健脾益气', source: '《太平惠民和剂局方》' },
                                        ].map((item, i) => (
                                            <motion.div
                                                key={item.name}
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ delay: i * 0.15 }}
                                                className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100"
                                            >
                                                <div className="flex justify-between items-start mb-3">
                                                    <span className="text-lg font-bold text-gray-800">{item.name}</span>
                                                    <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full font-bold">
                                                        {item.score}%
                                                    </span>
                                                </div>
                                                <p className="text-primary font-medium text-sm mb-1">{item.desc}</p>
                                                <p className="text-xs text-gray-400">{item.source}</p>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    {/* 控制按钮：上一步 / 下一步 / 重置 */}
                    <div className="flex justify-center gap-4 mt-6">
                        <button
                            onClick={() => setRecommendStep(Math.max(0, recommendStep - 1))}
                            disabled={recommendStep === 0}
                            className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition-colors disabled:opacity-30"
                        >
                            上一步
                        </button>
                        <button
                            onClick={() => setRecommendStep(Math.min(3, recommendStep + 1))}
                            disabled={recommendStep === 3}
                            className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-medium transition-colors disabled:opacity-30"
                        >
                            下一步
                        </button>
                        <button
                            onClick={() => setRecommendStep(0)}
                            className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition-colors"
                        >
                            重置
                        </button>
                    </div>
                </div>

                {/* 科学性保障说明 */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center shrink-0">
                            <Shield className="text-white" size={24} />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-800 mb-2">推荐的科学性保障</h4>
                            <ul className="text-sm text-gray-600 space-y-2">
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="text-green-500 shrink-0 mt-0.5" size={16} />
                                    <span>所有方剂均来自权威中医典籍，经过历代医家验证</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="text-green-500 shrink-0 mt-0.5" size={16} />
                                    <span>TransE算法被广泛应用于知识图谱推理，是学术界公认的有效方法</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="text-green-500 shrink-0 mt-0.5" size={16} />
                                    <span>推荐结果仅供参考，建议结合专业中医师意见使用</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    /* ========================================
     *              主渲染区域
     * ======================================== */
    return (
        <div className="max-w-7xl mx-auto px-4 py-8">
            {/* 页面标题区 */}
            <header className="mb-10 text-center">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary/10 to-emerald-500/10 rounded-full border border-primary/20 mb-4"
                >
                    <Brain className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-primary">AI 智能推荐技术</span>
                </motion.div>
                <motion.h1
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-4xl font-bold mb-3 bg-gradient-to-r from-gray-800 via-primary to-emerald-600 bg-clip-text text-transparent"
                >
                    智能推荐算法详解
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-gray-500 max-w-2xl mx-auto"
                >
                    用通俗易懂的语言，为您揭秘中医方剂智能推荐背后的科学原理
                </motion.p>
            </header>

            {/* Tab 切换导航 */}
            <div className="flex justify-center mb-8">
                <div className="inline-flex bg-gray-100 rounded-2xl p-1.5 gap-1">
                    {[
                        { id: 'intro', label: '为什么可信', icon: Shield },
                        { id: 'algorithm', label: '算法流程', icon: Cpu },
                        { id: 'recommend', label: '推荐演示', icon: Sparkles },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
                                activeTab === tab.id
                                    ? 'bg-white text-primary shadow-lg'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <tab.icon size={18} />
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Tab 内容区：AnimatePresence 实现切换淡入淡出 */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                >
                    {activeTab === 'intro' && renderIntroTab()}
                    {activeTab === 'algorithm' && renderAlgorithmTab()}
                    {activeTab === 'recommend' && renderRecommendTab()}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

/* ========================================
 *          可视化子组件
 *  共 6 个，分别对应算法流程的每一步
 * ======================================== */

/**
 * 步骤 0 可视化：中医知识网络图
 * 中心节点"四君子汤"向周围辐射出药材、体质、症状等关联节点
 */
const NetworkVisualization = () => (
    <div className="text-center">
        <div className="relative w-64 h-64 mx-auto">
            {/* 中心节点：带脉冲动画 */}
            <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-blue-500 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/30"
            >
                四君子汤
            </motion.div>
            {/* 周围卫星节点：按角度均匀分布 */}
            {[
                { label: '人参', angle: 0, color: 'amber' },
                { label: '气虚质', angle: 72, color: 'green' },
                { label: '白术', angle: 144, color: 'amber' },
                { label: '乏力', angle: 216, color: 'purple' },
                { label: '茯苓', angle: 288, color: 'amber' },
            ].map((node, i) => {
                const radian = (node.angle * Math.PI) / 180;
                const x = Math.cos(radian) * 100;
                const y = Math.sin(radian) * 100;
                return (
                    <motion.div
                        key={node.label}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1, x: x + 90, y: y + 90 }}
                        transition={{ delay: i * 0.2 }}
                        className={`absolute w-14 h-14 bg-${node.color}-500 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-lg`}
                    >
                        {node.label}
                    </motion.div>
                );
            })}
        </div>
        <p className="text-white/60 text-sm mt-6">中医知识被组织成"实体-关系-实体"的网络结构</p>
    </div>
);

/**
 * 步骤 1 可视化：TransE 训练公式
 * 动画展示 h + r ≈ t 的向量相等关系
 */
const TrainingVisualization = () => (
    <div className="text-center space-y-6">
        <div className="flex items-center justify-center gap-4">
            {/* h（头实体）：左右抖动动画 */}
            <motion.div
                animate={{ x: [0, 20, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-16 h-16 bg-blue-500 rounded-xl flex items-center justify-center text-white font-bold shadow-lg"
            >
                h
            </motion.div>
            {/* r（关系）：缩放动画 */}
            <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="text-3xl text-purple-400"
            >
                +
            </motion.div>
            <motion.div className="w-16 h-16 bg-purple-500 rounded-xl flex items-center justify-center text-white font-bold shadow-lg">
                r
            </motion.div>
            <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1, repeat: Infinity, delay: 0.5 }}
                className="text-3xl text-green-400"
            >
                ≈
            </motion.div>
            {/* t（尾实体）：左右抖动动画 */}
            <motion.div
                animate={{ x: [0, -20, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-16 h-16 bg-green-500 rounded-xl flex items-center justify-center text-white font-bold shadow-lg"
            >
                t
            </motion.div>
        </div>
        <div className="text-white/60 text-sm">
            <p>头实体 + 关系 ≈ 尾实体</p>
            <p className="mt-1 text-xs">四君子汤 + 适合 ≈ 气虚质</p>
        </div>
    </div>
);

/**
 * 步骤 2 可视化：向量嵌入
 * 展示两个实体被转换成数值向量的条形图形式
 */
const VectorVisualization = () => (
    <div className="text-center space-y-4">
        <div className="flex flex-col gap-3">
            {[
                { label: '四君子汤', values: [0.8, 0.2, 0.9, 0.3, 0.7] },
                { label: '气虚质', values: [0.7, 0.3, 0.8, 0.4, 0.6] },
            ].map((item, i) => (
                <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.3 }}
                    className="bg-white/10 rounded-xl p-3"
                >
                    <span className="text-white text-sm font-medium">{item.label}</span>
                    {/* 向量条形图：每列高度代表一个维度的值 */}
                    <div className="flex gap-1 mt-2">
                        {item.values.map((v, j) => (
                            <motion.div
                                key={j}
                                initial={{ height: 0 }}
                                animate={{ height: v * 40 }}
                                transition={{ delay: i * 0.3 + j * 0.1 }}
                                className={`flex-1 ${i === 0 ? 'bg-blue-400' : 'bg-green-400'} rounded`}
                            />
                        ))}
                    </div>
                </motion.div>
            ))}
        </div>
        <p className="text-white/60 text-sm">每个实体都被转化为一组数字（向量）</p>
    </div>
);

/**
 * 步骤 3 可视化：用户健康画像
 * 展示用户的体质和症状标签
 */
const ProfileVisualization = () => (
    <div className="text-center space-y-4">
        <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-24 h-24 mx-auto bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center shadow-xl"
        >
            <Users className="text-white" size={40} />
        </motion.div>
        {/* 体质和症状标签 */}
        <div className="space-y-2">
            {['气虚质', '乏力', '气短'].map((item, i) => (
                <motion.div
                    key={item}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.2 }}
                    className="inline-block mx-1 px-3 py-1 bg-white/20 rounded-full text-white text-sm"
                >
                    {item}
                </motion.div>
            ))}
        </div>
        <p className="text-white/60 text-sm">您的健康画像已生成</p>
    </div>
);

/**
 * 步骤 4 可视化：匹配度计算
 * 动画展示用户画像与方剂向量相似度匹配
 */
const MatchingVisualization = () => (
    <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-8">
            {/* 用户节点 */}
            <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="w-16 h-16 bg-cyan-500 rounded-full flex items-center justify-center text-white shadow-lg mx-auto"
            >
                您
            </motion.div>
            {/* 相似度进度条动画 */}
            <motion.div
                animate={{ width: [50, 100, 50] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="h-1 bg-gradient-to-r from-cyan-400 to-amber-400 rounded"
            />
            {/* 方剂节点 */}
            <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
                className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center text-white shadow-lg mx-auto"
            >
                方剂
            </motion.div>
        </div>
        {/* 匹配度数字 */}
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="text-2xl font-bold text-green-400"
        >
            匹配度: 95%
        </motion.div>
        <p className="text-white/60 text-sm">计算您与每个方剂的相似度</p>
    </div>
);

/**
 * 步骤 5 可视化：推荐结果
 * 展示最终推荐的 Top 3 方剂及匹配度
 */
const ResultVisualization = () => (
    <div className="text-center space-y-4">
        {/* 庆祝 emoji */}
        <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-5xl"
        >
            🎉
        </motion.div>
        {/* Top 3 方剂列表 */}
        <div className="space-y-2">
            {[
                { name: '四君子汤', score: 95 },
                { name: '补中益气汤', score: 88 },
                { name: '参苓白术散', score: 82 },
            ].map((item, i) => (
                <motion.div
                    key={item.name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.2 }}
                    className="flex items-center justify-between bg-white/10 rounded-xl px-4 py-2"
                >
                    <span className="text-white font-medium">{item.name}</span>
                    <span className="text-green-400 font-bold">{item.score}%</span>
                </motion.div>
            ))}
        </div>
        <p className="text-white/60 text-sm">个性化推荐结果</p>
    </div>
);

export default AlgorithmDemo;
