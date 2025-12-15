/**
 * TransE 知识图谱嵌入算法实现
 * 
 * TransE核心思想: 对于正确的三元组(h, r, t)，满足 h + r ≈ t
 * 通过训练学习实体和关系的向量表示
 */

/**
 * 向量运算工具函数
 */
const VectorUtils = {
    // 创建随机向量（均匀分布在[-bound, bound]）
    randomVector(dim, bound = 0.5) {
        const vec = new Array(dim);
        for (let i = 0; i < dim; i++) {
            vec[i] = (Math.random() * 2 - 1) * bound;
        }
        return vec;
    },

    // L2范数归一化
    normalize(vec) {
        const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
        if (norm === 0) return vec;
        return vec.map(v => v / norm);
    },

    // 向量加法
    add(vec1, vec2) {
        return vec1.map((v, i) => v + vec2[i]);
    },

    // 向量减法
    subtract(vec1, vec2) {
        return vec1.map((v, i) => v - vec2[i]);
    },

    // 向量乘标量
    scale(vec, scalar) {
        return vec.map(v => v * scalar);
    },

    // L1距离
    l1Distance(vec1, vec2) {
        return vec1.reduce((sum, v, i) => sum + Math.abs(v - vec2[i]), 0);
    },

    // L2距离
    l2Distance(vec1, vec2) {
        const diff = this.subtract(vec1, vec2);
        return Math.sqrt(diff.reduce((sum, v) => sum + v * v, 0));
    },

    // 余弦相似度
    cosineSimilarity(vec1, vec2) {
        const dotProduct = vec1.reduce((sum, v, i) => sum + v * vec2[i], 0);
        const norm1 = Math.sqrt(vec1.reduce((sum, v) => sum + v * v, 0));
        const norm2 = Math.sqrt(vec2.reduce((sum, v) => sum + v * v, 0));
        if (norm1 === 0 || norm2 === 0) return 0;
        return dotProduct / (norm1 * norm2);
    }
};

/**
 * TransE 模型类
 */
class TransE {
    /**
     * @param {number} entityCount - 实体数量
     * @param {number} relationCount - 关系数量
     * @param {Object} options - 配置选项
     */
    constructor(entityCount, relationCount, options = {}) {
        this.entityCount = entityCount;
        this.relationCount = relationCount;
        this.dim = options.dim || 50;              // 嵌入维度
        this.margin = options.margin || 1.0;       // 边距参数
        this.learningRate = options.learningRate || 0.01;
        this.distanceType = options.distanceType || 'L2'; // L1 or L2

        // 初始化嵌入向量
        this.entityEmbeddings = [];
        this.relationEmbeddings = [];
        this._initEmbeddings();
    }

    /**
     * 初始化嵌入向量
     */
    _initEmbeddings() {
        // 实体嵌入初始化（归一化）
        for (let i = 0; i < this.entityCount; i++) {
            const vec = VectorUtils.randomVector(this.dim, 6 / Math.sqrt(this.dim));
            this.entityEmbeddings.push(VectorUtils.normalize(vec));
        }

        // 关系嵌入初始化（归一化）
        for (let i = 0; i < this.relationCount; i++) {
            const vec = VectorUtils.randomVector(this.dim, 6 / Math.sqrt(this.dim));
            this.relationEmbeddings.push(VectorUtils.normalize(vec));
        }
    }

    /**
     * 计算三元组得分（距离越小越好）
     */
    score(headIdx, relationIdx, tailIdx) {
        const h = this.entityEmbeddings[headIdx];
        const r = this.relationEmbeddings[relationIdx];
        const t = this.entityEmbeddings[tailIdx];

        // h + r - t 的距离
        const predicted = VectorUtils.add(h, r);

        if (this.distanceType === 'L1') {
            return VectorUtils.l1Distance(predicted, t);
        } else {
            return VectorUtils.l2Distance(predicted, t);
        }
    }

    /**
     * 负采样：替换头或尾实体生成负样本
     */
    negativeSample(triplet) {
        const { head, relation, tail } = triplet;

        // 随机决定替换头还是尾
        if (Math.random() < 0.5) {
            // 替换头实体
            let newHead;
            do {
                newHead = Math.floor(Math.random() * this.entityCount);
            } while (newHead === head);
            return { head: newHead, relation, tail };
        } else {
            // 替换尾实体
            let newTail;
            do {
                newTail = Math.floor(Math.random() * this.entityCount);
            } while (newTail === tail);
            return { head, relation, tail: newTail };
        }
    }

