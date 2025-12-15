/**
 * 知识图谱嵌入训练脚本
 * 
 * 使用方法:
 * node src/knowledge-graph/trainEmbedding.js          # 训练并保存模型
 * node src/knowledge-graph/trainEmbedding.js --validate  # 仅验证数据
 */

const fs = require('fs');
const path = require('path');
const { buildKnowledgeGraph, printStats } = require('./kgData');
const { TransE } = require('./transE');

// 输出路径
const OUTPUT_DIR = path.join(__dirname);
const KG_DATA_PATH = path.join(OUTPUT_DIR, 'kgData.json');
const EMBEDDINGS_PATH = path.join(OUTPUT_DIR, 'embeddings.json');

/**
 * 验证知识图谱数据
 */
function validateKnowledgeGraph(kg) {
    console.log('\n========== 验证知识图谱数据 ==========');

    let isValid = true;

    // 检查实体数量
    if (kg.entities.count === 0) {
        console.error('❌ 错误: 没有实体');
        isValid = false;
    } else {
        console.log(`✓ 实体数量: ${kg.entities.count}`);
    }

    // 检查三元组数量
    if (kg.triplets.count === 0) {
        console.error('❌ 错误: 没有三元组');
        isValid = false;
    } else {
        console.log(`✓ 三元组数量: ${kg.triplets.count}`);
    }

    // 检查索引一致性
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

    // 检查方剂数量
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

/**
 * 训练嵌入模型
 */
function trainModel(kg, options = {}) {
    const {
        dim = 50,
        epochs = 500,
        learningRate = 0.01,
        margin = 1.0
    } = options;

    // 创建TransE模型
    const model = new TransE(
        kg.entities.count,
        kg.relations.count,
        { dim, learningRate, margin }
    );

    // 准备训练数据（使用索引形式的三元组）
    const triplets = kg.triplets.indexed.map(t => ({
        head: t.head,
        relation: t.relation,
        tail: t.tail
    }));

    // 训练
    model.train(triplets, epochs);

    return model;
}

/**
 * 保存嵌入向量
 */
function saveEmbeddings(model, kg, outputPath) {
    // 构建实体名称到嵌入的映射
    const entityEmbeddings = {};
    for (let i = 0; i < kg.entities.count; i++) {
        const entityName = kg.entities.list[i];
        entityEmbeddings[entityName] = model.getEntityEmbedding(i);
    }

    // 构建关系名称到嵌入的映射
    const relationEmbeddings = {};
    for (let i = 0; i < kg.relations.count; i++) {
        const relationName = kg.relations.list[i];
        relationEmbeddings[relationName] = model.getRelationEmbedding(i);
    }

    const data = {
        config: {
            dim: model.dim,
            entityCount: model.entityCount,
            relationCount: model.relationCount
        },
        entities: {
            list: kg.entities.list,
            toIndex: kg.entities.toIndex,
            byType: kg.entities.byType
        },
        relations: {
            list: kg.relations.list,
            toIndex: kg.relations.toIndex
        },
        embeddings: {
            entities: entityEmbeddings,
            relations: relationEmbeddings
        },
        metadata: {
            trainedAt: new Date().toISOString(),
            version: '1.0.0'
        }
    };

    fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`\n嵌入向量已保存到: ${outputPath}`);
}

/**
 * 主函数
 */
async function main() {
    const args = process.argv.slice(2);
    const validateOnly = args.includes('--validate');

    console.log('========================================');
    console.log('  中医药知识图谱嵌入训练');
    console.log('========================================\n');

    // 1. 构建知识图谱
    console.log('步骤 1: 构建知识图谱...');
    const kg = buildKnowledgeGraph();
    printStats(kg);

    // 2. 验证数据
    console.log('步骤 2: 验证数据...');
    const isValid = validateKnowledgeGraph(kg);

    if (!isValid) {
        console.error('数据验证失败，请检查数据文件');
        process.exit(1);
    }

    if (validateOnly) {
        console.log('验证模式完成');
        return;
    }

    // 3. 训练模型
    console.log('步骤 3: 训练 TransE 模型...');
    const model = trainModel(kg, {
        dim: 50,
        epochs: 500,
        learningRate: 0.01,
        margin: 1.0
    });

    // 4. 保存嵌入向量
    console.log('\n步骤 4: 保存嵌入向量...');
    saveEmbeddings(model, kg, EMBEDDINGS_PATH);

    // 5. 测试相似度
    console.log('\n步骤 5: 测试相似度...');
    testSimilarity(model, kg);

    console.log('\n========================================');
    console.log('  训练完成！');
    console.log('========================================');
}

/**
 * 测试相似度计算
 */
function testSimilarity(model, kg) {
    // 获取一些测试实体的索引
    const testEntities = ['气虚质', '四君子汤', '气短乏力'];

    for (const entityName of testEntities) {
        const idx = kg.entities.toIndex[entityName];
        if (idx !== undefined) {
            console.log(`\n"${entityName}" 最相似的实体:`);
            const similar = model.findSimilarEntities(idx, 5);
            similar.forEach((item, rank) => {
                const name = kg.entities.list[item.index];
                console.log(`  ${rank + 1}. ${name} (相似度: ${item.similarity.toFixed(4)})`);
            });
        }
    }
}

// 运行主函数
main().catch(console.error);
