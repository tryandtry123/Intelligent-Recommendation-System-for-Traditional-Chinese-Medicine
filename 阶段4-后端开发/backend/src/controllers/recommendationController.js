/**
 * 智能推荐引擎控制器 (Recommendation Controller)
 *
 * 职责描述：
 * 该模块是全系统的“大脑”，负责执行核心的中医推荐算法。
 * 采用了【知识图谱嵌入算法 + 专家规则回退】的双轨制架构，并集成人群用药安全风控前置校验：
 * 1. 优先使用 TransE 等图嵌入模型计算症状与方剂之间的语义相似度。
 * 2. 若图数据缺失，则切换至基于规则的加权评分系统。
 * 3. 使用 $in 批量查库消除 N+1 查询，并针对孕期/哺乳期/过敏史/慢病/年龄执行安全拦截与警示。
 */
const Prescription = require('../models/Prescription');
const Herb = require('../models/Herb');
const Recipe = require('../models/Recipe');
const Recommendation = require('../models/Recommendation');
const {
    generateEmbeddingRecommendation,
    isEmbeddingAvailable,
    getStandardSymptomsList
} = require('../knowledge-graph/recommendService');
const { buildKnowledgeGraph } = require('../knowledge-graph/kgData');
const { parseSymptomInput } = require('../knowledge-graph/symptomNormalizer');
const { normalizeSafetyProfile, applySafetyGuard } = require('../services/safetyGuard');
const { ensureRecipesSeeded } = require('../services/recipeSeedService');
const { ALL_CONSTITUTIONS, CONSTITUTION_GUIDANCE } = require('../constants/tcm');

// 懒加载并缓存知识图谱结构，供交互式图谱探索接口毫秒级响应
let cachedKgBundle = null;
const RELATION_LABELS = {
    contains: '组成药材',
    treats: '主治症状',
    suits: '适配体质',
    has_property: '药性',
    enters: '归经',
    symptom_of: '所属体质'
};

function getKnowledgeGraphBundle() {
    if (cachedKgBundle) return cachedKgBundle;

    const kg = buildKnowledgeGraph();
    const typeMap = new Map();
    const typeMappings = [
        ['prescription', kg.entities.byType.prescriptions],
        ['herb', kg.entities.byType.herbs],
        ['symptom', kg.entities.byType.symptoms],
        ['constitution', kg.entities.byType.constitutions],
        ['property', kg.entities.byType.properties],
        ['meridian', kg.entities.byType.meridians]
    ];

    const allEntities = [];
    for (const [type, list] of typeMappings) {
        for (const name of list) {
            if (!typeMap.has(name)) {
                typeMap.set(name, type);
                allEntities.push({ name, type });
            }
        }
    }

    const outgoing = new Map();
    const incoming = new Map();
    for (const t of kg.triplets.raw) {
        if (!outgoing.has(t.head)) outgoing.set(t.head, []);
        outgoing.get(t.head).push(t);
        if (!incoming.has(t.tail)) incoming.set(t.tail, []);
        incoming.get(t.tail).push(t);
    }

    cachedKgBundle = { kg, typeMap, allEntities, outgoing, incoming };
    return cachedKgBundle;
}

/**
 * 智能生成推荐方案
 * 流程：输入清洗 -> 算法选择 -> 结果批量富化 -> 人群安全风控拦截 -> 历史存档
 * @route POST /api/recommend
 */
