/**
 * =========================================================================
 *                TransE 知识图谱嵌入算法 (TransE Knowledge Graph Embedding)
 * =========================================================================
 * 
 * 【什么是 TransE？】
 * TransE（Translating Embeddings）是一种经典的知识图谱嵌入算法，由 Bordes 等人于 2013 年提出。
 * 它的核心思想非常简洁优雅：将知识图谱中的实体和关系都映射到低维向量空间中，
 * 使得对于正确的三元组 (h, r, t)（头实体、关系、尾实体），满足：
 * 
 *                            h + r ≈ t
 * 
 * 即：头实体向量 + 关系向量 ≈ 尾实体向量
 * 
 * 【直观理解】
 * 可以把关系 r 理解为从头实体 h 到尾实体 t 的"翻译"或"平移"操作。
 * 例如：
 *   - 向量("四君子汤") + 向量("适合") ≈ 向量("气虚质")
 *   - 向量("人参") + 向量("归经") ≈ 向量("脾")
 * 
 * 【为什么使用 TransE？】
 * 1. 简单高效：计算复杂度低，适合大规模知识图谱
 * 2. 语义编码：学习到的向量能够捕捉实体间的语义关联
 * 3. 推理能力：可以预测缺失的三元组，发现隐含知识
 * 4. 相似度计算：可以通过向量距离计算实体相似度，用于推荐系统
 * 
 * 【训练过程】
 * 采用 Margin-based Ranking Loss（基于边距的排序损失函数）：
 * 
 *   L = max(0, margin + d(h+r, t) - d(h'+r, t'))
 * 
 * 其中：
 *   - (h, r, t) 是正样本（真实的三元组）
 *   - (h', r, t') 是负样本（通过替换头或尾实体构造的错误三元组）
 *   - d() 是距离函数（L1 或 L2 距离）
 *   - margin 是边距参数（通常为 1.0）
 * 
 * 训练目标：让正样本的距离尽可能小，负样本的距离尽可能大。
 * 
 * 【在本项目中的应用】
 * TransE 用于学习中医药知识的向量表示，包括：
 * - 药材向量：编码药材的属性和功效
 * - 方剂向量：编码方剂的组成和主治
 * - 症状向量：编码症状所属的体质类型
 * - 体质向量：编码体质的特征
 * 
 * 这些向量将用于推荐服务，通过计算用户画像与方剂的相似度来生成个性化推荐。
 */

// =========================================================================
//                        向量运算工具模块
// =========================================================================

/**
 * VectorUtils - 向量运算工具集
 * 
 * 提供 TransE 算法所需的各种向量运算，包括：
 * - 向量初始化
 * - 向量归一化
 * - 向量加减法
 * - 距离计算
 * - 相似度计算
 */
