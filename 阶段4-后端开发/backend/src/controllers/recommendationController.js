/**
 * 智能推荐引擎控制器 (Recommendation Controller)
 * 
 * 职责描述：
 * 该模块是全系统的“大脑”，负责执行核心的中医推荐算法。
 * 采用了【知识图谱嵌入算法 + 专家规则回退】的双轨制架构：
 * 1. 优先使用 TransE 等图嵌入模型计算症状与方剂之间的语义相似度。
 * 2. 如果图数据缺失，则自动切换至基于规则的加权评分系统。
 */
const Prescription = require('../models/Prescription');
const Recommendation = require('../models/Recommendation');
const {
    generateEmbeddingRecommendation,
    isEmbeddingAvailable,
    getStandardSymptomsList
} = require('../knowledge-graph/recommendService');
const { parseSymptomInput } = require('../knowledge-graph/symptomNormalizer');

/**
 * 智能生成推荐方案
 * 流程：输入清洗 -> 算法选择 -> 结果富化 -> 历史存档
 * @route POST /api/recommend
 */
exports.generateRecommendation = async (req, res) => {
    try {
        let { symptoms, constitution, useEmbedding = true } = req.body;
        // 鉴权识别：优先获取当前登录用户 ID，实现个性化存档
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

        // 2. [核心算法选择策略]：
        // 优先使用知识图谱嵌入算法 (Semantic Search)
        if (useEmbedding && isEmbeddingAvailable()) {
            const embeddingResult = generateEmbeddingRecommendation(
                constitution,
                symptoms,
                5  // 默认返回 Top 5 最优匹配方剂
            );

            if (embeddingResult.success) {
                // 3. [结果富化]：将算法返回的方剂名称关联到数据库，获取成分及禁忌等详情
                const enrichedRecommendations = await enrichRecommendations(
                    embeddingResult.recommendations
                );

                // 4. [持久化]：异步保存推荐记录，供用户后续查看
                if (userId) {
                    await saveRecommendationRecord(userId, symptoms, constitution, enrichedRecommendations);
                }

                return res.json({
                    success: true,
                    algorithm: 'knowledge_graph_embedding', // 明确告知前端所用算法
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
            // 容错处理：如果嵌入算法执行异常，则静默切换为规则匹配算法
        }

        // 5. [回退方案]：传统的基于专家规则的匹配算法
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
 * 获取个人查询历史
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
            .sort({ createdAt: -1 }) // 按时间倒序，最新在最前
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
 * 功能：供前端下拉框/选择器使用的基础数据集。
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
 * [辅助函数]：丰富推荐结果
 * 作用：将算法生成的纯文本名称转化为包含 ObjectId 和完整字段的 DB 对象。
 */
async function enrichRecommendations(recommendations) {
    const enriched = [];

    for (const rec of recommendations) {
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
 * [辅助函数]：保存记录至数据库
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
 * [核心回退算法]：规则匹配推荐
 * 算法描述：
 * 1. 锁定用户当前体质。
 * 2. 遍历该体质下的所有适用方。
 * 3. 统计“输入症状”在“方剂主治”中出现的频率，计算加权分。
 */
async function ruleBasedRecommendation(req, res, symptoms, constitution, userId) {
    // 1. 初步筛选：获取该体质适配的所有方剂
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

    // 2. 深度评估：基于症状重合度的评分模型
    const recommendations = matchingPrescriptions.map(p => {
        let score = 80; // 基础分：体质匹配即给 80 分
        let reason = `该方剂适用于${constitution}，具有${p.functions}的功效。`;

        if (symptoms && symptoms.length > 0) {
            let matchCount = 0;
            symptoms.forEach(symptom => {
                // 字符串模糊检索匹配
                if (JSON.stringify(p.indications).includes(symptom)) {
                    matchCount++;
                }
            });
            if (matchCount > 0) {
                score += matchCount * 5; // 每中一个症状加 5 分
                reason += ` 同时针对您提到的症状有疗效。`;
            }
        }

        score = Math.min(score, 99); // 最终分上限 99

        return {
            prescription: p._id,
            prescriptionName: p.name,
            score,
            reason,
            details: p
        };
    });

    // 3. 排序与排名
    recommendations.sort((a, b) => b.score - a.score);
    recommendations.forEach((rec, index) => {
        rec.rank = index + 1;
    });

    // 4. 记录历史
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
