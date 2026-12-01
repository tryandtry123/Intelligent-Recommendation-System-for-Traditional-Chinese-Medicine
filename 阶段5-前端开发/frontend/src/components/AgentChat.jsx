import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Sparkles, RotateCcw, X, Send, ArrowUpRight, MapPin, ShieldCheck, ArrowRight, Compass
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import './AgentChat.css';

/**
 * 页面上下文元数据：用于高对比导览卡片、动态提示重点词与页面级引导
 */
const PAGE_CONTEXT_META = {
    '/': {
        title: '首页体验舱',
        lead: '不知从哪逛起？',
        highlight: '点我直接带路',
        tags: ['问症状', 'AI望舌', '查方药'],
        tip: '您可以问我“网站有什么功能”，或直接说症状如“失眠、乏力”，我来匹配方案并带路。',
        suggestions: ['网站有什么功能', '我最近失眠多梦', '四君子汤是什么', '人参有什么功效']
    },
    '/tongue': {
        title: 'AI 望舌辨证馆',
        lead: '舌象不确定？',
        highlight: '点我解读配名方',
        tags: ['解舌苔', '辨体质', '匹配方膳'],
        tip: '上传或选完舌象样本后，有疑问可随时问我体质特点、方剂禁忌或下一步怎么走。',
        suggestions: ['当前页面怎么用', '黄腻苔是什么体质', '白虎汤是什么', '带我去智能体质辨证']
    },
    '/knowledge-graph': {
        title: '知识图谱漫游',
        lead: '想查哪味药？',
        highlight: '点我秒定位图谱',
        tags: ['方药关系', '归经', '主治网'],
        tip: '告诉我方剂或中药名（如“逍遥散”“黄芪”），我可直接帮您在图谱中心定位它！',
        suggestions: ['当前页面怎么用', '四君子汤是什么', '含人参的方剂有哪些', '带我去经典方剂库']
    },
    '/recommend': {
        title: '智能体质辨证',
        lead: '拿不准症状？',
        highlight: '点我梳理并预填',
        tags: ['辨体质', '筛禁忌', '开参考方'],
        tip: '提交前记得填写孕期/过敏/慢病禁忌档案；如需快速检索方剂也可以直接问我。',
        suggestions: ['当前页面怎么用', '九种体质有什么区别', '气虚质怎么调理', '带我去名医预问诊']
    },
    '/doctors': {
        title: '名医 AI 预问诊',
        lead: '预约想写主诉？',
        highlight: '点我先帮您梳理',
        tags: ['梳主诉', '选科室', '约名医'],
        tip: '可以先问我症状对应参考方向，再挑选擅长该体质的医师进行线上预问诊或下单预约。',
        suggestions: ['当前页面怎么用', '我最近胃胀乏力', '带我去我的问诊订单', '带我去AI望舌辨证']
    },
    '/herbs': {
        title: '本草百科',
        lead: '想查药性配伍？',
        highlight: '点我直查含它的方',
        tags: ['性味归经', '查功效', '看图谱'],
        tip: '输入任意药材名即可查看性味归经、主治禁忌，还能直接查含有它的经典方剂。',
        suggestions: ['当前页面怎么用', '含黄芪的方剂有哪些', '当归有什么功效', '带我去知识图谱漫游']
    },
    '/prescriptions': {
        title: '经典方剂库',
        lead: '看方解与禁忌？',
        highlight: '点我图谱看君臣佐使',
        tags: ['查组成', '辨主治', '跳图谱'],
        tip: '问我任何经典名方，我会整理君臣佐使并附上一键跳转知识图谱的快捷入口。',
        suggestions: ['当前页面怎么用', '逍遥散是什么', '六味地黄丸是什么', '带我去知识图谱漫游']
    },
    '/recipes': {
        title: '药膳食疗馆',
        lead: '吃什么汤饮好？',
        highlight: '报体质我来精准挑',
        tags: ['看食疗', '按体质选', '配节气'],
        tip: '告诉我您的体质或当前季节症状，我直接为您挑出最契合的居家药膳并跳转筛查。',
        suggestions: ['当前页面怎么用', '气虚质适合什么药膳', '当季养生建议', '带我去节气养生馆']
    },
    '/report': {
        title: '个人调养卷轴',
        lead: '想保存长图或PDF？',
        highlight: '选体质与红线即刻生成',
        tags: ['保存长图', '导出PDF', '红线提示'],
        tip: '报告已汇总体质分布、舌象与食疗穴位；支持随时切换体质及安全红线标签预览并一键导出。',
        suggestions: ['当前页面怎么用', '带我去AI望舌辨证', '带我去智能体质辨证', '带我去名医预问诊']
    }
};

