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
const Recommendation = require('../models/Recommendation');
const {
    generateEmbeddingRecommendation,
    isEmbeddingAvailable,
    getStandardSymptomsList
} = require('../knowledge-graph/recommendService');
const { buildKnowledgeGraph } = require('../knowledge-graph/kgData');
const { parseSymptomInput } = require('../knowledge-graph/symptomNormalizer');
const { normalizeSafetyProfile, applySafetyGuard } = require('../services/safetyGuard');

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
 * 获取交互式知识图谱子图与实体搜索
 * @route GET /api/recommend/graph
 */
exports.getKnowledgeGraph = async (req, res) => {
    try {
        const { node = '四君子汤', q = '', limit = 18 } = req.query;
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

        // 平衡采集出边与入边，防止某一类边占满展示空间
        const outEdges = outgoing.get(centerName) || [];
        const inEdges = incoming.get(centerName) || [];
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
                .select('name pinyin properties meridians functions indications usage cautions')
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
                    totalRelations: outEdges.length + inEdges.length
                },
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