const VectorUtils = {
    /**
     * 创建随机向量
     * 
     * 使用均匀分布在 [-bound, bound] 范围内初始化向量。
     * 这是模型训练的起点，后续通过训练逐步调整。
     * 
     * @param {number} dim - 向量维度
     * @param {number} bound - 初始值范围边界（默认 0.5）
     * @returns {number[]} 随机初始化的向量
     */
    randomVector(dim, bound = 0.5) {
        const vec = new Array(dim);
        for (let i = 0; i < dim; i++) {
            // 生成 [-bound, bound] 范围内的随机数
            vec[i] = (Math.random() * 2 - 1) * bound;
        }
        return vec;
    },

    /**
     * L2 范数归一化（单位向量化）
     * 
     * 将向量缩放到单位长度（模为 1），公式：v' = v / ||v||₂
     * 
     * 为什么要归一化？
     * 1. 防止向量模长无限增长
     * 2. 使不同实体的向量具有可比性
     * 3. 提高训练稳定性
     * 
     * @param {number[]} vec - 输入向量
     * @returns {number[]} 归一化后的向量
     */
    normalize(vec) {
        // 计算 L2 范数：||v||₂ = sqrt(v₁² + v₂² + ... + vₙ²)
        const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
        if (norm === 0) return vec; // 避免除以零
        return vec.map(v => v / norm);
    },

    /**
     * 向量加法
     * 
     * 逐元素相加：(a₁+b₁, a₂+b₂, ..., aₙ+bₙ)
     * 在 TransE 中用于计算 h + r
     * 
     * @param {number[]} vec1 - 第一个向量
     * @param {number[]} vec2 - 第二个向量
     * @returns {number[]} 相加结果
     */
    add(vec1, vec2) {
        return vec1.map((v, i) => v + vec2[i]);
    },

    /**
     * 向量减法
     * 
     * 逐元素相减：(a₁-b₁, a₂-b₂, ..., aₙ-bₙ)
     * 在 TransE 中用于计算 (h + r) - t
     * 
     * @param {number[]} vec1 - 被减向量
     * @param {number[]} vec2 - 减向量
     * @returns {number[]} 相减结果
     */
    subtract(vec1, vec2) {
        return vec1.map((v, i) => v - vec2[i]);
    },

    /**
     * 向量标量乘法
     * 
     * 每个元素乘以标量：(s*v₁, s*v₂, ..., s*vₙ)
     * 用于学习率缩放等操作
     * 
     * @param {number[]} vec - 输入向量
     * @param {number} scalar - 标量
     * @returns {number[]} 缩放后的向量
     */
    scale(vec, scalar) {
        return vec.map(v => v * scalar);
    },

    /**
     * L1 距离（曼哈顿距离）
     * 
     * 计算公式：d(a,b) = |a₁-b₁| + |a₂-b₂| + ... + |aₙ-bₙ|
     * 
     * 几何意义：在网格城市中从 A 点走到 B 点的最短路径长度
     * 
     * @param {number[]} vec1 - 向量 1
     * @param {number[]} vec2 - 向量 2
     * @returns {number} L1 距离值
     */
    l1Distance(vec1, vec2) {
        return vec1.reduce((sum, v, i) => sum + Math.abs(v - vec2[i]), 0);
    },

    /**
     * L2 距离（欧几里得距离）
     * 
     * 计算公式：d(a,b) = sqrt((a₁-b₁)² + (a₂-b₂)² + ... + (aₙ-bₙ)²)
     * 
     * 几何意义：两点之间的直线距离
     * 在 TransE 中常用 L2 距离作为评分函数
     * 
     * @param {number[]} vec1 - 向量 1
     * @param {number[]} vec2 - 向量 2
     * @returns {number} L2 距离值
     */
    l2Distance(vec1, vec2) {
        const diff = this.subtract(vec1, vec2);
        return Math.sqrt(diff.reduce((sum, v) => sum + v * v, 0));
    },

    /**
     * 余弦相似度
     * 
     * 计算公式：cos(θ) = (a·b) / (||a||₂ * ||b||₂)
     * 
     * 范围：[-1, 1]
     *   - 1 表示方向完全相同
     *   - 0 表示正交（无关）
     *   - -1 表示方向完全相反
     * 
     * 在推荐系统中，余弦相似度常用于衡量用户画像与物品的匹配程度
     * 
     * @param {number[]} vec1 - 向量 1
     * @param {number[]} vec2 - 向量 2
     * @returns {number} 余弦相似度值
     */
    cosineSimilarity(vec1, vec2) {
        // 计算点积：a·b = a₁b₁ + a₂b₂ + ... + aₙbₙ
        const dotProduct = vec1.reduce((sum, v, i) => sum + v * vec2[i], 0);

        // 计算各向量的 L2 范数
        const norm1 = Math.sqrt(vec1.reduce((sum, v) => sum + v * v, 0));
        const norm2 = Math.sqrt(vec2.reduce((sum, v) => sum + v * v, 0));

        // 避免除以零
        if (norm1 === 0 || norm2 === 0) return 0;

        return dotProduct / (norm1 * norm2);
    }
};

// =========================================================================
//                           TransE 模型类
// =========================================================================

/**
 * TransE 模型实现
 * 
 * 这是知识图谱嵌入的核心类，负责：
 * 1. 初始化实体和关系的嵌入向量
 * 2. 计算三元组得分（距离）
 * 3. 生成负样本（负采样）
 * 4. 执行训练步骤（梯度下降更新）
 * 5. 导出/加载模型参数
 */
