/**
 * =========================================================================
 *                 知识图谱嵌入训练脚本 (Embedding Training Script)
 * =========================================================================
 * 
 * 【脚本功能】
 * 这是知识图谱嵌入训练的入口脚本，负责协调整个训练流程：
 * 1. 构建知识图谱（调用 kgData.js）
 * 2. 验证数据完整性
 * 3. 训练 TransE 模型（调用 transE.js）
 * 4. 保存训练好的嵌入向量到 embeddings.json
 * 5. 测试嵌入效果（相似度计算验证）
 * 
 * 【使用方法】
 * 
 *   # 完整训练流程（构建图谱 + 训练 + 保存）
 *   node src/knowledge-graph/trainEmbedding.js
 * 
 *   # 仅验证数据（不训练）
 *   node src/knowledge-graph/trainEmbedding.js --validate
 * 
 * 【训练结果】
 * 训练完成后会在当前目录生成 embeddings.json 文件，包含：
 * - 所有实体的嵌入向量（药材、方剂、症状、体质等）
 * - 所有关系的嵌入向量
 * - 实体和关系的索引映射
 * 
 * 这个文件将被 recommendService.js 加载，用于生成个性化推荐。
 * 
 * 【训练参数说明】
 * - dim = 50: 嵌入维度，决定每个实体/关系用多少个数字表示
 * - epochs = 500: 训练轮数，每轮遍历所有三元组一次
 * - learningRate = 0.01: 学习率，控制每次更新的步长
 * - margin = 1.0: 边距参数，控制正负样本的区分度
 */

const fs = require('fs');
const path = require('path');
const { buildKnowledgeGraph, printStats } = require('./kgData');
const { TransE } = require('./transE');

// =========================================================================
//                              配置常量
// =========================================================================

// 输出目录（与本脚本同目录）
const OUTPUT_DIR = path.join(__dirname);

// 知识图谱数据文件路径（可选，用于保存中间结果）
const KG_DATA_PATH = path.join(OUTPUT_DIR, 'kgData.json');

// 嵌入向量输出路径（这是最重要的输出文件）
const EMBEDDINGS_PATH = path.join(OUTPUT_DIR, 'embeddings.json');

// =========================================================================
//                           数据验证函数
// =========================================================================

/**
 * 验证知识图谱数据的完整性和正确性
 * 
 * 在开始训练之前，必须确保数据符合以下条件：
 * 1. 实体数量大于 0
 * 2. 三元组数量大于 0
 * 3. 所有三元组的索引都是有效的
 * 4. 存在方剂数据（推荐系统的核心目标）
 * 
 * @param {Object} kg - 知识图谱对象
 * @returns {boolean} 验证是否通过
 */
function validateKnowledgeGraph(kg) {
    console.log('\n========== 验证知识图谱数据 ==========');

    let isValid = true;

    // 检查 1：实体数量
    if (kg.entities.count === 0) {
        console.error('❌ 错误: 没有实体');
        isValid = false;
    } else {
        console.log(`✓ 实体数量: ${kg.entities.count}`);
    }

    // 检查 2：三元组数量
    if (kg.triplets.count === 0) {
        console.error('❌ 错误: 没有三元组');
        isValid = false;
    } else {
        console.log(`✓ 三元组数量: ${kg.triplets.count}`);
    }

    // 检查 3：索引一致性
    // 确保所有三元组的头实体索引、尾实体索引都在有效范围内
    const invalidTriplets = kg.triplets.indexed.filter(t =>
        t.head === undefined || t.relation === undefined || t.tail === undefined ||
        t.head < 0 || t.head >= kg.entities.count ||
        t.tail < 0 || t.tail >= kg.entities.count
    );

    if (invalidTriplets.length > 0) {
        console.error(`❌ 错误: ${invalidTriplets.length} 个无效三元组`);
        isValid = false;
    } else {
        console.log('✓ 所有三元组索引有效');
    }

    // 检查 4：方剂数量（推荐系统必须有方剂才能工作）
    const prescriptionCount = kg.entities.byType.prescriptions.length;
    if (prescriptionCount === 0) {
        console.error('❌ 错误: 没有方剂数据');
        isValid = false;
    } else {
        console.log(`✓ 方剂数量: ${prescriptionCount}`);
    }

    console.log('======================================\n');

    return isValid;
}

