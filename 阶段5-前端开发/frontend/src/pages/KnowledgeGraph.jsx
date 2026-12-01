import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Search, Network, ArrowLeft, Sparkles, BookOpen, Leaf,
    Stethoscope, Loader2, Compass, GitCompare, Filter, ArrowRightLeft
} from 'lucide-react';
import { graphAPI } from '../services/api';

const TYPE_META = {
    prescription: { label: '经典方剂', short: '方剂', color: '#E6C79C', bg: 'bg-[#C49152]', text: 'text-[#17351D]' },
    herb: { label: '中药材', short: '药材', color: '#84A968', bg: 'bg-[#4E8C57]', text: 'text-white' },
    symptom: { label: '临床症状', short: '症状', color: '#F29F67', bg: 'bg-[#D97742]', text: 'text-white' },
    constitution: { label: '中医体质', short: '体质', color: '#58C4B0', bg: 'bg-[#2C8C7C]', text: 'text-white' },
    property: { label: '药性', short: '药性', color: '#B59DF0', bg: 'bg-[#7A62B8]', text: 'text-white' },
    meridian: { label: '归经', short: '归经', color: '#78B6F0', bg: 'bg-[#3C7BB8]', text: 'text-white' }
};

const COMPARE_PRESET_PAIRS = [
    { herbA: '黄芪', herbB: '当归', tag: '益气生血' },
    { herbA: '人参', herbB: '白术', tag: '健脾益气' },
    { herbA: '柴胡', herbB: '白芍', tag: '疏肝柔肝' },
    { herbA: '半夏', herbB: '陈皮', tag: '燥湿化痰' },
    { herbA: '麻黄', herbB: '桂枝', tag: '辛温解表' },
    { herbA: '金银花', herbB: '连翘', tag: '清热解毒' }
];

/**
 * KnowledgeGraph - 交互式中医药知识图谱探索器
 *
 * 升级能力：
 * 1. 单节点星轨漫游 + 多维节点类型筛选（仅看药材/症状/方剂/体质/药性/归经）
 * 2. 双药材/双实体配伍对比模式（计算共同配伍经典方剂交集、共同归经属性与协同解读，绘制双中心桥接图谱）
 */