exports.generateRecommendation = async (req, res) => {
    try {
        let { symptoms, constitution, useEmbedding = true, safetyProfile: bodySafety } = req.body;
        const userId = req.user ? req.user.id : req.body.userId;

        if (!constitution) {
            return res.status(400).json({
                success: false,
                message: '请提供体质类型(constitution)'
            });
        }

        // 1. [数据预处理]：将模糊的症状文本归一化为标准中医术语
        if (typeof symptoms === 'string') {
            symptoms = parseSymptomInput(symptoms);
        }
        symptoms = symptoms || [];

        // 构建合并后的安全风控画像（前端显式勾选优先，其次读取登录用户健康档案）
        const effectiveSafetyProfile = normalizeSafetyProfile(bodySafety, req.user || null);

        // 2. [核心算法选择策略]：优先使用知识图谱嵌入算法 (Semantic Search)
        if (useEmbedding && isEmbeddingAvailable()) {
            const embeddingResult = generateEmbeddingRecommendation(
                constitution,
                symptoms,
                5
            );

            if (embeddingResult.success) {
                // 3. [批量结果富化]：一次 $in 查询关联所有推荐方剂，避免 N+1 查询
                const enrichedRecommendations = await enrichRecommendations(
                    embeddingResult.recommendations
                );

                // 4. [安全风控前置拦截与重排]
                const guarded = applySafetyGuard(enrichedRecommendations, effectiveSafetyProfile);

                // 5. [持久化]
                if (userId) {
                    await saveRecommendationRecord(
                        userId,
                        symptoms,
                        constitution,
                        guarded.recommendations
                    );
                }

                return res.json({
                    success: true,
                    algorithm: 'knowledge_graph_embedding',
                    data: {
                        constitution,
                        inputSymptoms: embeddingResult.inputSymptoms,
                        normalizedSymptoms: embeddingResult.normalizedSymptoms,
                        symptomMapping: embeddingResult.symptomMapping,
                        count: guarded.recommendations.length,
                        safetySummary: guarded.safetySummary,
                        recommendations: guarded.recommendations
                    }
                });
            }
        }

        // 6. [回退方案]：传统的基于专家规则的匹配算法（同样执行安全风控）
        return await ruleBasedRecommendation(
            req,
            res,
            symptoms,
            constitution,
            userId,
            effectiveSafetyProfile
        );
    } catch (error) {
        console.error('生成推荐失败:', error);
        res.status(500).json({
            success: false,
            message: '生成推荐失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 获取个人查询历史
 * @route GET /api/recommend/history
 */
exports.getHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const skip = (page - 1) * limit;

        const total = await Recommendation.countDocuments({ userId });
        const history = await Recommendation.find({ userId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate({
                path: 'recommendations.prescription',
                select: 'name category functions indications targetConstitution composition source usage cautions'
            });

        res.json({
            success: true,
            count: history.length,
            total,
            page,
            totalPages: Math.ceil(total / limit),
            data: history
        });
    } catch (error) {
        console.error('获取历史记录失败:', error);
        res.status(500).json({
            success: false,
            message: '获取历史记录失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 获取标准症状库
 */
exports.getSymptomsList = async (req, res) => {
    try {
        const symptoms = getStandardSymptomsList();
        res.json({
            success: true,
            data: symptoms
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取症状列表失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 获取交互式知识图谱子图与实体搜索（支持多维节点类型筛选）
 * @route GET /api/recommend/graph
 */
exports.getKnowledgeGraph = async (req, res) => {
    try {
        const { node = '四君子汤', q = '', limit = 18, types = '' } = req.query;
        const maxEdges = Math.min(30, Math.max(6, parseInt(limit, 10) || 18));
        const bundle = getKnowledgeGraphBundle();
        const { kg, typeMap, allEntities, outgoing, incoming } = bundle;

        // 实体联想搜索
        const searchTerm = String(q || '').trim();
        const searchResults = searchTerm
            ? allEntities
                .filter((e) => e.name.includes(searchTerm))
                .slice(0, 12)
            : [];

        // 解析中心节点（若未命中则回退到默认方剂）
        let centerName = String(node || '四君子汤').trim();
        if (!typeMap.has(centerName)) {
            const fuzzy = allEntities.find((e) => e.name.includes(centerName));
            centerName = fuzzy ? fuzzy.name : '四君子汤';
        }
        const centerType = typeMap.get(centerName) || 'prescription';

        const rawOutEdges = outgoing.get(centerName) || [];
        const rawInEdges = incoming.get(centerName) || [];

        // 统计中心节点全部邻居的类型分布（筛选前全量统计，用于筛选栏计数展示）
        const availableTypeCounts = {
            prescription: 0,
            herb: 0,
            symptom: 0,
            constitution: 0,
            property: 0,
            meridian: 0
        };
        const countedNeighbors = new Set();
        const countNeighbor = (name) => {
            if (countedNeighbors.has(name)) return;
            countedNeighbors.add(name);
            const t = typeMap.get(name) || 'symptom';
            if (availableTypeCounts[t] !== undefined) {
                availableTypeCounts[t] += 1;
            }
        };
        rawOutEdges.forEach((e) => countNeighbor(e.tail));
        rawInEdges.forEach((e) => countNeighbor(e.head));

        // 解析节点类型过滤条件
        const activeTypes = String(types || '')
            .split(',')
            .map((t) => t.trim())
            .filter((t) => t && t !== 'all' && availableTypeCounts[t] !== undefined);
        const typeFilterSet = activeTypes.length > 0 ? new Set(activeTypes) : null;

        const outEdges = typeFilterSet
            ? rawOutEdges.filter((e) => typeFilterSet.has(typeMap.get(e.tail) || 'symptom'))
            : rawOutEdges;
        const inEdges = typeFilterSet
            ? rawInEdges.filter((e) => typeFilterSet.has(typeMap.get(e.head) || 'symptom'))
            : rawInEdges;

        // 平衡采集出边与入边，防止某一类边占满展示空间
        const selectedEdges = [];
        const seenLinks = new Set();

        const pickBalanced = (edges, isOutgoing) => {
            const byRel = new Map();
            for (const e of edges) {
                if (!byRel.has(e.relation)) byRel.set(e.relation, []);
                byRel.get(e.relation).push(e);
            }
            let idx = 0;
            while (selectedEdges.length < maxEdges) {
                let added = false;
                for (const list of byRel.values()) {
                    if (idx < list.length && selectedEdges.length < maxEdges) {
                        const edge = list[idx];
                        const key = `${edge.head}|${edge.relation}|${edge.tail}`;
                        if (!seenLinks.has(key)) {
                            seenLinks.add(key);
                            selectedEdges.push({
                                source: edge.head,
                                target: edge.tail,
                                neighbor: isOutgoing ? edge.tail : edge.head,
                                relation: edge.relation,
                                label: RELATION_LABELS[edge.relation] || edge.relation,
                                direction: isOutgoing ? 'out' : 'in'
                            });
                            added = true;
                        }
                    }
                }
                if (!added) break;
                idx++;
            }
        };

        pickBalanced(outEdges, true);
        if (selectedEdges.length < maxEdges) {
            pickBalanced(inEdges, false);
        }

        const nodeMap = new Map();
        nodeMap.set(centerName, { id: centerName, name: centerName, type: centerType, isCenter: true });
        for (const edge of selectedEdges) {
            if (!nodeMap.has(edge.neighbor)) {
                nodeMap.set(edge.neighbor, {
                    id: edge.neighbor,
                    name: edge.neighbor,
                    type: typeMap.get(edge.neighbor) || 'symptom',
                    isCenter: false
                });
            }
        }

        // 查询数据库百科详情
        let details = null;
        if (centerType === 'prescription') {
            details = await Prescription.findOne({ name: centerName })
                .select('name category functions indications targetConstitution composition source usage cautions')
                .lean();
        } else if (centerType === 'herb') {
            details = await Herb.findOne({ name: centerName })
                .select('name pinyin properties taste meridians functions indications dosage contraindications')
                .lean();
        }

        res.json({
            success: true,
            data: {
                stats: {
                    totalEntities: kg.entities.count,
                    totalTriplets: kg.triplets.count,
                    prescriptions: kg.entities.byType.prescriptions.length,
                    herbs: kg.entities.byType.herbs.length,
                    symptoms: kg.entities.byType.symptoms.length,
                    constitutions: kg.entities.byType.constitutions.length
                },
                center: {
                    name: centerName,
                    type: centerType,
                    totalRelations: rawOutEdges.length + rawInEdges.length
                },
                availableTypeCounts,
                activeTypes,
                details,
                nodes: Array.from(nodeMap.values()),
                links: selectedEdges,
                searchResults,
                hotNodes: [
                    { name: '四君子汤', type: 'prescription' },
                    { name: '六味地黄丸', type: 'prescription' },
                    { name: '逍遥散', type: 'prescription' },
                    { name: '人参', type: 'herb' },
                    { name: '黄芪', type: 'herb' },
                    { name: '失眠', type: 'symptom' },
                    { name: '气虚质', type: 'constitution' },
                    { name: '阴虚质', type: 'constitution' }
                ]
            }
        });
    } catch (error) {
        console.error('获取知识图谱数据失败:', error);
        res.status(500).json({
            success: false,
            message: '获取知识图谱数据失败'
        });
    }
};

const HERB_PAIR_INSIGHTS = {
    '当归|黄芪': '经典「当归补血汤」核心药对：黄芪大补脾肺之气以资生血之源，当归养血和营，重用黄芪配当归体现中医“有形之血生于无形之气”配伍精髓。',
    '人参|白术': '益气健脾黄金搭档（四君子汤核心）：人参大补元气、健脾养胃，白术苦温燥湿健脾，共奏培土固本、助运化之力。',
    '桂枝|麻黄': '辛温解表经典峻剂（麻黄汤核心）：麻黄发汗散寒、宣肺平喘，桂枝温通经脉并助麻黄发汗，一散一温相须为用。',
    '白芍|柴胡': '疏肝柔肝代表药对（逍遥散核心）：柴胡疏肝解郁、升发阳气，白芍养血柔肝敛阴，“体用兼顾”以防疏泄太过伤肝血。',
    '陈皮|半夏': '燥湿化痰名对（二陈汤核心）：半夏燥湿化痰、降逆和胃，陈皮理气健脾、令气顺则痰消，共为治痰湿内停之基础组合。',
    '连翘|金银花': '清热解毒辛凉名对（银翘散核心）：金银花擅清气分热毒，连翘长于清透轻宣、散结消痈，常相须用于风热外感及热毒蕴结证。',
    '茯苓|白术': '健脾渗湿经典配伍：白术燥湿健脾以杜生湿之源，茯苓淡渗利湿以导水湿下行，常同见于补气化湿名方。',
    '红花|丹参': '活血祛瘀常用药对：丹参凉血养血活血、安神除烦，红花辛温通经散瘀，兼顾活血与通络。'
};

/**
 * 双药材/双节点配伍对比（查找共同方剂交集与共同属性）
 * @route GET /api/recommend/graph/compare
 */
exports.compareKnowledgeGraphNodes = async (req, res) => {
    try {
        const rawA = String(req.query.nodeA || req.query.herbA || '黄芪').trim();
        const rawB = String(req.query.nodeB || req.query.herbB || '当归').trim();
        const bundle = getKnowledgeGraphBundle();
        const { typeMap, allEntities, outgoing, incoming } = bundle;

        const resolveEntity = (raw, fallback) => {
            if (typeMap.has(raw)) return raw;
            const fuzzy = allEntities.find((e) => e.name.includes(raw));
            if (fuzzy) return fuzzy.name;
            return typeMap.has(fallback) ? fallback : '黄芪';
        };

        const nameA = resolveEntity(rawA, '黄芪');
        const nameB = resolveEntity(rawB, '当归');
        const typeA = typeMap.get(nameA) || 'herb';
        const typeB = typeMap.get(nameB) || 'herb';

        const collectConnections = (entityName) => {
            const prescriptions = new Set();
            const attributes = new Map(); // attrName -> { type, relation, label }

            for (const e of incoming.get(entityName) || []) {
                const srcType = typeMap.get(e.head) || 'prescription';
                if (srcType === 'prescription') {
                    prescriptions.add(e.head);
                } else {
                    attributes.set(e.head, {
                        name: e.head,
                        type: srcType,
                        relation: e.relation,
                        label: RELATION_LABELS[e.relation] || e.relation
                    });
                }
            }

            for (const e of outgoing.get(entityName) || []) {
                const tgtType = typeMap.get(e.tail) || 'symptom';
                if (tgtType === 'prescription') {
                    prescriptions.add(e.tail);
                } else {
                    attributes.set(e.tail, {
                        name: e.tail,
                        type: tgtType,
                        relation: e.relation,
                        label: RELATION_LABELS[e.relation] || e.relation
                    });
                }
            }

            return { prescriptions, attributes };
        };

        const connA = collectConnections(nameA);
        const connB = collectConnections(nameB);

        const commonPrescriptionNames = Array.from(connA.prescriptions).filter((p) => connB.prescriptions.has(p));
        const uniquePrescriptionsA = Array.from(connA.prescriptions).filter((p) => !connB.prescriptions.has(p));
        const uniquePrescriptionsB = Array.from(connB.prescriptions).filter((p) => !connA.prescriptions.has(p));

        const commonAttributes = [];
        for (const [attrName, attrInfo] of connA.attributes.entries()) {
            if (connB.attributes.has(attrName)) {
                commonAttributes.push(attrInfo);
            }
        }

        // 查询共现经典方剂与双药材百科详情
        const [commonPrescriptions, detailsA, detailsB] = await Promise.all([
            commonPrescriptionNames.length > 0
                ? Prescription.find({ name: { $in: commonPrescriptionNames.slice(0, 12) } })
                    .select('name category functions indications targetConstitution composition source')
                    .lean()
                : Promise.resolve([]),
            typeA === 'herb'
                ? Herb.findOne({ name: nameA }).select('name pinyin properties taste meridians functions indications dosage contraindications').lean()
                : Prescription.findOne({ name: nameA }).select('name category functions indications source').lean(),
            typeB === 'herb'
                ? Herb.findOne({ name: nameB }).select('name pinyin properties taste meridians functions indications dosage contraindications').lean()
                : Prescription.findOne({ name: nameB }).select('name category functions indications source').lean()
        ]);

        // 构建双节点桥接子图（最多展示 8 个共同方剂 + 4 个共同属性作为中间桥节点）
        const bridgePrescriptions = commonPrescriptionNames.slice(0, 8).map((name) => ({
            id: name,
            name,
            type: 'prescription',
            role: 'bridge',
            bridgeKind: 'common_prescription'
        }));
        const bridgeAttrs = commonAttributes.slice(0, 4).map((attr) => ({
            id: attr.name,
            name: attr.name,
            type: attr.type,
            role: 'bridge',
            bridgeKind: 'common_attribute'
        }));
        const bridgeNodes = [...bridgePrescriptions, ...bridgeAttrs];

        const nodes = [
            { id: `A:${nameA}`, name: nameA, type: typeA, role: 'primaryA' },
            { id: `B:${nameB}`, name: nameB, type: typeB, role: 'primaryB' },
            ...bridgeNodes
        ];

        const links = [];
        bridgeNodes.forEach((bn) => {
            links.push({
                source: `A:${nameA}`,
                target: bn.id,
                bridgeName: bn.name,
                label: bn.bridgeKind === 'common_prescription' ? '配伍共现' : '共同属性'
            });
            links.push({
                source: `B:${nameB}`,
                target: bn.id,
                bridgeName: bn.name,
                label: bn.bridgeKind === 'common_prescription' ? '配伍共现' : '共同属性'
            });
        });

        const pairKey = [nameA, nameB].sort().join('|');
        const curatedInsight = HERB_PAIR_INSIGHTS[pairKey];
        const synergySummary = curatedInsight || (
            commonPrescriptionNames.length > 0
                ? `「${nameA}」与「${nameB}」在图谱中共共同配伍于 ${commonPrescriptionNames.slice(0, 3).join('、')} 等 ${commonPrescriptionNames.length} 首经典名方${commonAttributes.length > 0 ? `，且共享「${commonAttributes.map((a) => a.name).slice(0, 3).join('、')}」特征` : ''}，协同增效明显。`
                : `当前图谱中「${nameA}」与「${nameB}」暂无直接同方共现记录${commonAttributes.length > 0 ? `，但两者具有共同属性（${commonAttributes.map((a) => a.name).slice(0, 4).join('、')}）` : ''}，可分别用于独立症候加减配伍。`
        );

        res.json({
            success: true,
            data: {
                nodeA: { name: nameA, type: typeA, totalPrescriptions: connA.prescriptions.size },
                nodeB: { name: nameB, type: typeB, totalPrescriptions: connB.prescriptions.size },
                detailsA,
                detailsB,
                commonPrescriptions,
                commonPrescriptionNames,
                commonAttributes,
                uniquePrescriptionsA: uniquePrescriptionsA.slice(0, 6),
                uniquePrescriptionsB: uniquePrescriptionsB.slice(0, 6),
                uniqueCountA: uniquePrescriptionsA.length,
                uniqueCountB: uniquePrescriptionsB.length,
                synergySummary,
                nodes,
                links,
                presetPairs: [
                    { herbA: '黄芪', herbB: '当归', tag: '益气生血' },
                    { herbA: '人参', herbB: '白术', tag: '健脾益气' },
                    { herbA: '柴胡', herbB: '白芍', tag: '疏肝柔肝' },
                    { herbA: '半夏', herbB: '陈皮', tag: '燥湿化痰' },
                    { herbA: '麻黄', herbB: '桂枝', tag: '辛温解表' },
                    { herbA: '金银花', herbB: '连翘', tag: '清热解毒' }
                ]
            }
        });
    } catch (error) {
        console.error('双节点配伍对比失败:', error);
        res.status(500).json({
            success: false,
            message: '双节点配伍对比失败'
        });
    }
};

/**
 * 汇总生成「个人中医调养卷轴报告」所需的真实档案、方剂、药膳、穴位与忌口红线
 * @route GET /api/recommend/report-summary
 */
exports.getReportSummary = async (req, res) => {
    try {
        await ensureRecipesSeeded();

        const requestedConst = String(req.query.constitution || '').trim();
        const constitution = ALL_CONSTITUTIONS.includes(requestedConst)
            ? requestedConst
            : (req.user?.constitution || '平和质');

        const guidance = CONSTITUTION_GUIDANCE[constitution] || CONSTITUTION_GUIDANCE['平和质'];

        const [prescriptions, recipes, latestRecommendation] = await Promise.all([
            Prescription.find({ targetConstitution: constitution })
                .select('name category functions indications targetConstitution composition source usage cautions')
                .limit(3)
                .lean(),
            Recipe.find({ targetConstitution: constitution })
                .select('name category functions ingredients cookingTime difficulty targetConstitution')
                .limit(4)
                .lean(),
            req.user?._id
                ? Recommendation.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).lean()
                : Promise.resolve(null)
        ]);

        const safetyProfile = normalizeSafetyProfile({}, req.user || null);
        const safetyRedlines = [];
        if (safetyProfile.isPregnant) {
            safetyRedlines.push({
                level: 'high',
                title: '孕期用药红线',
                detail: '孕期禁服活血破气及峻烈毒性药材（如三棱、莪术、附子、川乌、巴豆等），慎用桃仁、红花、大黄、半夏、肉桂等，方药加减须产科及中医师面诊确认。'
            });
        }
        if (safetyProfile.isLactating) {
            safetyRedlines.push({
                level: 'medium',
                title: '哺乳期注意',
                detail: '哺乳期应慎服回乳或峻下泄热药味（如炒麦芽大量、大黄、芒硝、附子、朱砂等），避免经乳汁影响婴儿。'
            });
        }
        if (safetyProfile.allergies.length > 0) {
            safetyRedlines.push({
                level: 'high',
                title: `已申报过敏原（${safetyProfile.allergies.join('、')}）`,
                detail: `开方抓药及点选药膳时须严格规避「${safetyProfile.allergies.join('、')}」及其同类同源成分。`
            });
        }
        if (safetyProfile.chronicConditions.length > 0) {
            safetyRedlines.push({
                level: 'medium',
                title: `基础慢病监测（${safetyProfile.chronicConditions.join('、')}）`,
                detail: `合并「${safetyProfile.chronicConditions.join('、')}」者，使用温燥升压或甘甜滋腻方膳期间需结合指标定期随访并间隔西药服用。`
            });
        }

        res.json({
            success: true,
            data: {
                generatedAt: new Date().toISOString(),
                constitution,
                guidance,
                prescriptions,
                recipes,
                latestRecommendation,
                safetyProfile,
                safetyRedlines,
                userSummary: req.user ? {
                    username: req.user.username,
                    constitution: req.user.constitution || null,
                    gender: req.user.profile?.gender || null,
                    age: req.user.profile?.age || null
                } : null
            }
        });
    } catch (error) {
        console.error('生成调养报告数据失败:', error);
        res.status(500).json({
            success: false,
            message: '生成调养报告数据失败'
        });
    }
};

/**
 * [辅助函数]：批量丰富推荐结果（消除 N+1 查询）
 */
async function enrichRecommendations(recommendations) {
    const names = recommendations.map((r) => r.prescriptionName).filter(Boolean);
    const prescriptions = await Prescription.find({ name: { $in: names } })
        .select('name category functions indications targetConstitution composition source usage cautions')
        .lean();

    const prescriptionMap = new Map(prescriptions.map((p) => [p.name, p]));

    return recommendations.map((rec) => {
        const prescription = prescriptionMap.get(rec.prescriptionName) || null;
        return {
            prescription: prescription ? prescription._id : null,
            rank: rec.rank,
            prescriptionName: rec.prescriptionName,
            score: rec.score,
            similarity: rec.similarity,
            reason: rec.reason,
            details: prescription
        };
    });
}

/**
 * [辅助函数]：保存记录至数据库
 */
async function saveRecommendationRecord(userId, symptoms, constitution, recommendations) {
    try {
        const validRecs = recommendations.filter((r) => r.details?._id);
        if (validRecs.length === 0) return;

        await Recommendation.create({
            userId,
            symptoms: symptoms || [],
            constitution,
            recommendations: validRecs.map((r) => ({
                prescription: r.details._id,
                prescriptionName: r.prescriptionName,
                score: r.score,
                rank: r.rank,
                reason: r.reason
            }))
        });
    } catch (err) {
        console.error('保存推荐记录失败:', err);
    }
}

/**
 * [核心回退算法]：规则匹配推荐
 */
async function ruleBasedRecommendation(req, res, symptoms, constitution, userId, safetyProfile) {
    const matchingPrescriptions = await Prescription.find({
        targetConstitution: constitution
    })
        .select('name category functions indications targetConstitution composition source usage cautions')
        .lean();

    if (matchingPrescriptions.length === 0) {
        return res.json({
            success: true,
            algorithm: 'rule_based',
            message: '暂无针对该体质的推荐方剂',
            data: {
                constitution,
                count: 0,
                safetySummary: { checked: true, hasWarnings: false, blockedCount: 0, cautionCount: 0 },
                recommendations: []
            }
        });
    }

    const rawRecommendations = matchingPrescriptions.map((p) => {
        let score = 80;
        let reason = `该方剂适用于${constitution}，具有${p.functions}的功效。`;

        if (symptoms && symptoms.length > 0 && Array.isArray(p.indications)) {
            let matchCount = 0;
            symptoms.forEach((symptom) => {
                if (p.indications.some((ind) => String(ind).includes(symptom))) {
                    matchCount++;
                }
            });
            if (matchCount > 0) {
                score += matchCount * 5;
                reason += ` 同时针对您提到的症状有疗效。`;
            }
        }

        score = Math.min(score, 99);

        return {
            prescription: p._id,
            prescriptionName: p.name,
            score,
            reason,
            details: p
        };
    });

    rawRecommendations.sort((a, b) => b.score - a.score);
    rawRecommendations.forEach((rec, index) => {
        rec.rank = index + 1;
    });

    const guarded = applySafetyGuard(rawRecommendations, safetyProfile);

    if (userId) {
        await saveRecommendationRecord(userId, symptoms, constitution, guarded.recommendations);
    }

    res.json({
        success: true,
        algorithm: 'rule_based',
        data: {
            constitution,
            count: guarded.recommendations.length,
            safetySummary: guarded.safetySummary,
            recommendations: guarded.recommendations
        }
    });
}