const QUICK_MODE_ACTIONS = [
    { label: '全站怎么用', icon: '🧭', query: '网站有什么功能' },
    { label: '本页指南', icon: '📍', query: '当前页面怎么用' },
    { label: '症状找调理', icon: '🩹', query: '帮我分析症状' },
    { label: '导出卷轴', icon: '📜', query: '带我去个人调养卷轴' },
    { label: '查中药', icon: '🌿', query: '中药材有哪些' },
    { label: '查方剂', icon: '💊', query: '经典方剂有哪些' },
    { label: '挑药膳', icon: '🍲', query: '药膳推荐' }
];

const DEFAULT_WELCOME_NAVIGATIONS = [
    {
        route: '/tongue',
        name: 'AI 望舌辨证馆',
        icon: '👅',
        description: '传舌照或选样本，3 秒评估脏腑与体质'
    },
    {
        route: '/recommend',
        name: '智能体质辨证',
        icon: '☯️',
        description: '国标体质测评 + 人群安全禁忌拦截开方'
    },
    {
        route: '/knowledge-graph',
        name: '知识图谱漫游',
        icon: '🕸️',
        description: '点击探索 1400+ 中医方药症立体关系网'
    },
    {
        route: '/doctors',
        name: '名医 AI 预问诊',
        icon: '🩺',
        description: '整理主诉病历后匹配坐诊名医在线预约'
    }
];

const NUDGE_DISMISS_KEY = 'tcm_agent_nudge_dismissed_v3';

const YinYangSeal = ({ size = 24, className = '' }) => (
    <img
        src="/images/taiji.png"
        alt="岐黄 AI 太极向导"
        style={{ width: size, height: size }}
        className={className}
    />
);

