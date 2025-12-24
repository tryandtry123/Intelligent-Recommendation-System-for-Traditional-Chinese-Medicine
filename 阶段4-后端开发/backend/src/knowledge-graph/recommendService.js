/**
 * =========================================================================
 *            基于知识图谱嵌入的推荐服务 (Embedding-based Recommendation Service)
 * =========================================================================
 * 
 * 【模块功能】
 * 这是推荐系统的"最后一公里"——将训练好的知识图谱嵌入应用于实际推荐。
 * 当用户输入体质和症状后，本模块负责：
 * 1. 加载预训练的嵌入向量（embeddings.json）
 * 2. 对用户输入的症状进行标准化处理
 * 3. 构建用户画像向量（体质 + 症状的综合表示）
 * 4. 计算用户画像与所有方剂的相似度
 * 5. 返回最匹配的方剂推荐列表
 * 
 * 【推荐算法原理】
 * 
 * 传统的推荐方法是基于规则匹配：
 *   IF 用户体质 = 气虚质 THEN 推荐四君子汤
 * 
 * 本系统采用基于向量相似度的推荐：
 *   1. 将用户的体质和症状转换为向量
 *   2. 将这些向量合并成"用户画像向量"
 *   3. 计算用户画像与每个方剂向量的余弦相似度
 *   4. 按相似度排序，返回 Top-K 推荐
 * 
 * 这种方法的优势：
 * - 可以发现隐含关联（不仅是直接匹配）
 * - 支持多症状组合推理
 * - 推荐结果更加个性化
 * 
 * 【用户画像构建】
 * 
 * 用户画像向量 = normalize(体质向量 + 平均症状向量)
 * 
 * 例如，对于输入：
 *   体质：气虚质
 *   症状：["气短乏力", "食少便溏", "自汗"]
 * 
 * 计算过程：
 *   1. 获取 "气虚质" 的嵌入向量 V_constitution
 *   2. 获取每个症状的嵌入向量 V_symptom1, V_symptom2, V_symptom3
 *   3. 计算症状平均向量 V_symptoms_avg = (V1 + V2 + V3) / 3
 *   4. 用户画像 = normalize(V_constitution + V_symptoms_avg)
 * 
 * 【相似度计算】
 * 
 * 使用余弦相似度（Cosine Similarity）衡量用户画像与方剂的匹配程度：
 * 
 *   similarity = (user_vector · prescription_vector) / (||user|| × ||prescription||)
 * 
 * 余弦相似度的范围是 [-1, 1]：
 *   - 1 表示方向完全一致（最匹配）
 *   - 0 表示正交（无关）
 *   - -1 表示方向完全相反（最不匹配）
 */

const fs = require('fs');
const path = require('path');

// 导入症状标准化模块（将用户输入的口语化症状转换为标准术语）
const { normalizeSymptoms, parseSymptomInput, standardSymptoms } = require('./symptomNormalizer');

// 导入向量运算工具（用于相似度计算）
const { VectorUtils } = require('./transE');

// =========================================================================
//                              配置常量
// =========================================================================

// 嵌入向量文件路径（由 trainEmbedding.js 生成）
const EMBEDDINGS_PATH = path.join(__dirname, 'embeddings.json');

// =========================================================================
//                            嵌入数据缓存
// =========================================================================

/**
 * 嵌入数据缓存
 * 
 * 为什么需要缓存？
 * - embeddings.json 文件较大（可能几 MB）
 * - 每次推荐请求都重新读取会严重影响性能
 * - 使用缓存可以实现"一次加载，多次使用"
 */
let embeddingsCache = null;

// =========================================================================
//                          嵌入数据加载函数
// =========================================================================