// =========================================================================
//                           模型训练函数
// =========================================================================

/**
 * 训练 TransE 嵌入模型
 * 
 * 【训练流程】
 * 1. 创建 TransE 模型实例（初始化随机向量）
 * 2. 准备训练数据（索引形式的三元组）
 * 3. 执行训练循环（多轮迭代）
 * 4. 返回训练好的模型
 * 
 * @param {Object} kg - 知识图谱对象
 * @param {Object} options - 训练超参数
 * @param {number} options.dim - 嵌入维度
 * @param {number} options.epochs - 训练轮数
 * @param {number} options.learningRate - 学习率
 * @param {number} options.margin - 边距参数
 * @returns {TransE} 训练好的模型
 */
function trainModel(kg, options = {}) {
    const {
        dim = 50,           // 默认 50 维（兼顾效果和效率）
        epochs = 500,       // 默认 500 轮（足够收敛）
        learningRate = 0.01,// 默认 0.01（标准选择）
        margin = 1.0        // 默认 1.0（常用值）
    } = options;

    // 步骤 1：创建 TransE 模型
    const model = new TransE(
        kg.entities.count,   // 实体总数
        kg.relations.count,  // 关系类型数
        { dim, learningRate, margin }
    );

    // 步骤 2：准备训练数据
    // 将索引三元组转换为模型所需的格式
    const triplets = kg.triplets.indexed.map(t => ({
        head: t.head,
        relation: t.relation,
        tail: t.tail
    }));

    // 步骤 3：执行训练
    model.train(triplets, epochs);

    return model;
}

// =========================================================================
//                         嵌入向量保存函数
// =========================================================================

/**
 * 保存训练好的嵌入向量到 JSON 文件
 * 
 * 输出文件结构：
 * {
 *   config: { dim, entityCount, relationCount },
 *   entities: { list, toIndex, byType },
 *   relations: { list, toIndex },
 *   embeddings: {
 *     entities: { "人参": [0.1, 0.2, ...], "黄芪": [...], ... },
 *     relations: { "contains": [...], "treats": [...], ... }
 *   },
 *   metadata: { trainedAt, version }
 * }
 * 
 * @param {TransE} model - 训练好的模型
 * @param {Object} kg - 知识图谱对象
 * @param {string} outputPath - 输出文件路径
 */
function saveEmbeddings(model, kg, outputPath) {
    // 构建 "实体名称 -> 嵌入向量" 的映射
    // 使用名称作为 key，方便后续通过实体名查找向量
    const entityEmbeddings = {};
    for (let i = 0; i < kg.entities.count; i++) {
        const entityName = kg.entities.list[i];
        entityEmbeddings[entityName] = model.getEntityEmbedding(i);
    }

    // 构建 "关系类型 -> 嵌入向量" 的映射
    const relationEmbeddings = {};
    for (let i = 0; i < kg.relations.count; i++) {
        const relationName = kg.relations.list[i];
        relationEmbeddings[relationName] = model.getRelationEmbedding(i);
    }

    // 组装最终输出数据
    const data = {
        // 模型配置
        config: {
            dim: model.dim,
            entityCount: model.entityCount,
            relationCount: model.relationCount
        },
        // 实体信息（包含名称列表和索引映射）
        entities: {
            list: kg.entities.list,
            toIndex: kg.entities.toIndex,
            byType: kg.entities.byType  // 按类型分组，便于推荐服务使用
        },
        // 关系信息
        relations: {
            list: kg.relations.list,
            toIndex: kg.relations.toIndex
        },
        // 嵌入向量（核心数据）
        embeddings: {
            entities: entityEmbeddings,
            relations: relationEmbeddings
        },
        // 元数据
        metadata: {
            trainedAt: new Date().toISOString(),
            version: '1.0.0'
        }
    };

    // 写入文件（格式化 JSON，便于查看）
    fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`\n嵌入向量已保存到: ${outputPath}`);
}

