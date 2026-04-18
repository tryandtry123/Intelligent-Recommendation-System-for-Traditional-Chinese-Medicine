import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './AgentChat.css';

/**
 * AgentChat - 中医药智能助手悬浮对话组件
 *
 * 功能说明：
 * - 在页面右下角提供悬浮入口按钮，点击后展开聊天面板
 * - 支持用户输入问题并调用后端智能助手接口获取回复
 * - 支持快捷建议按钮，点击可一键发送预设问题
 * - 支持简单 Markdown 渲染（加粗 + 换行）提升消息可读性
 * - 支持加载中打字指示器、异常兜底回复与平滑滚动体验
 *
 * 数据流：
 * 1. 打开面板时注入欢迎消息（仅首次）
 * 2. 用户输入后调用 /agent/chat 并追加 user 消息
 * 3. 接口返回后追加 bot 消息与 suggestions
 * 4. 每次消息变化自动滚动到底部
 * 5. 关闭面板时播放 closing 动画，再卸载面板 DOM
 *
 * 依赖：
 * - api: 来自 ../services/api，用于调用智能助手接口
 * - AgentChat.css: 组件视觉样式与动画
 */

/**
 * 阴阳太极图标组件。
 *
 * @param {{ size?: number, className?: string }} props 图标尺寸与样式类
 * @returns {JSX.Element}
 */
const YinYangIcon = ({ size = 28, className = '' }) => (
    <img
        src="/images/taiji.png"
        alt="太极"
        style={{ width: size, height: size }}
        className={className}
    />
);

/**
 * 智能助手主组件。
 */