class TransE {
    /**
     * 构造函数 - 初始化 TransE 模型
     * 
     * @param {number} entityCount - 实体总数（决定需要学习多少个实体向量）
     * @param {number} relationCount - 关系类型数（决定需要学习多少个关系向量）
     * @param {Object} options - 超参数配置
     * @param {number} options.dim - 嵌入维度（默认 50，越大表达能力越强但计算量越大）
     * @param {number} options.margin - 边距参数（默认 1.0，控制正负样本的区分度）
     * @param {number} options.learningRate - 学习率（默认 0.01，控制每次更新的步长）
     * @param {string} options.distanceType - 距离类型（'L1' 或 'L2'，默认 'L2'）
     */
    constructor(entityCount, relationCount, options = {}) {
        this.entityCount = entityCount;
        this.relationCount = relationCount;

        // 超参数设置
        this.dim = options.dim || 50;                   // 嵌入维度
        this.margin = options.margin || 1.0;            // 边距参数 γ
        this.learningRate = options.learningRate || 0.01; // 学习率 α
        this.distanceType = options.distanceType || 'L2'; // 距离类型

        // 嵌入向量存储
        this.entityEmbeddings = [];    // 实体嵌入矩阵 [entityCount × dim]
        this.relationEmbeddings = [];  // 关系嵌入矩阵 [relationCount × dim]

        // 初始化嵌入向量
        this._initEmbeddings();
    }

    /**
     * 初始化嵌入向量（私有方法）
     * 
     * 使用 Xavier 初始化策略：将初始值范围设为 6/sqrt(dim)
     * 这有助于保持梯度在合理范围内，加速收敛
     */
    _initEmbeddings() {
        // 计算初始化边界
        const bound = 6 / Math.sqrt(this.dim);

        // 初始化实体嵌入（每个实体一个向量，并归一化）
        for (let i = 0; i < this.entityCount; i++) {
            const vec = VectorUtils.randomVector(this.dim, bound);
            this.entityEmbeddings.push(VectorUtils.normalize(vec));
        }

        // 初始化关系嵌入（每种关系一个向量，并归一化）
        for (let i = 0; i < this.relationCount; i++) {
            const vec = VectorUtils.randomVector(this.dim, bound);
            this.relationEmbeddings.push(VectorUtils.normalize(vec));
        }
    }

    /**
     * 计算三元组得分（TransE 核心公式）
     * 
     * 得分 = ||h + r - t||（距离越小越好）
     * 
     * 对于正确的三元组，h + r 应该接近 t，因此距离应该很小。
     * 对于错误的三元组，h + r 应该远离 t，因此距离应该很大。
     * 
     * @param {number} headIdx - 头实体索引
     * @param {number} relationIdx - 关系索引
     * @param {number} tailIdx - 尾实体索引
     * @returns {number} 得分（距离值，越小表示越可信）
     */
    score(headIdx, relationIdx, tailIdx) {
        // 获取嵌入向量
        const h = this.entityEmbeddings[headIdx];       // 头实体向量
        const r = this.relationEmbeddings[relationIdx]; // 关系向量
        const t = this.entityEmbeddings[tailIdx];       // 尾实体向量

        // 计算 h + r（预测的尾实体位置）
        const predicted = VectorUtils.add(h, r);

        // 计算预测位置与实际尾实体的距离
        if (this.distanceType === 'L1') {
            return VectorUtils.l1Distance(predicted, t);
        } else {
            return VectorUtils.l2Distance(predicted, t);
        }
    }

    /**
     * 负采样（生成负样本）
     * 
     * 负采样是对比学习的核心技术。对于每个正样本（真实三元组），
     * 我们通过替换头实体或尾实体来构造负样本（虚假三元组）。
     * 
     * 例如：
     *   正样本：(四君子汤, 适合, 气虚质)
     *   负样本：(四君子汤, 适合, 阴虚质) ← 替换尾实体
     *        或 (麻黄汤, 适合, 气虚质) ← 替换头实体
     * 
     * @param {Object} triplet - 正样本三元组 {head, relation, tail}
     * @returns {Object} 负样本三元组
     */
    negativeSample(triplet) {
        const { head, relation, tail } = triplet;

        // 随机决定替换头实体还是尾实体（各 50% 概率）
        if (Math.random() < 0.5) {
            // 替换头实体
            let newHead;
            do {
                newHead = Math.floor(Math.random() * this.entityCount);
            } while (newHead === head); // 确保新实体与原实体不同
            return { head: newHead, relation, tail };
        } else {
            // 替换尾实体
            let newTail;
            do {
                newTail = Math.floor(Math.random() * this.entityCount);
            } while (newTail === tail); // 确保新实体与原实体不同
            return { head, relation, tail: newTail };
        }
    }

