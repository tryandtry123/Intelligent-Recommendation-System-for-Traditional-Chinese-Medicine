import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Search, Network, ArrowLeft, Sparkles, BookOpen, Leaf,
    Stethoscope, Loader2, Compass
} from 'lucide-react';
import { graphAPI } from '../services/api';

const TYPE_META = {
    prescription: { label: '经典方剂', color: '#E6C79C', bg: 'bg-[#C49152]', text: 'text-[#17351D]' },
    herb: { label: '中药材', color: '#84A968', bg: 'bg-[#4E8C57]', text: 'text-white' },
    symptom: { label: '临床症状', color: '#F29F67', bg: 'bg-[#D97742]', text: 'text-white' },
    constitution: { label: '中医体质', color: '#58C4B0', bg: 'bg-[#2C8C7C]', text: 'text-white' },
    property: { label: '药性', color: '#B59DF0', bg: 'bg-[#7A62B8]', text: 'text-white' },
    meridian: { label: '归经', color: '#78B6F0', bg: 'bg-[#3C7BB8]', text: 'text-white' }
};

/**
 * KnowledgeGraph - 交互式中医药知识图谱探索器
 *
 * 功能说明：
 * - 将 TransE 知识图谱的三元组实体关系转化为可点击漫游的星轨径向图谱
 * - 支持关键词联想检索、热门节点一键切换、历史回退与右侧百科属性面板联动
 */