/**
 * 加载嵌入向量数据
 * 
 * 从 embeddings.json 文件读取预训练的向量数据。
 * 使用缓存机制避免重复读取文件。
 * 
 * @returns {Object|null} 嵌入数据对象，加载失败返回 null
 * 
 * 返回的数据结构：
 * {
 *   config: { dim, entityCount, relationCount },
 *   entities: { list, toIndex, byType },
 *   relations: { list, toIndex },
 *   embeddings: {
 *     entities: { "药材名/方剂名/症状名": [向量], ... },
 *     relations: { "关系类型": [向量], ... }
 *   }
 * }
 */
function loadEmbeddings() {
    // 如果缓存中已有数据，直接返回
    if (embeddingsCache) {
        return embeddingsCache;
    }

    try {
        // 检查文件是否存在
        if (!fs.existsSync(EMBEDDINGS_PATH)) {
            console.warn('嵌入文件不存在，请先运行训练脚本: node src/knowledge-graph/trainEmbedding.js');
            return null;
        }

        // 读取并解析 JSON 文件
        const data = JSON.parse(fs.readFileSync(EMBEDDINGS_PATH, 'utf8'));

        // 存入缓存
        embeddingsCache = data;
        console.log('已加载知识图谱嵌入向量');

        return data;
    } catch (error) {
        console.error('加载嵌入文件失败:', error.message);
        return null;
    }
}

/**
 * 检查嵌入数据是否可用
 * 
 * 在执行推荐前应先调用此函数检查，如果返回 false，
 * 需要提示用户运行训练脚本。
 * 
 * @returns {boolean} 嵌入数据是否可用
 */
function isEmbeddingAvailable() {
    return loadEmbeddings() !== null;
}

/**
 * 获取指定实体的嵌入向量
 * 
 * @param {string} entityName - 实体名称（如 "人参"、"四君子汤"、"气虚质"）
 * @returns {number[]|null} 嵌入向量，不存在返回 null
 */
function getEntityEmbedding(entityName) {
    const data = loadEmbeddings();

    // 检查数据结构完整性
    if (!data || !data.embeddings || !data.embeddings.entities) {
        return null;
    }

    // 返回实体的嵌入向量（不存在则返回 null）
    return data.embeddings.entities[entityName] || null;
}

// =========================================================================
//                        用户画像向量计算
// =========================================================================

/**
 * 计算用户画像向量（推荐系统的核心）
 * 
 * 【算法说明】
 * 用户画像是用户特征的向量表示。在本系统中，用户画像由两部分组成：
 * 1. 体质向量：代表用户的基本体质类型
 * 2. 症状向量：代表用户当前的具体症状
 * 
 * 合并策略：
 *   userVector = normalize(constitutionVector + avgSymptomVector)
 * 
 * 这样做的好处：
 * - 体质向量确定基调（推荐与体质相符的方剂）
 * - 症状向量微调方向（推荐针对具体症状的方剂）
 * - 归一化保证向量长度一致，便于比较
 * 
 * @param {string} constitution - 用户体质类型（如 "气虚质"）
 * @param {string[]} symptoms - 已标准化的症状列表
 * @returns {number[]|null} 用户画像向量，计算失败返回 null
 */
function computeUserVector(constitution, symptoms) {
    const data = loadEmbeddings();
    if (!data) return null;

    // ===== 步骤 1：获取体质嵌入向量 =====
    const constitutionVec = getEntityEmbedding(constitution);
    if (!constitutionVec) {
        console.warn(`未找到体质 "${constitution}" 的嵌入向量`);
        return null;
    }

    // 初始化用户向量为体质向量（复制一份，避免修改原数据）
    let userVec = [...constitutionVec];

    // ===== 步骤 2：叠加症状向量 =====
    if (symptoms && symptoms.length > 0) {
        const symptomVecs = [];

        // 收集所有有效症状的向量
        for (const symptom of symptoms) {
            const vec = getEntityEmbedding(symptom);
            if (vec) {
                symptomVecs.push(vec);
            }
            // 如果某个症状没有对应向量，静默跳过（不影响整体推荐）
        }

        // 如果有有效的症状向量，计算平均值并叠加
        if (symptomVecs.length > 0) {
            // 计算症状向量的平均值
            const avgSymptomVec = new Array(userVec.length).fill(0);
            for (const vec of symptomVecs) {
                for (let i = 0; i < vec.length; i++) {
                    avgSymptomVec[i] += vec[i] / symptomVecs.length;
                }
            }

            // 将症状平均向量叠加到用户向量上
            // 用户向量 = 体质向量 + 症状平均向量
            userVec = VectorUtils.add(userVec, avgSymptomVec);
        }
    }

    // ===== 步骤 3：归一化 =====
    // 将向量缩放到单位长度，便于进行余弦相似度计算
    return VectorUtils.normalize(userVec);
}