    /**
     * 单步训练（处理一个三元组）
     * 
     * 【训练流程】
     * 1. 为正样本生成一个负样本
     * 2. 计算正负样本的得分（距离）
     * 3. 计算 Margin-based Ranking Loss
     * 4. 如果 loss > 0，执行梯度更新
     * 
     * 【损失函数】
     * L = max(0, γ + d(h+r, t) - d(h'+r, t'))
     * 
     * 其中 γ 是边距参数，目标是让正样本距离比负样本距离小至少 γ
     * 
     * @param {Object} posTriplet - 正样本三元组
     * @returns {number} 本次训练的损失值
     */
    trainStep(posTriplet) {
        // 步骤 1：生成负样本
        const negTriplet = this.negativeSample(posTriplet);

        // 步骤 2：计算正负样本得分（距离）
        const posScore = this.score(posTriplet.head, posTriplet.relation, posTriplet.tail);
        const negScore = this.score(negTriplet.head, negTriplet.relation, negTriplet.tail);

        // 步骤 3：计算 Margin-based Ranking Loss
        // 当 posScore < negScore - margin 时，loss = 0，无需更新
        // 否则需要调整向量，让正样本距离变小，负样本距离变大
        const loss = Math.max(0, this.margin + posScore - negScore);

        // 步骤 4：如果有损失，执行梯度更新
        if (loss > 0) {
            this._updateEmbeddings(posTriplet, negTriplet);
        }

        return loss;
    }

    /**
     * 更新嵌入向量（梯度下降）
     * 
     * 这是 TransE 训练的核心：通过调整向量位置来优化目标函数
     * 
     * 【更新策略】
     * 对于正样本 (h, r, t)：
     *   - 减小 ||h + r - t||，即让 h 和 t 更接近 h + r 的预测位置
     *   - h ← h - α * ∂L/∂h
     *   - t ← t + α * ∂L/∂t
     * 
     * 对于负样本 (h', r, t')：
     *   - 增大 ||h' + r - t'||，即让负样本远离正确位置
     *   - h' ← h' + α * ∂L/∂h'
     *   - t' ← t' - α * ∂L/∂t'
     * 
     * @param {Object} posTriplet - 正样本三元组
     * @param {Object} negTriplet - 负样本三元组
     */
    _updateEmbeddings(posTriplet, negTriplet) {
        const lr = this.learningRate;

        // 获取相关向量
        const h = this.entityEmbeddings[posTriplet.head];
        const r = this.relationEmbeddings[posTriplet.relation];
        const t = this.entityEmbeddings[posTriplet.tail];
        const h_neg = this.entityEmbeddings[negTriplet.head];
        const t_neg = this.entityEmbeddings[negTriplet.tail];

        // 计算梯度方向
        // pos_diff = (h + r) - t，即正样本的偏差向量
        const pos_diff = VectorUtils.subtract(VectorUtils.add(h, r), t);
        // neg_diff = (h' + r) - t'，即负样本的偏差向量
        const neg_diff = VectorUtils.subtract(VectorUtils.add(h_neg, r), t_neg);

        // 更新正样本相关向量（减小距离）
        for (let i = 0; i < this.dim; i++) {
            const grad = pos_diff[i] > 0 ? 1 : -1; // 符号函数，简化梯度计算
            h[i] -= lr * grad;  // 头实体向预测目标移动
            t[i] += lr * grad;  // 尾实体向头实体+关系的位置移动
        }

        // 更新负样本相关向量（增大距离）
        for (let i = 0; i < this.dim; i++) {
            const grad = neg_diff[i] > 0 ? 1 : -1;
            h_neg[i] += lr * grad;  // 负样本头实体远离
            t_neg[i] -= lr * grad;  // 负样本尾实体远离
        }

        // 重新归一化实体嵌入（保持向量为单位向量）
        this.entityEmbeddings[posTriplet.head] = VectorUtils.normalize(h);
        this.entityEmbeddings[posTriplet.tail] = VectorUtils.normalize(t);
        this.entityEmbeddings[negTriplet.head] = VectorUtils.normalize(h_neg);
        this.entityEmbeddings[negTriplet.tail] = VectorUtils.normalize(t_neg);
    }