const KnowledgeGraph = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const urlNode = searchParams.get('node');

    const [graphData, setGraphData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [hoveredNode, setHoveredNode] = useState(null);
    const [historyStack, setHistoryStack] = useState([]);

    const fetchGraph = async (targetNode, pushHistory = false) => {
        try {
            setLoading(true);
            if (pushHistory && graphData?.center?.name && graphData.center.name !== targetNode) {
                setHistoryStack((prev) => [...prev.slice(-8), graphData.center.name]);
            }
            const res = await graphAPI.getSubgraph({ node: targetNode, limit: 16 });
            if (res.data.success) {
                setGraphData(res.data.data);
                setHoveredNode(null);
            }
        } catch (err) {
            console.error('加载知识图谱失败:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGraph(urlNode || '四君子汤', false);
    }, [urlNode]);

    useEffect(() => {
        const q = searchTerm.trim();
        if (!q) {
            setSearchResults([]);
            return;
        }
        const timer = setTimeout(async () => {
            try {
                const res = await graphAPI.getSubgraph({
                    node: graphData?.center?.name || '四君子汤',
                    q
                });
                if (res.data.success) {
                    setSearchResults(res.data.data.searchResults || []);
                }
            } catch (err) {
                console.error('图谱检索失败:', err);
            }
        }, 200);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // 计算径向坐标（800 x 520 画布，中心在 400, 260）
    const layout = useMemo(() => {
        if (!graphData) return { nodes: [], links: [] };

        const cx = 400;
        const cy = 260;
        const centerNode = graphData.nodes.find((n) => n.isCenter);
        const neighbors = graphData.nodes.filter((n) => !n.isCenter);
        const positionedMap = new Map();

        if (centerNode) {
            positionedMap.set(centerNode.id, { ...centerNode, x: cx, y: cy });
        }

        neighbors.forEach((node, idx) => {
            const angle = (2 * Math.PI * idx) / Math.max(neighbors.length, 1) - Math.PI / 2;
            const ringRadius = idx % 2 === 0 ? 185 : 220;
            const x = cx + Math.cos(angle) * (ringRadius * 1.18);
            const y = cy + Math.sin(angle) * (ringRadius * 0.88);
            positionedMap.set(node.id, { ...node, x, y, angle });
        });

        const links = graphData.links
            .map((link) => {
                const src = positionedMap.get(link.source);
                const tgt = positionedMap.get(link.target);
                if (!src || !tgt) return null;
                const mx = (src.x + tgt.x) / 2;
                const my = (src.y + tgt.y) / 2;
                return { ...link, src, tgt, mx, my };
            })
            .filter(Boolean);

        return {
            nodes: Array.from(positionedMap.values()),
            links
        };
    }, [graphData]);

    const groupedNeighbors = useMemo(() => {
        if (!graphData) return {};
        const groups = {};
        for (const link of graphData.links) {
            if (!groups[link.label]) groups[link.label] = [];
            if (!groups[link.label].includes(link.neighbor)) {
                groups[link.label].push(link.neighbor);
            }
        }
        return groups;
    }, [graphData]);

    const handleBack = () => {
        if (historyStack.length === 0) return;
        const prev = historyStack[historyStack.length - 1];
        setHistoryStack((s) => s.slice(0, -1));
        fetchGraph(prev, false);
    };

    const center = graphData?.center;
    const centerMeta = TYPE_META[center?.type] || TYPE_META.prescription;

    return (
        <div className="min-h-screen pb-20">
            {/* 顶部横幅 */}
            <div className="apothecary-header py-10 mb-8">
                <div className="container">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div>
                            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#234F2D]/10 text-[#234F2D] text-xs font-semibold tracking-widest uppercase mb-3 border border-[#C49152]/30">
                                <Network className="w-3.5 h-3.5 text-[#9B6C33]" />
                                TransE Knowledge Graph Explorer
                            </span>
                            <h1 className="text-3xl md:text-4xl font-bold text-[#234F2D]">中医药知识图谱探索器</h1>
                            <p className="text-[#5A655D] text-sm sm:text-base mt-1.5">
                                点击图谱中任意方剂、药材、症状、归经或体质节点，即可沿着知识脉络实时漫游探索
                            </p>
                        </div>

                        {graphData?.stats && (
                            <div className="grid grid-cols-3 gap-3 flex-shrink-0">
                                <div className="bg-white/90 px-4 py-2.5 rounded-2xl border border-[#234F2D]/10 text-center">
                                    <div className="text-xl font-bold font-serif text-[#234F2D]">{graphData.stats.totalEntities}</div>
                                    <div className="text-[11px] text-[#5A655D]">图谱实体</div>
                                </div>
                                <div className="bg-white/90 px-4 py-2.5 rounded-2xl border border-[#234F2D]/10 text-center">
                                    <div className="text-xl font-bold font-serif text-[#9B6C33]">{graphData.stats.totalTriplets}</div>
                                    <div className="text-[11px] text-[#5A655D]">关联三元组</div>
                                </div>
                                <div className="bg-white/90 px-4 py-2.5 rounded-2xl border border-[#234F2D]/10 text-center">
                                    <div className="text-xl font-bold font-serif text-[#234F2D]">{graphData.stats.prescriptions}</div>
                                    <div className="text-[11px] text-[#5A655D]">经典方剂</div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 搜索栏与热门节点 */}
                    <div className="mt-6 flex flex-col md:flex-row gap-4 items-stretch md:items-center">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A655D] w-4 h-4" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="搜索方剂、中药、症状或体质（如：人参、失眠）..."
                                className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-[#234F2D]/15 shadow-sm focus:ring-2 focus:ring-[#234F2D]/25 outline-none text-sm"
                            />
                            {searchResults.length > 0 && (
                                <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border border-[#234F2D]/15 z-30 overflow-hidden max-h-64 overflow-y-auto">
                                    {searchResults.map((item) => {
                                        const meta = TYPE_META[item.type] || TYPE_META.symptom;
                                        return (
                                            <button
                                                key={`${item.type}-${item.name}`}
                                                type="button"
                                                onClick={() => {
                                                    setSearchTerm('');
                                                    setSearchResults([]);
                                                    fetchGraph(item.name, true);
                                                }}
                                                className="w-full px-4 py-2.5 text-left hover:bg-[#FAF7F0] flex items-center justify-between text-sm border-b border-gray-50 last:border-0"
                                            >
                                                <span className="font-medium text-[#1B241E]">{item.name}</span>
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full ${meta.bg} ${meta.text}`}>
                                                    {meta.label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-1.5 items-center">
                            <span className="text-xs text-[#5A655D] mr-1">热门节点:</span>
                            {graphData?.hotNodes?.map((node) => (
                                <button
                                    key={node.name}
                                    type="button"
                                    onClick={() => fetchGraph(node.name, true)}
                                    className={`px-3 py-1 rounded-full text-xs border transition ${
                                        center?.name === node.name
                                            ? 'bg-[#234F2D] text-white border-[#234F2D] font-semibold'
                                            : 'bg-white text-[#5A655D] border-[#234F2D]/15 hover:border-[#234F2D]/40'
                                    }`}
                                >
                                    {node.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* 图谱主画布 + 右侧百科信息面板 */}
            <div className="container">
                <div className="grid lg:grid-cols-12 gap-6">
                    {/* 径向 SVG 交互画布 */}
                    <div className="lg:col-span-8 relative rounded-3xl bg-gradient-to-br from-[#102416] via-[#183621] to-[#122618] border border-[#C49152]/30 shadow-2xl overflow-hidden min-h-[520px]">
                        {/* 顶部画布控制条与图例 */}
                        <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                            <div className="flex flex-wrap gap-2 bg-black/35 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 pointer-events-auto">
                                {Object.entries(TYPE_META).map(([key, meta]) => (
                                    <span key={key} className="flex items-center gap-1.5 text-[11px] text-white/85">
                                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                                        {meta.label}
                                    </span>
                                ))}
                            </div>
                            {historyStack.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleBack}
                                    className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs flex items-center gap-1 backdrop-blur-md border border-white/20 transition"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                    返回：{historyStack[historyStack.length - 1]}
                                </button>
                            )}
                        </div>

                        {loading && (
                            <div className="absolute inset-0 z-30 bg-black/30 backdrop-blur-[2px] flex items-center justify-center">
                                <Loader2 className="w-9 h-9 animate-spin text-[#E6C79C]" />
                            </div>
                        )}

                        <svg viewBox="0 0 800 520" className="w-full h-[520px] select-none">
                            {/* 装饰星轨坐标圆 */}
                            <circle cx="400" cy="260" r="135" fill="none" stroke="rgba(230,199,156,0.10)" strokeDasharray="4 6" />
                            <circle cx="400" cy="260" r="215" fill="none" stroke="rgba(132,169,104,0.12)" strokeDasharray="3 6" />

                            {/* 关系连线 */}
                            {layout.links.map((link, idx) => {
                                const isHighlighted = !hoveredNode || hoveredNode === link.neighbor || hoveredNode === center?.name;
                                return (
                                    <g key={`${link.source}-${link.relation}-${link.target}-${idx}`} opacity={isHighlighted ? 1 : 0.22}>
                                        <line
                                            x1={link.src.x}
                                            y1={link.src.y}
                                            x2={link.tgt.x}
                                            y2={link.tgt.y}
                                            stroke={hoveredNode === link.neighbor ? '#E6C79C' : 'rgba(255,255,255,0.26)'}
                                            strokeWidth={hoveredNode === link.neighbor ? 2.4 : 1.3}
                                        />
                                        <rect
                                            x={link.mx - 26}
                                            y={link.my - 9}
                                            width="52"
                                            height="18"
                                            rx="9"
                                            fill="rgba(16, 36, 22, 0.88)"
                                            stroke="rgba(230, 199, 156, 0.25)"
                                            strokeWidth="0.8"
                                        />
                                        <text
                                            x={link.mx}
                                            y={link.my + 3.5}
                                            textAnchor="middle"
                                            fontSize="9.5"
                                            fill="#E6C79C"
                                        >
                                            {link.label}
                                        </text>
                                    </g>
                                );
                            })}

                            {/* 节点 */}
                            {layout.nodes.map((node) => {
                                const meta = TYPE_META[node.type] || TYPE_META.symptom;
                                const isCenter = node.isCenter;
                                const isDimmed = hoveredNode && !isCenter && hoveredNode !== node.id;

                                return (
                                    <g
                                        key={node.id}
                                        transform={`translate(${node.x}, ${node.y})`}
                                        opacity={isDimmed ? 0.35 : 1}
                                        className={isCenter ? '' : 'cursor-pointer'}
                                        onMouseEnter={() => setHoveredNode(node.id)}
                                        onMouseLeave={() => setHoveredNode(null)}
                                        onClick={() => {
                                            if (!isCenter) fetchGraph(node.name, true);
                                        }}
                                    >
                                        {isCenter && (
                                            <circle r="46" fill={meta.color} opacity="0.16" />
                                        )}
                                        <circle
                                            r={isCenter ? 36 : 23}
                                            fill={meta.color}
                                            stroke={isCenter ? '#FFFFFF' : 'rgba(255,255,255,0.55)'}
                                            strokeWidth={isCenter ? 3 : 1.5}
                                        />
                                        <text
                                            y={isCenter ? 4 : 37}
                                            textAnchor="middle"
                                            fontSize={isCenter ? 13 : 11.5}
                                            fontWeight="700"
                                            fill={isCenter ? '#17351D' : '#FAF7F0'}
                                        >
                                            {node.name.length > 7 ? `${node.name.slice(0, 7)}…` : node.name}
                                        </text>
                                        {!isCenter && (
                                            <text
                                                y="3.5"
                                                textAnchor="middle"
                                                fontSize="9"
                                                fontWeight="700"
                                                fill="#17351D"
                                            >
                                                {meta.label.slice(0, 2)}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>
                    </div>

                    {/* 右侧实体属性与漫游详情面板 */}
                    <div className="lg:col-span-4 space-y-5">
                        {graphData && (
                            <motion.div
                                key={center?.name}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="glass-card p-6 space-y-5"
                            >
                                <div className="flex items-start justify-between gap-2 pb-4 border-b border-gray-100">
                                    <div>
                                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mb-2 ${centerMeta.bg} ${centerMeta.text}`}>
                                            {centerMeta.label}
                                        </span>
                                        <h2 className="text-2xl font-bold text-[#234F2D]">{center?.name}</h2>
                                        <p className="text-xs text-[#5A655D] mt-1">
                                            知识图谱共关联 {center?.totalRelations} 条三元组关系
                                        </p>
                                    </div>
                                    <Compass className="w-6 h-6 text-[#C49152] flex-shrink-0" />
                                </div>

                                {/* 数据库详情（当中心节点是方剂或药材时） */}
                                {graphData.details && (
                                    <div className="bg-[#FAF7F0] rounded-2xl p-4 border border-[#234F2D]/10 space-y-2 text-xs">
                                        {graphData.details.functions && (
                                            <div>
                                                <span className="font-bold text-[#234F2D]">功效：</span>
                                                <span className="text-[#1B241E]">{graphData.details.functions}</span>
                                            </div>
                                        )}
                                        {graphData.details.properties && (
                                            <div>
                                                <span className="font-bold text-[#234F2D]">药性：</span>
                                                <span className="text-[#1B241E]">{graphData.details.properties}</span>
                                            </div>
                                        )}
                                        {graphData.details.source && (
                                            <div>
                                                <span className="font-bold text-[#234F2D]">出处：</span>
                                                <span className="text-[#5A655D]">{graphData.details.source}</span>
                                            </div>
                                        )}
                                        {graphData.details.cautions && (
                                            <div className="text-rose-700">
                                                <span className="font-bold">禁忌：</span>
                                                <span>{graphData.details.cautions}</span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* 按关系分组的可点击邻居列表 */}
                                <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                                    {Object.entries(groupedNeighbors).map(([relLabel, list]) => (
                                        <div key={relLabel}>
                                            <div className="text-xs font-semibold text-[#9B6C33] mb-1.5">{relLabel}</div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {list.map((name) => (
                                                    <button
                                                        key={name}
                                                        type="button"
                                                        onClick={() => fetchGraph(name, true)}
                                                        className="px-2.5 py-1 rounded-lg bg-white border border-[#234F2D]/15 hover:border-[#234F2D] hover:bg-[#234F2D] hover:text-white text-xs text-[#1B241E] transition"
                                                    >
                                                        {name}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* 联动跳转按钮 */}
                                <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                                    {center?.type === 'constitution' && (
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/recommend?constitution=${encodeURIComponent(center.name)}`)}
                                            className="flex-1 py-2.5 px-3 bg-[#234F2D] text-white rounded-xl text-xs font-bold hover:bg-[#3E7249] transition flex items-center justify-center gap-1.5"
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            以此体质智能推荐
                                        </button>
                                    )}
                                    {center?.type === 'symptom' && (
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/recommend?symptoms=${encodeURIComponent(center.name)}`)}
                                            className="flex-1 py-2.5 px-3 bg-[#234F2D] text-white rounded-xl text-xs font-bold hover:bg-[#3E7249] transition flex items-center justify-center gap-1.5"
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            以此症状智能辨证
                                        </button>
                                    )}
                                    {center?.type === 'prescription' && (
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/prescriptions?search=${encodeURIComponent(center.name)}`)}
                                            className="flex-1 py-2.5 px-3 bg-[#234F2D] text-white rounded-xl text-xs font-bold hover:bg-[#3E7249] transition flex items-center justify-center gap-1.5"
                                        >
                                            <BookOpen className="w-3.5 h-3.5" />
                                            查看方剂详情
                                        </button>
                                    )}
                                    {center?.type === 'herb' && (
                                        <button
                                            type="button"
                                            onClick={() => navigate('/herbs')}
                                            className="flex-1 py-2.5 px-3 bg-[#234F2D] text-white rounded-xl text-xs font-bold hover:bg-[#3E7249] transition flex items-center justify-center gap-1.5"
                                        >
                                            <Leaf className="w-3.5 h-3.5" />
                                            前往本草百科
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => navigate('/doctors')}
                                        className="px-3.5 py-2.5 border border-[#234F2D]/20 text-[#234F2D] rounded-xl text-xs font-semibold hover:bg-[#234F2D]/5 transition flex items-center gap-1"
                                    >
                                        <Stethoscope className="w-3.5 h-3.5" />
                                        咨询医师
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default KnowledgeGraph;