// =========================================================================
//                          推荐生成函数
// =========================================================================

/**
 * 基于嵌入相似度生成方剂推荐（主入口函数）
 * 
 * 【完整流程】
 * 1. 加载嵌入数据（检查是否可用）
 * 2. 症状标准化（将口语化输入转为标准术语）
 * 3. 计算用户画像向量
 * 4. 遍历所有方剂，计算相似度
 * 5. 按相似度排序，取 Top-K
 * 6. 生成推荐理由
 * 7. 返回完整推荐结果
 * 
 * @param {string} constitution - 用户体质类型（如 "气虚质"）
 * @param {string[]} symptoms - 用户症状列表（原始输入，可能包含口语化表达）
 * @param {number} topK - 返回的推荐数量（默认 5）
 * @returns {Object} 推荐结果对象
 * 
 * 返回结构：
 * {
 *   success: true/false,
 *   constitution: "气虚质",
 *   inputSymptoms: ["提不起劲", "吃不下饭"],
 *   normalizedSymptoms: ["气短乏力", "食少便溏"],
 *   symptomMapping: { "提不起劲": ["气短乏力"], ... },
 *   unrecognizedSymptoms: [...],
 *   count: 5,
 *   recommendations: [
 *     { rank: 1, prescriptionName: "四君子汤", score: 85, similarity: "0.7012", reason: "..." },
 *     ...
 *   ]
 * }
 */
function generateEmbeddingRecommendation(constitution, symptoms = [], topK = 5) {
    const data = loadEmbeddings();

    // ===== 检查嵌入数据是否可用 =====
    if (!data) {
        return {
            success: false,
            message: '知识图谱嵌入未就绪，请先运行训练脚本',
            recommendations: []
        };
    }

    // ===== 步骤 1：症状标准化 =====
    // 将用户输入的口语化症状转换为标准医学术语
    // 例如："没力气" -> "气短乏力"，"不想吃饭" -> "不思饮食"
    const normalizeResult = normalizeSymptoms(symptoms);
    const normalizedSymptoms = normalizeResult.normalized;

    // ===== 步骤 2：计算用户画像向量 =====
    const userVec = computeUserVector(constitution, normalizedSymptoms);
    if (!userVec) {
        return {
            success: false,
            message: '无法计算用户画像向量',
            recommendations: []
        };
    }

    // ===== 步骤 3：获取所有方剂列表 =====
    // 这些方剂是推荐的候选对象
    const prescriptions = data.entities.byType.prescriptions || [];

    // ===== 步骤 4：计算每个方剂与用户画像的相似度 =====
    const scores = [];
    for (const prescriptionName of prescriptions) {
        const prescriptionVec = getEntityEmbedding(prescriptionName);

        if (prescriptionVec) {
            // 计算余弦相似度
            const similarity = VectorUtils.cosineSimilarity(userVec, prescriptionVec);

            scores.push({
                name: prescriptionName,
                similarity: similarity,
                // 将相似度转换为百分制得分
                // 余弦相似度范围是 [-1, 1]，转换公式：score = (similarity + 1) * 50
                // 这样 -1 -> 0 分，0 -> 50 分，1 -> 100 分
                score: Math.round((similarity + 1) * 50)
            });
        }
    }

    // ===== 步骤 5：按相似度降序排序 =====
    scores.sort((a, b) => b.similarity - a.similarity);

    // ===== 步骤 6：取 Top-K 推荐 =====
    const topRecommendations = scores.slice(0, topK);

    // ===== 步骤 7：生成推荐结果（包含推荐理由） =====
    const recommendations = topRecommendations.map((item, index) => ({
        rank: index + 1,                    // 排名
        prescriptionName: item.name,        // 方剂名称
        score: item.score,                  // 匹配分数（0-100）
        similarity: item.similarity.toFixed(4), // 原始相似度值
        reason: generateReason(constitution, normalizedSymptoms, item.name, item.score)
    }));

    // ===== 返回完整结果 =====
    return {
        success: true,
        constitution,                          // 用户体质
        inputSymptoms: symptoms,               // 原始症状输入
        normalizedSymptoms,                    // 标准化后的症状
        symptomMapping: normalizeResult.mapping,    // 症状映射详情
        unrecognizedSymptoms: normalizeResult.unrecognized, // 未识别的症状
        count: recommendations.length,
        recommendations
    };
}