const AgentChat = () => {
    /**
     * 组件核心状态
     * - isOpen: 面板是否打开
     * - isClosing: 是否处于关闭动画阶段
     * - messages: 当前会话消息列表
     * - input: 输入框内容
     * - isLoading: 是否正在等待机器人回复
     */
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // 初始欢迎消息（首次打开面板时注入）
    const welcomeMessage = {
        id: 'welcome',
        role: 'bot',
        content: '您好！我是您的**中医药智能助手** 🌿\n\n有什么我可以帮您的吗？您可以：\n\n• 描述症状，我为您推荐方剂\n• 查询中药材或方剂信息\n• 了解体质类型和调理建议\n• 获取当季养生建议\n\n🗺️ 不知道网站怎么用？说出您想做的，我带您去！',
        suggestions: ['我最近头痛失眠', '人参有什么功效', '气虚怎么调理', '网站有什么功能'],
        timestamp: new Date().toISOString()
    };

    /**
     * 副作用：面板首次打开时初始化欢迎消息。
     */
    useEffect(() => {
        if (isOpen && messages.length === 0) {
            setMessages([welcomeMessage]);
        }
    }, [isOpen]);

    /**
     * 副作用：消息列表变化时自动滚动到底部。
     */
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    /**
     * 副作用：面板打开后延迟聚焦输入框。
     * 延时用于等待打开动画结束，避免焦点跳动。
     */
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 350);
        }
    }, [isOpen]);

    /**
     * 打开聊天面板。
     */
    const handleOpen = () => {
        setIsOpen(true);
        setIsClosing(false);
    };

    /**
     * 关闭聊天面板。
     * 先触发 closing 动画，再真正卸载面板。
     */
    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            setIsOpen(false);
            setIsClosing(false);
        }, 250);
    };

    /**
     * 发送消息并获取机器人回复。
     *
     * @param {string} [text] 可选文本（用于快捷建议点击发送）
     */
    const sendMessage = useCallback(async (text) => {
        const msg = text?.trim() || input.trim();
        if (!msg || isLoading) return;

        // 1. 先写入用户消息，形成即时反馈
        const userMsg = {
            id: Date.now(),
            role: 'user',
            content: msg,
            timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const res = await api.post('/agent/chat', { message: msg });
            const data = res.data?.data;

            if (data) {
                // 2. 追加机器人消息（支持 suggestions）
                const formattedContent = data.content || '抱歉，我暂时无法回答这个问题。';

                const botMsg = {
                    id: Date.now() + 1,
                    role: 'bot',
                    content: formattedContent,
                    suggestions: data.suggestions || [],
                    navigations: data.navigations || [],
                    type: data.type,
                    timestamp: data.timestamp
                };
                setMessages(prev => [...prev, botMsg]);
            }
        } catch (error) {
            // 3. 异常兜底：返回统一错误提示
            console.error('[AgentChat] 请求失败:', error);
            const errorMsg = {
                id: Date.now() + 1,
                role: 'bot',
                content: '抱歉，网络连接出现问题。请稍后再试。',
                suggestions: ['重试'],
                timestamp: new Date().toISOString()
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    }, [input, isLoading]);

    /**
     * 键盘发送快捷键：
     * - Enter: 发送
     * - Shift + Enter: 保留换行（当前输入框为单行，保持默认行为）
     *
     * @param {React.KeyboardEvent<HTMLInputElement>} e 键盘事件
     */
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    /**
     * 点击快捷建议后直接发送该建议文本。
     *
     * @param {string} text 快捷建议内容
     */
    const handleSuggestionClick = (text) => {
        sendMessage(text);
    };

    /**
     * 导航按钮点击处理器：
     * 关闭聊天面板并跳转到目标页面。
     *
     * @param {string} route 目标路由路径
     */
    const handleNavigationClick = (route) => {
        // 先关闭聊天面板，再跳转
        setIsClosing(true);
        setTimeout(() => {
            setIsOpen(false);
            setIsClosing(false);
            navigate(route);
        }, 250);
    };

    /**
     * 轻量文本渲染器：支持加粗与换行。
     *
     * 支持规则：
     * - **text** => <strong>text</strong>
     * - \n => <br />
     *
     * @param {string} text 原始消息文本
     * @returns {React.ReactNode}
     */
    const renderContent = (text) => {
        if (!text) return null;
        const lines = text.split('\n');
        return lines.map((line, i) => {
            // 处理加粗 **text**
            const parts = line.split(/(\*\*[^*]+\*\*)/g);
            const rendered = parts.map((part, j) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={j}>{part.slice(2, -2)}</strong>;
                }
                return part;
            });
            return (
                <React.Fragment key={i}>
                    {rendered}
                    {i < lines.length - 1 && <br />}
                </React.Fragment>
            );
        });
    };

    /**
     * 面板关闭态：
     * 仅渲染悬浮按钮入口，减少无效 DOM。
     */
    if (!isOpen) {
        return (
            <div className="agent-fab-wrapper">
                <button className="agent-fab" onClick={handleOpen} title="中医智能助手">
                    <YinYangIcon size={64} className="agent-yinyang-spin" />
                </button>
                <span className="agent-fab-label">中医助手</span>
            </div>
        );
    }

    return (
        <>
            {/* 聊天面板容器 */}
            <div className={`agent-panel ${isClosing ? 'closing' : ''}`}>
                {/* 面板头部：标题信息 + 关闭按钮 */}
                <div className="agent-header">
                    <div className="agent-header-left">
                        <div className="agent-avatar"><YinYangIcon size={24} /></div>
                        <div className="agent-header-info">
                            <h3>中医智能助手</h3>
                            <p>随时为您解答中医药问题</p>
                        </div>
                    </div>
                    <button className="agent-close-btn" onClick={handleClose}>✕</button>
                </div>

                {/* 消息列表：历史消息 + 建议按钮 + 打字状态 */}
                <div className="agent-messages">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`agent-msg ${msg.role}`}>
                            <div className="agent-msg-avatar">
                                {msg.role === 'bot' ? <YinYangIcon size={20} /> : '👤'}
                            </div>
                            <div>
                                <div className="agent-msg-bubble">
                                    {renderContent(msg.content)}
                                </div>
                                {/* 导航按钮卡片 */}
                                {msg.role === 'bot' && msg.navigations && msg.navigations.length > 0 && (
                                    <div className="agent-nav-cards">
                                        {msg.navigations.map((nav, i) => (
                                            <button
                                                key={i}
                                                className="agent-nav-btn"
                                                onClick={() => handleNavigationClick(nav.route)}
                                                title={nav.description}
                                            >
                                                <span className="agent-nav-icon">{nav.icon}</span>
                                                <span className="agent-nav-name">{nav.name}</span>
                                                {nav.needLogin && <span className="agent-nav-lock">🔒</span>}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {/* 快捷建议 */}
                                {msg.role === 'bot' && msg.suggestions && msg.suggestions.length > 0 && (
                                    <div className="agent-suggestions">
                                        {msg.suggestions.map((s, i) => (
                                            <button
                                                key={i}
                                                className="agent-suggestion-btn"
                                                onClick={() => handleSuggestionClick(s)}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}

                    {/* 打字指示器：请求中展示 */}
                    {isLoading && (
                        <div className="agent-msg bot">
                            <div className="agent-msg-avatar"><YinYangIcon size={20} /></div>
                            <div className="agent-msg-bubble">
                                <div className="agent-typing">
                                    <div className="agent-typing-dot" />
                                    <div className="agent-typing-dot" />
                                    <div className="agent-typing-dot" />
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* 输入区域：问题输入框 + 发送按钮 */}
                <div className="agent-input-area">
                    <input
                        ref={inputRef}
                        className="agent-input"
                        type="text"
                        placeholder="输入您的问题，如：头痛该怎么办"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={isLoading}
                        maxLength={500}
                    />
                    <button
                        className="agent-send-btn"
                        onClick={() => sendMessage()}
                        disabled={!input.trim() || isLoading}
                        title="发送"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="22" y1="2" x2="11" y2="13" />
                            <polygon points="22 2 15 22 11 13 2 9 22 2" />
                        </svg>
                    </button>
                </div>
            </div>
        </>
    );
};

export default AgentChat;
