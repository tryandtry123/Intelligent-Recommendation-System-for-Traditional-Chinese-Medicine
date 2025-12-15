/**
 * 知识图谱数据构建模块
 * 从现有数据中提取实体和关系，构建三元组
 */

const fs = require('fs');
const path = require('path');

// 数据文件路径
const HERBS_PATH = path.join(__dirname, '../data/herbs.json');
const PRESCRIPTIONS_PATH = path.join(__dirname, '../data/prescriptions.json');

// 预定义的体质类型
const CONSTITUTIONS = [
    '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
    '湿热质', '血瘀质', '血虚质', '气郁质', '特禀质'
];

// 关系类型定义
const RELATIONS = {
    CONTAINS: 'contains',           // 方剂包含药材
    TREATS: 'treats',               // 方剂治疗症状
    SUITS: 'suits',                 // 方剂适合体质
    HAS_PROPERTY: 'has_property',   // 药材有药性
    ENTERS: 'enters',               // 药材归经
    SYMPTOM_OF: 'symptom_of'        // 症状属于体质
};

/**
 * 加载JSON数据文件
 */
function loadData() {
    try {
        const herbs = JSON.parse(fs.readFileSync(HERBS_PATH, 'utf8'));
        const prescriptions = JSON.parse(fs.readFileSync(PRESCRIPTIONS_PATH, 'utf8'));
        return { herbs, prescriptions };
    } catch (error) {
        console.error('Error loading data files:', error.message);
        return { herbs: [], prescriptions: [] };
    }
}

/**
 * 构建知识图谱
 * @returns {Object} 包含实体、关系和三元组的知识图谱
 */
