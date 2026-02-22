const Prescription = require('../models/Prescription');
const Recommendation = require('../models/Recommendation');
const {
    generateEmbeddingRecommendation,
    isEmbeddingAvailable,
    getStandardSymptomsList
} = require('../knowledge-graph/recommendService');
const { parseSymptomInput } = require('../knowledge-graph/symptomNormalizer');

/**
 * 生成推荐
 * @route POST /api/recommend
 */
exports.generateRecommendation = async (req, res) => {
    try {
        let { symptoms, constitution, useEmbedding = true } = req.body;
        // 优先使用中间件挂载的 req.user.id，否则尝试从 body 获取（兼容旧逻辑）
        const userId = req.user ? req.user.id : req.body.userId;

        if (!constitution) {
            return res.status(400).json({
                success: false,
                message: '请提供体质类型(constitution)'
            });
        }

        // 处理症状输入（支持字符串或数组）
        if (typeof symptoms === 'string') {
            symptoms = parseSymptomInput(symptoms);
        }
        symptoms = symptoms || [];



        // 优先使用知识图谱嵌入算法
        if (useEmbedding && isEmbeddingAvailable()) {
            const embeddingResult = generateEmbeddingRecommendation(
                constitution,
                symptoms,
                5  // Top 5
            );

            if (embeddingResult.success) {
                // 获取方剂详细信息
                const enrichedRecommendations = await enrichRecommendations(
                    embeddingResult.recommendations
                );

                // 保存推荐记录
                if (userId) {
                    await saveRecommendationRecord(userId, symptoms, constitution, enrichedRecommendations);
                }

                return res.json({
                    success: true,
                    algorithm: 'knowledge_graph_embedding',
                    data: {
                        constitution,
                        inputSymptoms: embeddingResult.inputSymptoms,
                        normalizedSymptoms: embeddingResult.normalizedSymptoms,
                        symptomMapping: embeddingResult.symptomMapping,
                        count: embeddingResult.count,
                        recommendations: enrichedRecommendations
                    }
                });
            }
            // 如果嵌入推荐失败，回退到规则匹配
        }

        // 回退方案：基于规则的匹配算法
        return await ruleBasedRecommendation(req, res, symptoms, constitution, userId);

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
 * 获取用户的推荐历史记录
 * @route GET /api/recommend/history
 */
exports.getHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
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
 * 获取标准症状列表（供前端使用）
 * @route GET /api/recommend/symptoms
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
 * 丰富推荐结果（添加方剂详情）
 */
async function enrichRecommendations(recommendations) {
    const enriched = [];

    for (const rec of recommendations) {
        // 从数据库获取方剂详情
        const prescription = await Prescription.findOne({ name: rec.prescriptionName })
            .select('name category functions indications targetConstitution composition source usage cautions');

        enriched.push({
            prescription: prescription ? prescription._id : null,
            rank: rec.rank,
            prescriptionName: rec.prescriptionName,
            score: rec.score,
            similarity: rec.similarity,
            reason: rec.reason,
            details: prescription || null
        });
    }

    return enriched;
}

/**
 * 保存推荐记录
 */
async function saveRecommendationRecord(userId, symptoms, constitution, recommendations) {
    try {
        await Recommendation.create({
            userId,
            symptoms: symptoms || [],
            constitution,
            recommendations: recommendations.map(r => ({
                prescription: r.details?._id,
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
 * 规则匹配推荐（原有算法，作为回退方案）
 */
async function ruleBasedRecommendation(req, res, symptoms, constitution, userId) {
    const matchingPrescriptions = await Prescription.find({
        targetConstitution: constitution
    }).select('name category functions indications targetConstitution composition source usage cautions');

    if (matchingPrescriptions.length === 0) {
        return res.json({
            success: true,
            algorithm: 'rule_based',
            message: '暂无针对该体质的推荐方剂',
            data: { constitution, count: 0, recommendations: [] }
        });
    }

    const recommendations = matchingPrescriptions.map(p => {
        let score = 80;
        let reason = `该方剂适用于${constitution}，具有${p.functions}的功效。`;

        if (symptoms && symptoms.length > 0) {
            let matchCount = 0;
            symptoms.forEach(symptom => {
                if (JSON.stringify(p.indications).includes(symptom)) {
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

    recommendations.sort((a, b) => b.score - a.score);
    recommendations.forEach((rec, index) => {
        rec.rank = index + 1;
    });

    if (userId) {
        await saveRecommendationRecord(userId, symptoms, constitution, recommendations);
    }

    res.json({
        success: true,
        algorithm: 'rule_based',
        data: {
            constitution,
            count: recommendations.length,
            recommendations
        }
    });
}
