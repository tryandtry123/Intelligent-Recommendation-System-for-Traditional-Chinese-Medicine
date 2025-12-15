/**
 * 基于知识图谱嵌入的推荐服务
 * 
 * 使用预训练的TransE嵌入向量计算用户画像与方剂的相似度
 */

const fs = require('fs');
const path = require('path');
const { normalizeSymptoms, parseSymptomInput, standardSymptoms } = require('./symptomNormalizer');
const { VectorUtils } = require('./transE');

// 嵌入文件路径
const EMBEDDINGS_PATH = path.join(__dirname, 'embeddings.json');

// 缓存加载的嵌入数据
let embeddingsCache = null;

/**
 * 加载嵌入向量
 */
function loadEmbeddings() {
    if (embeddingsCache) {
        return embeddingsCache;
    }

    try {
        if (!fs.existsSync(EMBEDDINGS_PATH)) {
            console.warn('嵌入文件不存在，请先运行训练脚本: node src/knowledge-graph/trainEmbedding.js');
            return null;
        }

        const data = JSON.parse(fs.readFileSync(EMBEDDINGS_PATH, 'utf8'));
        embeddingsCache = data;
        console.log('已加载知识图谱嵌入向量');
        return data;
    } catch (error) {
        console.error('加载嵌入文件失败:', error.message);
        return null;
    }
}

/**
 * 检查嵌入是否可用
 */
function isEmbeddingAvailable() {
    return loadEmbeddings() !== null;
}

/**
 * 获取实体的嵌入向量
 */
function getEntityEmbedding(entityName) {
    const data = loadEmbeddings();
    if (!data || !data.embeddings || !data.embeddings.entities) {
        return null;
    }
    return data.embeddings.entities[entityName] || null;
}

/**
 * 计算用户画像向量
 * @param {string} constitution - 体质
 * @param {string[]} symptoms - 症状列表（已归一化）
 * @returns {number[]|null} - 用户画像向量
 */
function computeUserVector(constitution, symptoms) {
    const data = loadEmbeddings();
    if (!data) return null;

    // 获取体质嵌入
    const constitutionVec = getEntityEmbedding(constitution);
    if (!constitutionVec) {
        console.warn(`未找到体质 "${constitution}" 的嵌入向量`);
        return null;
    }

    // 初始化用户向量为体质向量
    let userVec = [...constitutionVec];

    // 叠加症状向量（平均）
    if (symptoms && symptoms.length > 0) {
        const symptomVecs = [];
        for (const symptom of symptoms) {
            const vec = getEntityEmbedding(symptom);
            if (vec) {
                symptomVecs.push(vec);
            }
        }

        if (symptomVecs.length > 0) {
            // 计算症状向量的平均
            const avgSymptomVec = new Array(userVec.length).fill(0);
            for (const vec of symptomVecs) {
                for (let i = 0; i < vec.length; i++) {
                    avgSymptomVec[i] += vec[i] / symptomVecs.length;
                }
            }

            // 用户向量 = 体质向量 + 症状平均向量
            userVec = VectorUtils.add(userVec, avgSymptomVec);
        }
    }

    // 归一化
    return VectorUtils.normalize(userVec);
}

/**
 * 基于嵌入相似度生成推荐
 * @param {string} constitution - 体质类型
 * @param {string[]} symptoms - 症状列表（原始输入）
 * @param {number} topK - 返回的推荐数量
 * @returns {Object} - 推荐结果
 */
function generateEmbeddingRecommendation(constitution, symptoms = [], topK = 5) {
    const data = loadEmbeddings();

    // 如果嵌入不可用，返回空结果
    if (!data) {
        return {
            success: false,
            message: '知识图谱嵌入未就绪，请先运行训练脚本',
            recommendations: []
        };
    }

    // 1. 症状归一化
    const normalizeResult = normalizeSymptoms(symptoms);
    const normalizedSymptoms = normalizeResult.normalized;

    // 2. 计算用户画像向量
    const userVec = computeUserVector(constitution, normalizedSymptoms);
    if (!userVec) {
        return {
            success: false,
            message: '无法计算用户画像向量',
            recommendations: []
        };
    }

    // 3. 获取所有方剂
    const prescriptions = data.entities.byType.prescriptions || [];

    // 4. 计算每个方剂与用户向量的相似度
    const scores = [];
    for (const prescriptionName of prescriptions) {
        const prescriptionVec = getEntityEmbedding(prescriptionName);
        if (prescriptionVec) {
            const similarity = VectorUtils.cosineSimilarity(userVec, prescriptionVec);
            scores.push({
                name: prescriptionName,
                similarity: similarity,
                // 将相似度转换为百分制得分 (相似度范围大约在-1到1之间)
                score: Math.round((similarity + 1) * 50) // 转换到0-100
            });
        }
    }

    // 5. 按相似度降序排序
    scores.sort((a, b) => b.similarity - a.similarity);

    // 6. 取Top-K
    const topRecommendations = scores.slice(0, topK);

    // 7. 生成推荐理由
    const recommendations = topRecommendations.map((item, index) => ({
        rank: index + 1,
        prescriptionName: item.name,
        score: item.score,
        similarity: item.similarity.toFixed(4),
        reason: generateReason(constitution, normalizedSymptoms, item.name, item.score)
    }));

    return {
        success: true,
        constitution,
        inputSymptoms: symptoms,
        normalizedSymptoms,
        symptomMapping: normalizeResult.mapping,
        unrecognizedSymptoms: normalizeResult.unrecognized,
        count: recommendations.length,
        recommendations
    };
}

/**
 * 生成推荐理由
 */
function generateReason(constitution, symptoms, prescriptionName, score) {
    let reason = `根据您的${constitution}体质`;

    if (symptoms && symptoms.length > 0) {
        reason += `，结合您的症状（${symptoms.slice(0, 3).join('、')}${symptoms.length > 3 ? '等' : ''}）`;
    }

    if (score >= 80) {
        reason += `，${prescriptionName}与您的情况高度匹配（匹配度${score}%）。`;
    } else if (score >= 60) {
        reason += `，${prescriptionName}对您的情况有较好的适用性（匹配度${score}%）。`;
    } else {
        reason += `，${prescriptionName}可作为参考（匹配度${score}%）。`;
    }

    return reason;
}

/**
 * 获取标准症状列表（供前端使用）
 */
function getStandardSymptomsList() {
    return standardSymptoms;
}

/**
 * 刷新嵌入缓存
 */
function refreshEmbeddingsCache() {
    embeddingsCache = null;
    return loadEmbeddings();
}

module.exports = {
    loadEmbeddings,
    isEmbeddingAvailable,
    getEntityEmbedding,
    computeUserVector,
    generateEmbeddingRecommendation,
    getStandardSymptomsList,
    refreshEmbeddingsCache
};