    /**
     * 完整训练过程
     * 
     * 【训练策略】
     * - 每个 epoch 遍历所有三元组一次
     * - 每次遍历前打乱数据顺序（随机梯度下降）
     * - 记录并定期输出平均损失，监控收敛情况
     * 
     * @param {Array} triplets - 三元组列表 [{head, relation, tail}, ...]
     * @param {number} epochs - 训练轮数（默认 500）
     * @param {Function} callback - 每轮结束后的回调函数
     */
    train(triplets, epochs = 500, callback = null) {
        console.log(`开始训练 TransE 模型...`);
        console.log(`实体数: ${this.entityCount}, 关系数: ${this.relationCount}, 维度: ${this.dim}`);
        console.log(`三元组数: ${triplets.length}, 训练轮数: ${epochs}`);

        for (let epoch = 0; epoch < epochs; epoch++) {
            let totalLoss = 0;

            // 打乱训练数据顺序（Shuffle）
            // 这是随机梯度下降（SGD）的标准做法，有助于跳出局部最优
            const shuffled = [...triplets].sort(() => Math.random() - 0.5);

            // 遍历所有三元组进行训练
            for (const triplet of shuffled) {
                totalLoss += this.trainStep(triplet);
            }

            // 计算平均损失
            const avgLoss = totalLoss / triplets.length;

            // 定期输出训练进度（每 100 轮或第一轮）
            if ((epoch + 1) % 100 === 0 || epoch === 0) {
                console.log(`Epoch ${epoch + 1}/${epochs}, Avg Loss: ${avgLoss.toFixed(4)}`);
            }

            // 执行回调（可用于记录训练曲线等）
            if (callback) {
                callback(epoch, avgLoss);
            }
        }

        console.log('训练完成！');
    }

    /**
     * 获取实体的嵌入向量
     * 
     * @param {number} entityIdx - 实体索引
     * @returns {number[]} 嵌入向量
     */
    getEntityEmbedding(entityIdx) {
        return this.entityEmbeddings[entityIdx];
    }

    /**
     * 获取关系的嵌入向量
     * 
     * @param {number} relationIdx - 关系索引
     * @returns {number[]} 嵌入向量
     */
    getRelationEmbedding(relationIdx) {
        return this.relationEmbeddings[relationIdx];
    }

    /**
     * 计算两个实体之间的相似度
     * 
     * 使用余弦相似度衡量两个实体在语义空间中的接近程度。
     * 相似度越高，表示两个实体在功效、属性等方面越相似。
     * 
     * @param {number} idx1 - 实体 1 索引
     * @param {number} idx2 - 实体 2 索引
     * @returns {number} 余弦相似度 [-1, 1]
     */
    entitySimilarity(idx1, idx2) {
        return VectorUtils.cosineSimilarity(
            this.entityEmbeddings[idx1],
            this.entityEmbeddings[idx2]
        );
    }

    /**
     * 查找与给定实体最相似的实体
     * 
     * 这是推荐系统的基础功能：
     * - 找相似症状：用于症状扩展
     * - 找相似方剂：用于替代推荐
     * - 找相似体质：用于体质关联分析
     * 
     * @param {number} entityIdx - 目标实体索引
     * @param {number} topK - 返回最相似的 K 个实体
     * @returns {Array} 相似实体列表 [{index, similarity}, ...]
     */
    findSimilarEntities(entityIdx, topK = 5) {
        const targetVec = this.entityEmbeddings[entityIdx];
        const similarities = [];

        // 计算与所有其他实体的相似度
        for (let i = 0; i < this.entityCount; i++) {
            if (i !== entityIdx) { // 排除自身
                const sim = VectorUtils.cosineSimilarity(targetVec, this.entityEmbeddings[i]);
                similarities.push({ index: i, similarity: sim });
            }
        }

        // 按相似度降序排序
        similarities.sort((a, b) => b.similarity - a.similarity);

        // 返回 Top-K
        return similarities.slice(0, topK);
    }

    /**
     * 导出模型参数
     * 
     * 将训练好的模型参数导出为 JSON 格式，便于保存和加载。
     * 
     * @returns {Object} 模型参数对象
     */
    exportModel() {
        return {
            config: {
                entityCount: this.entityCount,
                relationCount: this.relationCount,
                dim: this.dim,
                margin: this.margin,
                distanceType: this.distanceType
            },
            entityEmbeddings: this.entityEmbeddings,
            relationEmbeddings: this.relationEmbeddings
        };
    }

    /**
     * 从导出的参数加载模型（静态方法）
     * 
     * @param {Object} data - 导出的模型参数
     * @returns {TransE} 加载后的 TransE 模型实例
     */
    static loadModel(data) {
        const model = new TransE(
            data.config.entityCount,
            data.config.relationCount,
            {
                dim: data.config.dim,
                margin: data.config.margin,
                distanceType: data.config.distanceType
            }
        );
        // 覆盖随机初始化的嵌入，使用训练好的嵌入
        model.entityEmbeddings = data.entityEmbeddings;
        model.relationEmbeddings = data.relationEmbeddings;
        return model;
    }
}

// 导出模块
module.exports = {
    TransE,
    VectorUtils
};