    /**
     * 训练一步（单个三元组）
     */
    trainStep(posTriplet) {
        const negTriplet = this.negativeSample(posTriplet);

        // 计算正负样本得分
        const posScore = this.score(posTriplet.head, posTriplet.relation, posTriplet.tail);
        const negScore = this.score(negTriplet.head, negTriplet.relation, negTriplet.tail);

        // Margin-based ranking loss
        const loss = Math.max(0, this.margin + posScore - negScore);

        if (loss > 0) {
            // 梯度下降更新
            this._updateEmbeddings(posTriplet, negTriplet);
        }

        return loss;
    }

    /**
     * 更新嵌入向量
     */
    _updateEmbeddings(posTriplet, negTriplet) {
        const lr = this.learningRate;

        // 获取向量
        const h = this.entityEmbeddings[posTriplet.head];
        const r = this.relationEmbeddings[posTriplet.relation];
        const t = this.entityEmbeddings[posTriplet.tail];
        const h_neg = this.entityEmbeddings[negTriplet.head];
        const t_neg = this.entityEmbeddings[negTriplet.tail];

        // 计算梯度方向
        const pos_diff = VectorUtils.subtract(VectorUtils.add(h, r), t);
        const neg_diff = VectorUtils.subtract(VectorUtils.add(h_neg, r), t_neg);

        // 更新正样本（减小距离）
        for (let i = 0; i < this.dim; i++) {
            const grad = pos_diff[i] > 0 ? 1 : -1;
            h[i] -= lr * grad;
            t[i] += lr * grad;
        }

        // 更新负样本（增大距离）
        for (let i = 0; i < this.dim; i++) {
            const grad = neg_diff[i] > 0 ? 1 : -1;
            h_neg[i] += lr * grad;
            t_neg[i] -= lr * grad;
        }

        // 归一化实体嵌入
        this.entityEmbeddings[posTriplet.head] = VectorUtils.normalize(h);
        this.entityEmbeddings[posTriplet.tail] = VectorUtils.normalize(t);
        this.entityEmbeddings[negTriplet.head] = VectorUtils.normalize(h_neg);
        this.entityEmbeddings[negTriplet.tail] = VectorUtils.normalize(t_neg);
    }

    /**
     * 训练模型
     * @param {Array} triplets - 三元组列表 [{head, relation, tail}, ...]
     * @param {number} epochs - 训练轮数
     * @param {Function} callback - 每轮回调函数
     */
    train(triplets, epochs = 500, callback = null) {
        console.log(`开始训练 TransE 模型...`);
        console.log(`实体数: ${this.entityCount}, 关系数: ${this.relationCount}, 维度: ${this.dim}`);
        console.log(`三元组数: ${triplets.length}, 训练轮数: ${epochs}`);

        for (let epoch = 0; epoch < epochs; epoch++) {
            let totalLoss = 0;

            // 打乱训练数据
            const shuffled = [...triplets].sort(() => Math.random() - 0.5);

            for (const triplet of shuffled) {
                totalLoss += this.trainStep(triplet);
            }

            const avgLoss = totalLoss / triplets.length;

            // 每100轮输出一次
            if ((epoch + 1) % 100 === 0 || epoch === 0) {
                console.log(`Epoch ${epoch + 1}/${epochs}, Avg Loss: ${avgLoss.toFixed(4)}`);
            }

            if (callback) {
                callback(epoch, avgLoss);
            }
        }

        console.log('训练完成！');
    }

    /**
     * 获取实体嵌入向量
     */
    getEntityEmbedding(entityIdx) {
        return this.entityEmbeddings[entityIdx];
    }

    /**
     * 获取关系嵌入向量
     */
    getRelationEmbedding(relationIdx) {
        return this.relationEmbeddings[relationIdx];
    }

    /**
     * 计算两个实体的相似度
     */
    entitySimilarity(idx1, idx2) {
        return VectorUtils.cosineSimilarity(
            this.entityEmbeddings[idx1],
            this.entityEmbeddings[idx2]
        );
    }

    /**
     * 查找与给定实体最相似的实体
     */
    findSimilarEntities(entityIdx, topK = 5) {
        const targetVec = this.entityEmbeddings[entityIdx];
        const similarities = [];

        for (let i = 0; i < this.entityCount; i++) {
            if (i !== entityIdx) {
                const sim = VectorUtils.cosineSimilarity(targetVec, this.entityEmbeddings[i]);
                similarities.push({ index: i, similarity: sim });
            }
        }

        // 按相似度降序排序
        similarities.sort((a, b) => b.similarity - a.similarity);

        return similarities.slice(0, topK);
    }

    /**
     * 导出模型参数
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
     * 从导出的参数加载模型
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
        model.entityEmbeddings = data.entityEmbeddings;
        model.relationEmbeddings = data.relationEmbeddings;
        return model;
    }
}

module.exports = {
    TransE,
    VectorUtils
};