function buildKnowledgeGraph() {
    const { herbs, prescriptions } = loadData();

    // 实体集合
    const entities = {
        herbs: new Set(),           // 药材
        prescriptions: new Set(),   // 方剂
        symptoms: new Set(),        // 症状
        constitutions: new Set(CONSTITUTIONS), // 体质
        properties: new Set(),      // 药性
        meridians: new Set()        // 经络
    };

    // 三元组列表
    const triplets = [];

    // ========== 处理药材数据 ==========
    for (const herb of herbs) {
        const herbName = herb.name;
        entities.herbs.add(herbName);

        // 药材 - has_property -> 药性
        if (herb.properties) {
            entities.properties.add(herb.properties);
            triplets.push({
                head: herbName,
                relation: RELATIONS.HAS_PROPERTY,
                tail: herb.properties
            });
        }

        // 药材 - enters -> 经络
        if (herb.meridians && Array.isArray(herb.meridians)) {
            for (const meridian of herb.meridians) {
                entities.meridians.add(meridian);
                triplets.push({
                    head: herbName,
                    relation: RELATIONS.ENTERS,
                    tail: meridian
                });
            }
        }
    }

    // ========== 处理方剂数据 ==========
    for (const prescription of prescriptions) {
        const prescriptionName = prescription.name;
        entities.prescriptions.add(prescriptionName);

        // 方剂 - contains -> 药材
        if (prescription.composition && Array.isArray(prescription.composition)) {
            for (const comp of prescription.composition) {
                const herbName = comp.herbName;
                entities.herbs.add(herbName);
                triplets.push({
                    head: prescriptionName,
                    relation: RELATIONS.CONTAINS,
                    tail: herbName
                });
            }
        }

        // 方剂 - treats -> 症状
        if (prescription.indications && Array.isArray(prescription.indications)) {
            for (const symptom of prescription.indications) {
                entities.symptoms.add(symptom);
                triplets.push({
                    head: prescriptionName,
                    relation: RELATIONS.TREATS,
                    tail: symptom
                });
            }
        }

        // 方剂 - suits -> 体质
        if (prescription.targetConstitution && Array.isArray(prescription.targetConstitution)) {
            for (const constitution of prescription.targetConstitution) {
                entities.constitutions.add(constitution);
                triplets.push({
                    head: prescriptionName,
                    relation: RELATIONS.SUITS,
                    tail: constitution
                });
            }
        }
    }

    // ========== 构建症状-体质关联 ==========
    // 基于领域知识建立症状与体质的关联
    const symptomConstitutionMap = {
        '气虚质': ['气短乏力', '食少便溏', '语声低微', '少气懒言', '神疲', '面色萎黄', '自汗', '倦怠乏力'],
        '阳虚质': ['畏寒肢冷', '腰膝酸软', '小便清长', '夜尿频多', '腰痛脚软', '身半以下常冷'],
        '阴虚质': ['口干咽燥', '盗汗', '五心烦热', '失眠多梦', '头晕目眩', '耳鸣耳聋', '手足心热', '潮热'],
        '痰湿质': ['脘腹胀满', '肢体沉重', '口淡无味', '恶心呕吐', '嗳气吞酸', '不思饮食'],
        '湿热质': ['大热烦躁', '口燥咽干', '身热下利', '湿热黄疸', '热甚发斑'],
        '血瘀质': ['胸痹心痛', '胁肋刺痛', '跌扑肿痛', '月经不调', '痛经经闭'],
        '气郁质': ['胸胁胀痛', '情志抑郁', '胸膈痞闷', '脘腹胀痛', '往来寒热', '心烦喜呕'],
        '特禀质': ['过敏性鼻炎', '慢性荨麻疹', '反复感冒', '风疹', '湿疹', '皮肤瘙痒', '荨麻疹']
    };

    for (const [constitution, symptoms] of Object.entries(symptomConstitutionMap)) {
        for (const symptom of symptoms) {
            entities.symptoms.add(symptom);
            triplets.push({
                head: symptom,
                relation: RELATIONS.SYMPTOM_OF,
                tail: constitution
            });
        }
    }

    // ========== 构建实体索引 ==========
    const allEntities = [
        ...entities.herbs,
        ...entities.prescriptions,
        ...entities.symptoms,
        ...entities.constitutions,
        ...entities.properties,
        ...entities.meridians
    ];

    // 去重
    const uniqueEntities = [...new Set(allEntities)];

    // 实体到索引的映射
    const entityToIndex = {};
    uniqueEntities.forEach((entity, index) => {
        entityToIndex[entity] = index;
    });

    // 关系到索引的映射
    const relationToIndex = {};
    Object.values(RELATIONS).forEach((relation, index) => {
        relationToIndex[relation] = index;
    });

    // 将三元组转换为索引形式
    const indexedTriplets = triplets.map(t => ({
        head: entityToIndex[t.head],
        relation: relationToIndex[t.relation],
        tail: entityToIndex[t.tail],
        // 保留原始名称用于调试
        headName: t.head,
        relationName: t.relation,
        tailName: t.tail
    }));

    return {
        entities: {
            list: uniqueEntities,
            toIndex: entityToIndex,
            count: uniqueEntities.length,
            byType: {
                herbs: [...entities.herbs],
                prescriptions: [...entities.prescriptions],
                symptoms: [...entities.symptoms],
                constitutions: [...entities.constitutions],
                properties: [...entities.properties],
                meridians: [...entities.meridians]
            }
        },
        relations: {
            list: Object.values(RELATIONS),
            toIndex: relationToIndex,
            count: Object.keys(RELATIONS).length
        },
        triplets: {
            raw: triplets,
            indexed: indexedTriplets,
            count: triplets.length
        }
    };
}

/**
 * 保存知识图谱数据到文件
 */
function saveKnowledgeGraph(kg, outputPath) {
    const dataToSave = {
        entities: kg.entities,
        relations: kg.relations,
        triplets: {
            indexed: kg.triplets.indexed,
            count: kg.triplets.count
        },
        metadata: {
            createdAt: new Date().toISOString(),
            version: '1.0.0'
        }
    };

    fs.writeFileSync(outputPath, JSON.stringify(dataToSave, null, 2), 'utf8');
    console.log(`Knowledge graph saved to ${outputPath}`);
}

/**
 * 打印知识图谱统计信息
 */
function printStats(kg) {
    console.log('\n========== 知识图谱统计 ==========');
    console.log(`实体总数: ${kg.entities.count}`);
    console.log(`  - 药材: ${kg.entities.byType.herbs.length}`);
    console.log(`  - 方剂: ${kg.entities.byType.prescriptions.length}`);
    console.log(`  - 症状: ${kg.entities.byType.symptoms.length}`);
    console.log(`  - 体质: ${kg.entities.byType.constitutions.length}`);
    console.log(`  - 药性: ${kg.entities.byType.properties.length}`);
    console.log(`  - 经络: ${kg.entities.byType.meridians.length}`);
    console.log(`关系类型数: ${kg.relations.count}`);
    console.log(`三元组总数: ${kg.triplets.count}`);
    console.log('==================================\n');
}

module.exports = {
    buildKnowledgeGraph,
    saveKnowledgeGraph,
    printStats,
    RELATIONS,
    CONSTITUTIONS
};