const AgentChat = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    const [isOpen, setIsOpen] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [lastEntity, setLastEntity] = useState(null);
    const [nudgeDismissed, setNudgeDismissed] = useState(() => {
        try {
            return sessionStorage.getItem(NUDGE_DISMISS_KEY) === '1';
        } catch {
            return false;
        }
    });

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    const currentPageMeta = useMemo(() => {
        return PAGE_CONTEXT_META[location.pathname] || {
            title: '智荐岐黄系统',
            lead: '站内功能不会用？',
            highlight: '点我答疑并直达页面',
            tags: ['导览', '查症状', '查方药'],
            tip: '直接问我功能位置、症状调理方向或药材/方剂信息，我都能为您解答并附上直达入口。',
            suggestions: ['网站有什么功能', '当前页面怎么用', '我最近头痛失眠', '人参有什么功效']
        };
    }, [location.pathname]);

    const buildWelcomeMessage = useCallback(() => {
        const greetingPrefix = user?.username
            ? `您好，**${user.username}**${user.constitution ? `（档案体质：**${user.constitution}**）` : ''}！`
            : '您好！';

        return {
            id: `welcome-${Date.now()}`,
            role: 'bot',
            content:
                `${greetingPrefix}我是您的 **岐黄 AI 向导** 🧭（站内导览 + 智能问诊助手）。\n\n` +
                `📍 **当前位于【${currentPageMeta.title}】**\n${currentPageMeta.tip}\n\n` +
                '👇 **您可以直接问我问题，或点下方卡片快速直达功能：**',
            navigations: DEFAULT_WELCOME_NAVIGATIONS,
            suggestions: currentPageMeta.suggestions,
            timestamp: new Date().toISOString()
        };
    }, [currentPageMeta, user]);

    useEffect(() => {
        if (!isOpen) return;
        setMessages((prev) => {
            if (prev.length === 0 || (prev.length === 1 && String(prev[0].id).startsWith('welcome-'))) {
                return [buildWelcomeMessage()];
            }
            return prev;
        });
    }, [isOpen, buildWelcomeMessage]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    useEffect(() => {
        if (isOpen) {
            const id = setTimeout(() => inputRef.current?.focus(), 320);
            return () => clearTimeout(id);
        }
        return undefined;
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
        }, 220);
    };

    const handleResetChat = () => {
        setLastEntity(null);
        setMessages([buildWelcomeMessage()]);
    };

    const handleDismissNudge = (e) => {
        e.stopPropagation();
        setNudgeDismissed(true);
        try {
            sessionStorage.setItem(NUDGE_DISMISS_KEY, '1');
        } catch {
            // ignore storage errors
        }
    };

    const sendMessage = useCallback(async (text) => {
        const msg = (typeof text === 'string' ? text : input).trim();
        if (!msg || isLoading) return;

        const userMsg = {
            id: Date.now(),
            role: 'user',
            content: msg,
            timestamp: new Date().toISOString()
        };
        setMessages((prev) => [...prev, userMsg]);
        if (typeof text !== 'string') {
            setInput('');
        }
        setIsLoading(true);

        try {
            const res = await api.post('/agent/chat', {
                message: msg,
                context: {
                    currentPath: location.pathname,
                    lastEntity
                }
            });
            const data = res.data?.data;

            if (data) {
                if (data.entity) {
                    setLastEntity(data.entity);
                }

                const botMsg = {
                    id: Date.now() + 1,
                    role: 'bot',
                    content: data.content || '抱歉，我暂时无法整理回答，请换一种问法试试。',
                    suggestions: data.suggestions || [],
                    navigations: data.navigations || [],
                    type: data.type,
                    timestamp: data.timestamp
                };
                setMessages((prev) => [...prev, botMsg]);
            }
        } catch (error) {
            console.error('[AgentChat] 请求失败:', error);
            const errorMsg = {
                id: Date.now() + 1,
                role: 'bot',
                content: '抱歉，AI 向导服务连接暂时波动。您也可以直接点击下方常用入口前往体验：',
                navigations: DEFAULT_WELCOME_NAVIGATIONS.slice(0, 2),
                suggestions: ['网站有什么功能', '我最近失眠多梦'],
                timestamp: new Date().toISOString()
            };
            setMessages((prev) => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    }, [input, isLoading, location.pathname, lastEntity]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const handleNavigationClick = (route) => {
        setIsClosing(true);
        setTimeout(() => {
            setIsOpen(false);
            setIsClosing(false);
            navigate(route);
        }, 220);
    };

    const renderContent = (text) => {
        if (!text) return null;
        const lines = text.split('\n');
        return lines.map((line, i) => {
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

    if (!isOpen) {
        return (
            <div className="agent-fab-wrapper">
                {/* 左侧高对比醒目引导牌（不遮挡太极动态图标，突出重点功能） */}
                {!nudgeDismissed && (
                    <div
                        className="agent-guide-callout"
                        onClick={handleOpen}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleOpen();
                        }}
                    >
                        <div className="agent-callout-top">
                            <span className="agent-callout-pill">
                                <Sparkles className="w-3.5 h-3.5" />
                                站内 AI 向导
                            </span>
                            <button
                                type="button"
                                className="agent-callout-close"
                                onClick={handleDismissNudge}
                                aria-label="收起引导提示"
                                title="收起提示"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        <div className="agent-callout-headline">
                            <span>{currentPageMeta.lead}</span>
                            <span className="agent-callout-focus">{currentPageMeta.highlight}</span>
                        </div>

                        <div className="agent-callout-tags">
                            {currentPageMeta.tags.map((tag) => (
                                <span key={tag} className="agent-callout-tag">{tag}</span>
                            ))}
                        </div>

                        <div className="agent-callout-cta">
                            <span>点击开启智能带路</span>
                            <ArrowRight className="w-4 h-4 agent-callout-arrow" />
                        </div>
                    </div>
                )}

                {/* 右侧标志性动态悬浮太极图标 + 高对比醒目 AI 向导铭牌 */}
                <div className="agent-orb-column">
                    <button
                        type="button"
                        className="agent-fab"
                        onClick={handleOpen}
                        title="点击唤醒岐黄 AI 向导（问症状 · 查方药 · 站内导览）"
                        aria-label="打开岐黄 AI 向导"
                    >
                        <span className="agent-fab-halo" />
                        <YinYangSeal size={66} className="agent-yinyang-spin" />
                        <span className="agent-orb-ai-chip">
                            <span className="agent-online-dot" />
                            AI Agent
                        </span>
                    </button>

                    <button
                        type="button"
                        className="agent-fab-badge-label"
                        onClick={handleOpen}
                    >
                        <strong>AI 向导</strong>
                        <span>点我带路</span>
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`agent-panel ${isClosing ? 'closing' : ''}`}>
            {/* 顶部深松绿金边控制头 */}
            <div className="agent-header">
                <div className="agent-header-left">
                    <div className="agent-avatar">
                        <YinYangSeal size={30} className="agent-header-seal" />
                    </div>
                    <div className="agent-header-info">
                        <div className="agent-header-title-row">
                            <h3>岐黄 AI 向导</h3>
                            <span className="agent-header-badge">
                                <Sparkles className="w-3 h-3" />
                                导览 · 问诊 Agent
                            </span>
                        </div>
                        <p className="agent-header-ctx">
                            <MapPin className="w-3.5 h-3.5 inline mr-1" />
                            当前：{currentPageMeta.title}
                            {user?.constitution && (
                                <span className="ml-2 inline-flex items-center gap-0.5 text-[#FCD34D] font-bold">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    {user.constitution}
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                <div className="agent-header-actions">
                    <button
                        type="button"
                        className="agent-icon-btn"
                        onClick={handleResetChat}
                        title="回到欢迎引导（清空当前会话）"
                        aria-label="重置对话"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        className="agent-icon-btn"
                        onClick={handleClose}
                        title="收起向导面板"
                        aria-label="关闭"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* 常驻场景快捷向导条 */}
            <div className="agent-quick-bar">
                {QUICK_MODE_ACTIONS.map((item) => (
                    <button
                        key={item.label}
                        type="button"
                        className="agent-quick-pill"
                        disabled={isLoading}
                        onClick={() => sendMessage(item.query)}
                    >
                        <span>{item.icon}</span>
                        <span>{item.label}</span>
                    </button>
                ))}
            </div>

            {/* 宣纸底会话消息区 */}
            <div className="agent-messages">
                {messages.map((msg) => (
                    <div key={msg.id} className={`agent-msg ${msg.role}`}>
                        <div className="agent-msg-avatar">
                            {msg.role === 'bot' ? <Compass className="w-4 h-4 text-[#234F2D]" /> : '我'}
                        </div>
                        <div className="agent-msg-body">
                            <div className="agent-msg-bubble">
                                {renderContent(msg.content)}
                            </div>

                            {/* 直达功能卡片 */}
                            {msg.role === 'bot' && msg.navigations && msg.navigations.length > 0 && (
                                <div className="agent-nav-cards">
                                    {msg.navigations.map((nav, i) => (
                                        <button
                                            key={`${nav.route}-${i}`}
                                            type="button"
                                            className="agent-nav-card"
                                            onClick={() => handleNavigationClick(nav.route)}
                                            title={nav.description}
                                        >
                                            <span className="agent-nav-icon">{nav.icon}</span>
                                            <span className="agent-nav-info">
                                                <span className="agent-nav-name">
                                                    {nav.name}
                                                    {nav.needLogin && <span className="agent-nav-lock">需登录</span>}
                                                </span>
                                                {nav.description && (
                                                    <span className="agent-nav-desc">{nav.description}</span>
                                                )}
                                            </span>
                                            <ArrowUpRight className="w-4 h-4 agent-nav-arrow" />
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* 上下文追问建议 */}
                            {msg.role === 'bot' && msg.suggestions && msg.suggestions.length > 0 && (
                                <div className="agent-suggestions">
                                    {msg.suggestions.map((s, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            className="agent-suggestion-btn"
                                            onClick={() => sendMessage(s)}
                                            disabled={isLoading}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div className="agent-msg bot">
                        <div className="agent-msg-avatar">
                            <Compass className="w-4 h-4 text-[#234F2D]" />
                        </div>
                        <div className="agent-msg-body">
                            <div className="agent-msg-bubble">
                                <div className="agent-typing">
                                    <div className="agent-typing-dot" />
                                    <div className="agent-typing-dot" />
                                    <div className="agent-typing-dot" />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* 底部输入栏 */}
            <div className="agent-input-area">
                <input
                    ref={inputRef}
                    className="agent-input"
                    type="text"
                    placeholder="问症状、查药方，或说想找什么功能..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isLoading}
                    maxLength={500}
                />
                <button
                    type="button"
                    className="agent-send-btn"
                    onClick={() => sendMessage()}
                    disabled={!input.trim() || isLoading}
                    title="发送"
                    aria-label="发送消息"
                >
                    <Send className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

export default AgentChat;
