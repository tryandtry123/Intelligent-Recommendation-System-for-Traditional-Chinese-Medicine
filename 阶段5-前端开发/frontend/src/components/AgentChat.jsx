import React, { useState, useRef, useEffect, useCallback } from 'react';
import api from '../services/api';
import './AgentChat.css';

/**
 * 中医药智能助手 — 悬浮对话组件
 * 功能：右下角悬浮按钮 → 点击弹出对话面板 → 自然语言交互
 */
// 阴阳太极 SVG 图标
const YinYangIcon = ({ size = 28, className = '' }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className}>
        {/* 外侧大圆底色（白色）及边框 */}
        <circle cx="50" cy="50" r="48" fill="white" stroke="#111" strokeWidth="2" />
        {/* 左半大圆（黑色） */}
        <path d="M50 2 A 48 48 0 0 0 50 98 Z" fill="#111" stroke="none" />
        {/* 底部中圆（黑色），形成下半部的太极头 */}
        <circle cx="50" cy="74" r="24" fill="#111" stroke="none" />
        {/* 顶部中圆（白色），形成上半部的太极头 */}
        <circle cx="50" cy="26" r="24" fill="white" stroke="none" />
        {/* 底部的白点 */}
        <circle cx="50" cy="74" r="8" fill="white" stroke="none" />
        {/* 顶部的黑点 */}
        <circle cx="50" cy="26" r="8" fill="#111" stroke="none" />
    </svg>
);

const AgentChat = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // 初始欢迎消息
    const welcomeMessage = {
        id: 'welcome',
        role: 'bot',
        content: '您好！我是您的**中医药智能助手** 🌿\n\n有什么我可以帮您的吗？您可以：\n\n• 描述症状，我为您推荐方剂\n• 查询中药材或方剂信息\n• 了解体质类型和调理建议\n• 获取当季养生建议',
        suggestions: ['我最近头痛失眠', '人参有什么功效', '气虚怎么调理', '当季养生建议'],
        timestamp: new Date().toISOString()
    };

    // 打开面板时初始化欢迎消息
    useEffect(() => {
        if (isOpen && messages.length === 0) {
            setMessages([welcomeMessage]);
        }
    }, [isOpen]);

    // 自动滚动到底部
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // 打开面板后聚焦输入框
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 350);
        }
    }, [isOpen]);

    const handleOpen = () => {
        setIsOpen(true);
        setIsClosing(false);
    };

    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            setIsOpen(false);
            setIsClosing(false);
        }, 250);
    };

    // 发送消息
    const sendMessage = useCallback(async (text) => {
        const msg = text?.trim() || input.trim();
        if (!msg || isLoading) return;

        // 添加用户消息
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
                // 渲染 markdown 加粗
                const formattedContent = data.content || '抱歉，我暂时无法回答这个问题。';

                const botMsg = {
                    id: Date.now() + 1,
                    role: 'bot',
                    content: formattedContent,
                    suggestions: data.suggestions || [],
                    type: data.type,
                    timestamp: data.timestamp
                };
                setMessages(prev => [...prev, botMsg]);
            }
        } catch (error) {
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

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const handleSuggestionClick = (text) => {
        sendMessage(text);
    };

    // 简单的 markdown 渲染（加粗 + 换行）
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

    // 不显示面板时只渲染悬浮按钮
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
            {/* 聊天面板 */}
            <div className={`agent-panel ${isClosing ? 'closing' : ''}`}>
                {/* 头部 */}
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

                {/* 消息列表 */}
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

                    {/* 打字指示器 */}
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

                {/* 输入区域 */}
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