// =========================================================================
//                              主函数
// =========================================================================

/**
 * 训练脚本主函数
 * 
 * 【完整流程】
 * 步骤 1: 构建知识图谱 - 从原始数据提取实体和关系
 * 步骤 2: 验证数据 - 确保数据完整有效
 * 步骤 3: 训练模型 - 使用 TransE 学习嵌入向量
 * 步骤 4: 保存结果 - 将嵌入向量写入文件
 * 步骤 5: 效果测试 - 验证相似度计算是否合理
 */
async function main() {
    // 解析命令行参数
    const args = process.argv.slice(2);
    const validateOnly = args.includes('--validate');

    console.log('========================================');
    console.log('  中医药知识图谱嵌入训练');
    console.log('========================================\n');

    // ===== 步骤 1: 构建知识图谱 =====
    console.log('步骤 1: 构建知识图谱...');
    const kg = buildKnowledgeGraph();
    printStats(kg);  // 打印统计信息

    // ===== 步骤 2: 验证数据 =====
    console.log('步骤 2: 验证数据...');
    const isValid = validateKnowledgeGraph(kg);

    if (!isValid) {
        console.error('数据验证失败，请检查数据文件');
        process.exit(1);  // 非零退出码表示失败
    }

    // 如果只是验证模式，到此结束
    if (validateOnly) {
        console.log('验证模式完成');
        return;
    }

    // ===== 步骤 3: 训练 TransE 模型 =====
    console.log('步骤 3: 训练 TransE 模型...');
    const model = trainModel(kg, {
        dim: 50,            // 50 维向量
        epochs: 500,        // 500 轮训练
        learningRate: 0.01, // 学习率 0.01
        margin: 1.0         // 边距 1.0
    });

    // ===== 步骤 4: 保存嵌入向量 =====
    console.log('\n步骤 4: 保存嵌入向量...');
    saveEmbeddings(model, kg, EMBEDDINGS_PATH);

    // ===== 步骤 5: 测试相似度 =====
    console.log('\n步骤 5: 测试相似度...');
    testSimilarity(model, kg);

    console.log('\n========================================');
    console.log('  训练完成！');
    console.log('========================================');
}

// =========================================================================
//                         相似度测试函数
// =========================================================================

/**
 * 测试相似度计算效果
 * 
 * 通过几个典型实体验证嵌入质量：
 * - 气虚质：应该与补气类方剂和症状相似
 * - 四君子汤：应该与补气类方剂和气虚相关症状相似
 * - 气短乏力：应该与气虚质和相关症状相似
 * 
 * 如果相似度结果符合中医理论，说明嵌入学习成功
 * 
 * @param {TransE} model - 训练好的模型
 * @param {Object} kg - 知识图谱对象
 */
function testSimilarity(model, kg) {
    // 选择几个具有代表性的实体进行测试
    const testEntities = ['气虚质', '四君子汤', '气短乏力'];

    for (const entityName of testEntities) {
        const idx = kg.entities.toIndex[entityName];

        if (idx !== undefined) {
            console.log(`\n"${entityName}" 最相似的实体:`);

            // 找出最相似的 5 个实体
            const similar = model.findSimilarEntities(idx, 5);

            // 输出结果
            similar.forEach((item, rank) => {
                const name = kg.entities.list[item.index];
                console.log(`  ${rank + 1}. ${name} (相似度: ${item.similarity.toFixed(4)})`);
            });
        }
    }
}

// =========================================================================
//                           脚本入口
// =========================================================================

// 运行主函数，捕获并打印任何错误
main().catch(console.error);