const KnowledgeGraph = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const urlNode = searchParams.get('node');
    const urlMode = searchParams.get('mode');
    const urlHerbA = searchParams.get('herbA');
    const urlHerbB = searchParams.get('herbB');

    const [mode, setMode] = useState(urlMode === 'compare' ? 'compare' : 'explore');

    // 单节点漫游状态
    const [graphData, setGraphData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [selectedTypes, setSelectedTypes] = useState([]);
    const [hoveredNode, setHoveredNode] = useState(null);
    const [historyStack, setHistoryStack] = useState([]);

    // 双药对配伍对比状态
    const [inputA, setInputA] = useState(urlHerbA || '黄芪');
    const [inputB, setInputB] = useState(urlHerbB || '当归');
    const [suggestionsA, setSuggestionsA] = useState([]);
    const [suggestionsB, setSuggestionsB] = useState([]);
    const [compareData, setCompareData] = useState(null);
    const [compareLoading, setCompareLoading] = useState(false);
    const [hoveredBridge, setHoveredBridge] = useState(null);

    const fetchGraph = useCallback(async (targetNode, pushHistory = false, typesOverride = null) => {
        try {
            setLoading(true);
            const activeTypesList = typesOverride !== null ? typesOverride : selectedTypes;
            if (pushHistory && graphData?.center?.name && graphData.center.name !== targetNode) {
                setHistoryStack((prev) => [...prev.slice(-8), graphData.center.name]);
            }
            const res = await graphAPI.getSubgraph({
                node: targetNode,
                limit: 18,
                ...(activeTypesList.length > 0 ? { types: activeTypesList.join(',') } : {})
            });
            if (res.data.success) {
                setGraphData(res.data.data);
                setHoveredNode(null);
            }
        } catch (err) {
            console.error('加载知识图谱失败:', err);
        } finally {
            setLoading(false);
        }
    }, [graphData?.center?.name, selectedTypes]);

    const fetchCompare = useCallback(async (nodeA, nodeB) => {
        try {
            setCompareLoading(true);
            const res = await graphAPI.compareNodes({ nodeA, nodeB });
            if (res.data.success) {
                setCompareData(res.data.data);
                setHoveredBridge(null);
            }
        } catch (err) {
            console.error('加载药对配伍对比失败:', err);
        } finally {
            setCompareLoading(false);
        }
    }, []);

    useEffect(() => {
        if (urlMode === 'compare') {
            setMode('compare');
            const a = urlHerbA || '黄芪';
            const b = urlHerbB || '当归';
            setInputA(a);
            setInputB(b);
            fetchCompare(a, b);
        } else {
            fetchGraph(urlNode || '四君子汤', false, []);
            setSelectedTypes([]);
        }
    }, [urlNode, urlMode, urlHerbA, urlHerbB]);

    // 切到对比模式时若未加载则自动加载一次默认药对
    useEffect(() => {
        if (mode === 'compare' && !compareData) {
            fetchCompare(inputA || '黄芪', inputB || '当归');
        }
    }, [mode, compareData, inputA, inputB, fetchCompare]);

    // 单节点搜索联想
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

    // 双输入搜索联想（A / B）
    const useEntityAutocomplete = (query, setter) => {
        useEffect(() => {
            const q = query.trim();
            if (!q || compareData?.nodeA?.name === q || compareData?.nodeB?.name === q) {
                setter([]);
                return undefined;
            }
            const timer = setTimeout(async () => {
                try {
                    const res = await graphAPI.getSubgraph({ node: '四君子汤', q });
                    if (res.data.success) {
                        setter((res.data.data.searchResults || []).slice(0, 6));
                    }
                } catch {
                    setter([]);
                }
            }, 220);
            return () => clearTimeout(timer);
        }, [query]);
    };

    useEntityAutocomplete(inputA, setSuggestionsA);
    useEntityAutocomplete(inputB, setSuggestionsB);

    const handleToggleTypeFilter = (typeKey) => {
        const currentName = graphData?.center?.name || '四君子汤';
        if (typeKey === 'all') {
            setSelectedTypes([]);
            fetchGraph(currentName, false, []);
            return;
        }
        const nextTypes = selectedTypes.includes(typeKey)
            ? selectedTypes.filter((t) => t !== typeKey)
            : [...selectedTypes, typeKey];
        setSelectedTypes(nextTypes);
        fetchGraph(currentName, false, nextTypes);
    };

    const handleStartCompareWith = (herbName) => {
        const other = herbName === '黄芪' ? '当归' : '黄芪';
        setInputA(herbName);
        setInputB(other);
        setMode('compare');
        fetchCompare(herbName, other);
    };

    // 单节点径向布局（800 x 520 画布，中心在 400, 260）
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

    // 双药对桥接拓扑布局（800 x 520 画布：左 HUB 128, 右 HUB 672, 中间桥节点错落排布）
    const compareLayout = useMemo(() => {
        if (!compareData) return { nodes: [], links: [] };

        const primaryA = compareData.nodes.find((n) => n.role === 'primaryA');
        const primaryB = compareData.nodes.find((n) => n.role === 'primaryB');
        const bridges = compareData.nodes.filter((n) => n.role === 'bridge');

        const posMap = new Map();
        if (primaryA) posMap.set(primaryA.id, { ...primaryA, x: 128, y: 260 });
        if (primaryB) posMap.set(primaryB.id, { ...primaryB, x: 672, y: 260 });

        const total = bridges.length;
        const startY = total <= 4 ? 140 : 88;
        const endY = total <= 4 ? 380 : 448;
        const span = Math.max(endY - startY, 1);

        bridges.forEach((bn, idx) => {
            const ratio = total <= 1 ? 0.5 : idx / (total - 1);
            const y = startY + ratio * span;
            const xOffset = total > 6 ? (idx % 2 === 0 ? -42 : 42) : 0;
            posMap.set(bn.id, { ...bn, x: 400 + xOffset, y });
        });

        const links = compareData.links
            .map((link) => {
                const src = posMap.get(link.source);
                const tgt = posMap.get(link.target);
                if (!src || !tgt) return null;
                const cpx = (src.x + tgt.x) / 2;
                const cpy = tgt.y + (src.y - tgt.y) * 0.25;
                return { ...link, src, tgt, cpx, cpy };
            })
            .filter(Boolean);

        return {
            nodes: Array.from(posMap.values()),
            links
        };
    }, [compareData]);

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
        setSelectedTypes([]);
        fetchGraph(prev, false, []);
    };

    const jumpFromCompareToExplore = (entityName) => {
        setMode('explore');
        setSelectedTypes([]);
        fetchGraph(entityName, false, []);
    };

    const center = graphData?.center;
    const centerMeta = TYPE_META[center?.type] || TYPE_META.prescription;

    return (
        <div className="min-h-screen pb-20">
            {/* 顶部横幅与模式切换 */}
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
                                支持多维节点类型筛选漫游，与经典“双药材药对”共同方剂交集可视化对比
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-shrink-0">
                            <div className="inline-flex bg-white p-1.5 rounded-2xl border border-[#234F2D]/15 shadow-sm">
                                <button
                                    type="button"
                                    onClick={() => setMode('explore')}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                                        mode === 'explore'
                                            ? 'bg-[#234F2D] text-white shadow'
                                            : 'text-[#5A655D] hover:text-[#234F2D]'
                                    }`}
                                >
                                    <Compass className="w-3.5 h-3.5" />
                                    单节点漫游筛选
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMode('compare')}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                                        mode === 'compare'
                                            ? 'bg-[#C49152] text-white shadow'
                                            : 'text-[#5A655D] hover:text-[#9B6C33]'
                                    }`}
                                >
                                    <GitCompare className="w-3.5 h-3.5" />
                                    双药对配伍对比
                                </button>
                            </div>

                            {graphData?.stats && (
                                <div className="hidden xl:flex items-center gap-2 bg-white/90 px-4 py-2 rounded-2xl border border-[#234F2D]/10 text-xs">
                                    <span className="font-bold text-[#234F2D]">{graphData.stats.totalEntities}</span>
                                    <span className="text-[#5A655D]">实体</span>
                                    <span className="text-gray-300">·</span>
                                    <span className="font-bold text-[#9B6C33]">{graphData.stats.totalTriplets}</span>
                                    <span className="text-[#5A655D]">三元组</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 模式专属控制栏 */}
                    {mode === 'explore' ? (
                        <div className="mt-6 space-y-3">
                            <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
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
                                                            setSelectedTypes([]);
                                                            fetchGraph(item.name, true, []);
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
                                            onClick={() => {
                                                setSelectedTypes([]);
                                                fetchGraph(node.name, true, []);
                                            }}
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

                            {/* 多维节点类型筛选栏 */}
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A655D]">
                                    <Filter className="w-3.5 h-3.5 text-[#C49152]" />
                                    关系类型筛选：
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleToggleTypeFilter('all')}
                                    className={`px-3 py-1 rounded-full text-xs border transition ${
                                        selectedTypes.length === 0
                                            ? 'bg-[#234F2D] text-white border-[#234F2D] font-semibold'
                                            : 'bg-white text-[#5A655D] border-[#234F2D]/15 hover:border-[#234F2D]/40'
                                    }`}
                                >
                                    全部关联 ({center?.totalRelations || 0})
                                </button>
                                {Object.entries(TYPE_META).map(([key, meta]) => {
                                    const count = graphData?.availableTypeCounts?.[key] ?? 0;
                                    const active = selectedTypes.includes(key);
                                    if (count === 0 && !active) return null;
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => handleToggleTypeFilter(key)}
                                            className={`px-3 py-1 rounded-full text-xs border transition flex items-center gap-1.5 ${
                                                active
                                                    ? 'bg-[#17351D] text-[#E6C79C] border-[#C49152] font-semibold shadow-sm'
                                                    : 'bg-white text-[#1B241E] border-[#234F2D]/15 hover:border-[#234F2D]/40'
                                            }`}
                                        >
                                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.color }} />
                                            <span>只看{meta.short}</span>
                                            <span className="text-[10px] opacity-75">({count})</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="mt-6 space-y-3">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    fetchCompare(inputA, inputB);
                                }}
                                className="flex flex-col md:flex-row items-stretch md:items-center gap-3"
                            >
                                <div className="relative flex-1">
                                    <input
                                        type="text"
                                        value={inputA}
                                        onChange={(e) => setInputA(e.target.value)}
                                        placeholder="输入药材 / 实体 A（如：黄芪）"
                                        className="w-full px-4 py-2.5 rounded-2xl bg-white border border-[#234F2D]/20 text-sm outline-none focus:ring-2 focus:ring-[#234F2D]/25"
                                    />
                                    {suggestionsA.length > 0 && (
                                        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-[#234F2D]/15 z-30 overflow-hidden">
                                            {suggestionsA.map((item) => (
                                                <button
                                                    key={item.name}
                                                    type="button"
                                                    onClick={() => {
                                                        setInputA(item.name);
                                                        setSuggestionsA([]);
                                                        fetchCompare(item.name, inputB);
                                                    }}
                                                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-[#FAF7F0] flex justify-between"
                                                >
                                                    <span className="font-semibold">{item.name}</span>
                                                    <span className="text-gray-400">{TYPE_META[item.type]?.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setInputA(inputB);
                                        setInputB(inputA);
                                        fetchCompare(inputB, inputA);
                                    }}
                                    title="对调左右对比实体"
                                    className="p-2.5 rounded-full bg-white border border-[#234F2D]/15 text-[#234F2D] hover:bg-[#FAF7F0] self-center transition"
                                >
                                    <ArrowRightLeft className="w-4 h-4" />
                                </button>

                                <div className="relative flex-1">
                                    <input
                                        type="text"
                                        value={inputB}
                                        onChange={(e) => setInputB(e.target.value)}
                                        placeholder="输入药材 / 实体 B（如：当归）"
                                        className="w-full px-4 py-2.5 rounded-2xl bg-white border border-[#234F2D]/20 text-sm outline-none focus:ring-2 focus:ring-[#234F2D]/25"
                                    />
                                    {suggestionsB.length > 0 && (
                                        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-[#234F2D]/15 z-30 overflow-hidden">
                                            {suggestionsB.map((item) => (
                                                <button
                                                    key={item.name}
                                                    type="button"
                                                    onClick={() => {
                                                        setInputB(item.name);
                                                        setSuggestionsB([]);
                                                        fetchCompare(inputA, item.name);
                                                    }}
                                                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-[#FAF7F0] flex justify-between"
                                                >
                                                    <span className="font-semibold">{item.name}</span>
                                                    <span className="text-gray-400">{TYPE_META[item.type]?.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    className="px-6 py-2.5 rounded-2xl bg-[#234F2D] hover:bg-[#3E7249] text-white text-sm font-bold transition shadow-md flex items-center justify-center gap-1.5 flex-shrink-0"
                                >
                                    <GitCompare className="w-4 h-4 text-[#E6C79C]" />
                                    分析配伍交集
                                </button>
                            </form>

                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs text-[#5A655D]">经典名药对：</span>
                                {COMPARE_PRESET_PAIRS.map((pair) => {
                                    const active =
                                        compareData?.nodeA?.name === pair.herbA &&
                                        compareData?.nodeB?.name === pair.herbB;
                                    return (
                                        <button
                                            key={`${pair.herbA}-${pair.herbB}`}
                                            type="button"
                                            onClick={() => {
                                                setInputA(pair.herbA);
                                                setInputB(pair.herbB);
                                                fetchCompare(pair.herbA, pair.herbB);
                                            }}
                                            className={`px-3 py-1 rounded-full text-xs border transition ${
                                                active
                                                    ? 'bg-[#C49152] text-white border-[#C49152] font-bold'
                                                    : 'bg-white text-[#1B241E] border-[#234F2D]/15 hover:border-[#C49152]'
                                            }`}
                                        >
                                            {pair.herbA} × {pair.herbB}
                                            <span className={`ml-1 text-[10px] ${active ? 'text-white/90' : 'text-[#9B6C33]'}`}>
                                                · {pair.tag}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* 图谱主画布 + 右侧详情面板 */}
            <div className="container">
                {mode === 'explore' ? (
                    <div className="grid lg:grid-cols-12 gap-6">
                        {/* 单节点径向星轨画布 */}
                        <div className="lg:col-span-8 relative rounded-3xl bg-gradient-to-br from-[#102416] via-[#183621] to-[#122618] border border-[#C49152]/30 shadow-2xl overflow-hidden min-h-[520px]">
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
                                <circle cx="400" cy="260" r="135" fill="none" stroke="rgba(230,199,156,0.10)" strokeDasharray="4 6" />
                                <circle cx="400" cy="260" r="215" fill="none" stroke="rgba(132,169,104,0.12)" strokeDasharray="3 6" />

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
                                            <text x={link.mx} y={link.my + 3.5} textAnchor="middle" fontSize="9.5" fill="#E6C79C">
                                                {link.label}
                                            </text>
                                        </g>
                                    );
                                })}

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
                                                if (!isCenter) {
                                                    setSelectedTypes([]);
                                                    fetchGraph(node.name, true, []);
                                                }
                                            }}
                                        >
                                            {isCenter && <circle r="46" fill={meta.color} opacity="0.16" />}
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
                                                <text y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#17351D">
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
                                                全图谱共关联 {center?.totalRelations} 条三元组关系
                                            </p>
                                        </div>
                                        <Compass className="w-6 h-6 text-[#C49152] flex-shrink-0" />
                                    </div>

                                    {graphData.details && (
                                        <div className="bg-[#FAF7F0] rounded-2xl p-4 border border-[#234F2D]/10 space-y-2 text-xs">
                                            {graphData.details.functions && (
                                                <div>
                                                    <span className="font-bold text-[#234F2D]">功效：</span>
                                                    <span className="text-[#1B241E]">{graphData.details.functions}</span>
                                                </div>
                                            )}
                                            {(graphData.details.properties || graphData.details.taste) && (
                                                <div>
                                                    <span className="font-bold text-[#234F2D]">性味：</span>
                                                    <span className="text-[#1B241E]">
                                                        {graphData.details.properties}
                                                        {graphData.details.taste ? ` · ${graphData.details.taste}` : ''}
                                                    </span>
                                                </div>
                                            )}
                                            {graphData.details.source && (
                                                <div>
                                                    <span className="font-bold text-[#234F2D]">出处：</span>
                                                    <span className="text-[#5A655D]">{graphData.details.source}</span>
                                                </div>
                                            )}
                                            {(graphData.details.cautions || graphData.details.contraindications) && (
                                                <div className="text-rose-700">
                                                    <span className="font-bold">禁忌：</span>
                                                    <span>{graphData.details.cautions || graphData.details.contraindications}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                                        {Object.keys(groupedNeighbors).length === 0 ? (
                                            <div className="text-xs text-gray-400 py-4 text-center">
                                                当前筛选条件下暂无匹配关联，点击“全部关联”查看完整关系
                                            </div>
                                        ) : (
                                            Object.entries(groupedNeighbors).map(([relLabel, list]) => (
                                                <div key={relLabel}>
                                                    <div className="text-xs font-semibold text-[#9B6C33] mb-1.5">{relLabel}</div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {list.map((name) => (
                                                            <button
                                                                key={name}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedTypes([]);
                                                                    fetchGraph(name, true, []);
                                                                }}
                                                                className="px-2.5 py-1 rounded-lg bg-white border border-[#234F2D]/15 hover:border-[#234F2D] hover:bg-[#234F2D] hover:text-white text-xs text-[#1B241E] transition"
                                                            >
                                                                {name}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>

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
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleStartCompareWith(center.name)}
                                                    className="flex-1 py-2.5 px-3 bg-[#C49152] text-white rounded-xl text-xs font-bold hover:bg-[#9B6C33] transition flex items-center justify-center gap-1.5"
                                                >
                                                    <GitCompare className="w-3.5 h-3.5" />
                                                    对比配伍药对
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/herbs?search=${encodeURIComponent(center.name)}`)}
                                                    className="px-3.5 py-2.5 bg-[#234F2D]/10 text-[#234F2D] rounded-xl text-xs font-bold hover:bg-[#234F2D]/15 transition flex items-center gap-1"
                                                >
                                                    <Leaf className="w-3.5 h-3.5" />
                                                    本草百科
                                                </button>
                                            </>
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
                ) : (
                    /* ================= 双药对配伍对比模式 ================= */
                    <div className="grid lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-8 relative rounded-3xl bg-gradient-to-br from-[#102416] via-[#183621] to-[#122618] border border-[#C49152]/35 shadow-2xl overflow-hidden min-h-[520px]">
                            <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                                <div className="bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[#E6C79C]/25 text-xs text-[#E6C79C] font-semibold pointer-events-auto">
                                    ⚗️ 双节点共同配伍方剂 &amp; 属性桥接拓扑图（点击中间方剂可下钻漫游）
                                </div>
                            </div>

                            {compareLoading && (
                                <div className="absolute inset-0 z-30 bg-black/35 backdrop-blur-[2px] flex items-center justify-center">
                                    <Loader2 className="w-9 h-9 animate-spin text-[#E6C79C]" />
                                </div>
                            )}

                            <svg viewBox="0 0 800 520" className="w-full h-[520px] select-none">
                                {/* 左右大圆背景光晕 */}
                                <circle cx="128" cy="260" r="64" fill="rgba(132,169,104,0.12)" stroke="rgba(132,169,104,0.25)" strokeDasharray="4 4" />
                                <circle cx="672" cy="260" r="64" fill="rgba(230,199,156,0.12)" stroke="rgba(230,199,156,0.25)" strokeDasharray="4 4" />

                                {/* 桥接连线 */}
                                {compareLayout.links.map((link, idx) => {
                                    const active = !hoveredBridge || hoveredBridge === link.bridgeName;
                                    return (
                                        <path
                                            key={`${link.source}-${link.target}-${idx}`}
                                            d={`M ${link.src.x} ${link.src.y} Q ${link.cpx} ${link.cpy} ${link.tgt.x} ${link.tgt.y}`}
                                            fill="none"
                                            stroke={
                                                hoveredBridge === link.bridgeName
                                                    ? '#FCD34D'
                                                    : link.label === '配伍共现'
                                                        ? 'rgba(230,199,156,0.42)'
                                                        : 'rgba(132,169,104,0.34)'
                                            }
                                            strokeWidth={hoveredBridge === link.bridgeName ? 2.6 : 1.5}
                                            opacity={active ? 1 : 0.18}
                                        />
                                    );
                                })}

                                {/* 桥接及双主节点 */}
                                {compareLayout.nodes.map((node) => {
                                    const meta = TYPE_META[node.type] || TYPE_META.prescription;
                                    const isPrimary = node.role === 'primaryA' || node.role === 'primaryB';
                                    const isDimmed = hoveredBridge && !isPrimary && hoveredBridge !== node.name;

                                    return (
                                        <g
                                            key={node.id}
                                            transform={`translate(${node.x}, ${node.y})`}
                                            opacity={isDimmed ? 0.3 : 1}
                                            className="cursor-pointer"
                                            onMouseEnter={() => {
                                                if (!isPrimary) setHoveredBridge(node.name);
                                            }}
                                            onMouseLeave={() => setHoveredBridge(null)}
                                            onClick={() => jumpFromCompareToExplore(node.name)}
                                        >
                                            <circle
                                                r={isPrimary ? 40 : 21}
                                                fill={meta.color}
                                                stroke={isPrimary ? '#FFFFFF' : '#E6C79C'}
                                                strokeWidth={isPrimary ? 3 : 1.5}
                                            />
                                            <text
                                                y={isPrimary ? 4 : 4}
                                                textAnchor="middle"
                                                fontSize={isPrimary ? 15 : 10.5}
                                                fontWeight="800"
                                                fill="#17351D"
                                            >
                                                {isPrimary
                                                    ? node.name
                                                    : meta.short}
                                            </text>
                                            {!isPrimary && (
                                                <text
                                                    y="33"
                                                    textAnchor="middle"
                                                    fontSize="11.5"
                                                    fontWeight="700"
                                                    fill="#FAF7F0"
                                                >
                                                    {node.name.length > 8 ? `${node.name.slice(0, 8)}…` : node.name}
                                                </text>
                                            )}
                                            {isPrimary && (
                                                <text y="58" textAnchor="middle" fontSize="11" fill="#E6C79C" fontWeight="600">
                                                    {node.role === 'primaryA'
                                                        ? `关联 ${compareData?.nodeA?.totalPrescriptions || 0} 方`
                                                        : `关联 ${compareData?.nodeB?.totalPrescriptions || 0} 方`}
                                                </text>
                                            )}
                                        </g>
                                    );
                                })}

                                {compareData && compareLayout.nodes.length <= 2 && (
                                    <text x="400" y="260" textAnchor="middle" fontSize="14" fill="rgba(255,255,255,0.6)">
                                        图谱中暂无两者的直接共现方剂或属性节点，请尝试左侧经典名药对
                                    </text>
                                )}
                            </svg>
                        </div>

                        {/* 右侧配伍交集与药对解读 */}
                        <div className="lg:col-span-4 space-y-5">
                            {compareData && (
                                <motion.div
                                    key={`${compareData.nodeA.name}-${compareData.nodeB.name}`}
                                    initial={{ opacity: 0, x: 10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="glass-card p-6 space-y-4"
                                >
                                    <div className="pb-3 border-b border-gray-100">
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C49152]/15 text-[#9B6C33] text-xs font-bold mb-2">
                                            <GitCompare className="w-3 h-3" />
                                            药对协同交集报告
                                        </span>
                                        <h2 className="text-2xl font-bold text-[#234F2D]">
                                            {compareData.nodeA.name} × {compareData.nodeB.name}
                                        </h2>
                                        <div className="flex flex-wrap gap-2 mt-2 text-xs">
                                            <span className="px-2.5 py-0.5 rounded-full bg-[#234F2D] text-white font-semibold">
                                                共同配伍 {compareData.commonPrescriptionNames.length} 首方
                                            </span>
                                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#234F2D] border border-[#234F2D]/20">
                                                共享属性 {compareData.commonAttributes.length} 项
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#FAF7F0] border border-[#C49152]/25 text-xs text-[#1B241E] leading-relaxed">
                                        <span className="font-bold text-[#9B6C33] block mb-1">💡 中医配伍意义解析</span>
                                        {compareData.synergySummary}
                                    </div>

                                    {compareData.commonAttributes.length > 0 && (
                                        <div>
                                            <div className="text-xs font-bold text-[#234F2D] mb-1.5">共同归经 / 性味 / 主治交集</div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {compareData.commonAttributes.map((attr) => (
                                                    <button
                                                        key={attr.name}
                                                        type="button"
                                                        onClick={() => jumpFromCompareToExplore(attr.name)}
                                                        className="px-2.5 py-1 rounded-full bg-white border border-[#234F2D]/15 text-xs text-[#234F2D] hover:bg-[#234F2D] hover:text-white transition"
                                                    >
                                                        {attr.name} · {TYPE_META[attr.type]?.short}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <div className="text-xs font-bold text-[#234F2D] mb-2">
                                            共同出现的经典方剂（点击进入漫游）
                                        </div>
                                        <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                                            {compareData.commonPrescriptions.length > 0 ? (
                                                compareData.commonPrescriptions.map((p) => (
                                                    <button
                                                        key={p._id || p.name}
                                                        type="button"
                                                        onClick={() => jumpFromCompareToExplore(p.name)}
                                                        className="w-full p-2.5 rounded-xl bg-white hover:bg-[#234F2D]/6 border border-[#234F2D]/12 text-left transition"
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <span className="font-bold text-xs text-[#234F2D]">{p.name}</span>
                                                            <span className="text-[10px] text-[#9B6C33]">{p.category}</span>
                                                        </div>
                                                        <div className="text-[11px] text-[#5A655D] line-clamp-1 mt-0.5">
                                                            {p.functions}
                                                        </div>
                                                    </button>
                                                ))
                                            ) : (
                                                <div className="text-xs text-gray-400 py-3 text-center">
                                                    暂无同方共现方剂
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 text-[11px]">
                                        <div className="p-2.5 rounded-xl bg-[#FAF7F0]">
                                            <div className="font-bold text-[#234F2D] mb-1">
                                                {compareData.nodeA.name} 独配（{compareData.uniqueCountA}）
                                            </div>
                                            <div className="text-[#5A655D] line-clamp-2">
                                                {compareData.uniquePrescriptionsA.join('、') || '暂无'}
                                            </div>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-[#FAF7F0]">
                                            <div className="font-bold text-[#9B6C33] mb-1">
                                                {compareData.nodeB.name} 独配（{compareData.uniqueCountB}）
                                            </div>
                                            <div className="text-[#5A655D] line-clamp-2">
                                                {compareData.uniquePrescriptionsB.join('、') || '暂无'}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default KnowledgeGraph;