// =========================================================================
//                         推荐理由生成
// =========================================================================

/**
 * 生成推荐理由（可解释性 AI）
 * 
 * 推荐系统不仅要给出结果，还要解释"为什么推荐这个方剂"。
 * 这对于医疗健康类应用尤为重要，可以增加用户信任。
 * 
 * @param {string} constitution - 用户体质
 * @param {string[]} symptoms - 标准化症状列表
 * @param {string} prescriptionName - 推荐的方剂名称
 * @param {number} score - 匹配分数
 * @returns {string} 推荐理由文本
 */
function generateReason(constitution, symptoms, prescriptionName, score) {
    // 构建理由的开头部分
    let reason = `根据您的${constitution}体质`;

    // 如果有症状，添加症状描述
    if (symptoms && symptoms.length > 0) {
        // 只显示前 3 个症状，避免理由过长
        const displaySymptoms = symptoms.slice(0, 3).join('、');
        const suffix = symptoms.length > 3 ? '等' : '';
        reason += `，结合您的症状（${displaySymptoms}${suffix}）`;
    }

    // 根据匹配分数添加不同程度的推荐语
    if (score >= 80) {
        reason += `，${prescriptionName}与您的情况高度匹配（匹配度${score}%）。`;
    } else if (score >= 60) {
        reason += `，${prescriptionName}对您的情况有较好的适用性（匹配度${score}%）。`;
    } else {
        reason += `，${prescriptionName}可作为参考（匹配度${score}%）。`;
    }

    return reason;
}

// =========================================================================
//                          辅助函数
// =========================================================================

/**
 * 获取标准症状列表（供前端使用）
 * 
 * 返回系统支持的所有标准症状，前端可以用于：
 * - 症状自动补全
 * - 症状选择器
 * - 输入验证
 * 
 * @returns {string[]} 标准症状列表
 */
function getStandardSymptomsList() {
    return standardSymptoms;
}

/**
 * 刷新嵌入缓存
 * 
 * 当重新训练嵌入后，需要调用此函数刷新缓存，
 * 否则推荐服务会继续使用旧的嵌入数据。
 * 
 * @returns {Object|null} 新加载的嵌入数据
 */
function refreshEmbeddingsCache() {
    embeddingsCache = null;  // 清空缓存
    return loadEmbeddings(); // 重新加载
}

// =========================================================================
//                           模块导出
// =========================================================================

module.exports = {
    // 嵌入数据管理
    loadEmbeddings,
    isEmbeddingAvailable,
    getEntityEmbedding,
    refreshEmbeddingsCache,

    // 推荐生成（主要接口）
    computeUserVector,
    generateEmbeddingRecommendation,

    // 辅助功能
    getStandardSymptomsList
};
