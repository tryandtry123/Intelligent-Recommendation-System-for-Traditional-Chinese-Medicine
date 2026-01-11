/**
 * =========================================================================
 *                   知识图谱数据构建模块 (Knowledge Graph Data Builder)
 * =========================================================================
 * 【核心数据结构】
 * 1. 实体类型（Entity Types）：
 *    - herbs: 中药材（如人参、黄芪）
 *    - prescriptions: 方剂（如四君子汤、六味地黄丸）
 *    - symptoms: 症状（如气短乏力、腰膝酸软）
 *    - constitutions: 体质类型（如气虚质、阳虚质）
 *    - properties: 药性（如温、寒、平）
 *    - meridians: 经络/归经（如肺、脾、心）
 * 
 * 2. 关系类型（Relation Types）：
 *    - contains: 方剂包含药材
 *    - treats: 方剂治疗症状
 *    - suits: 方剂适合体质
 *    - has_property: 药材具有某种药性
 *    - enters: 药材归某经
 *    - symptom_of: 症状属于某种体质
 * 
 * 【输出结果】
 * 本模块输出的知识图谱数据将被传递给 TransE 算法进行向量化训练。
 */

const fs = require('fs');
const path = require('path');
const { normalizeSymptom } = require('./symptomNormalizer');

// =========================================================================
//                              配置常量
// =========================================================================

// 数据文件路径（相对于当前模块）
const HERBS_PATH = path.join(__dirname, '../data/herbs.json');
const PRESCRIPTIONS_PATH = path.join(__dirname, '../data/prescriptions.json');

/**
 * 中医体质的九种分类（根据《中医体质分类与判定》标准）
 * 每种体质具有不同的生理特征和易感疾病倾向
 */
const CONSTITUTIONS = [
    '平和质',  // 阴阳气血调和，是最理想的体质状态
    '气虚质',  // 元气不足，容易疲乏、气短
    '阳虚质',  // 阳气不足，畏寒怕冷
    '阴虚质',  // 阴液亏少，口干、手足心热
    '痰湿质',  // 痰湿凝聚，体形肥胖、腹部肥满
    '湿热质',  // 湿热内蕴，面垢油光、易生痤疮
    '血瘀质',  // 血行不畅，肤色晦暗、易有瘀斑
    '血虚质',  // 血液亏虚，面色苍白、头晕眼花（注：部分标准归入气虚或阴虚）
    '气郁质',  // 气机郁滞，情绪抑郁、多愁善感
    '特禀质'   // 先天禀赋异常，易过敏
];

/**
 * 关系类型定义
 * 这些关系定义了知识图谱中实体之间的语义连接
 */
const RELATIONS = {
    CONTAINS: 'contains',           // 方剂 --包含--> 药材（如：四君子汤包含人参）
    TREATS: 'treats',               // 方剂 --治疗--> 症状（如：四君子汤治疗气短乏力）
    SUITS: 'suits',                 // 方剂 --适合--> 体质（如：四君子汤适合气虚质）
    HAS_PROPERTY: 'has_property',   // 药材 --具有--> 药性（如：人参具有温性）
    ENTERS: 'enters',               // 药材 --归经--> 经络（如：人参归脾经）
    SYMPTOM_OF: 'symptom_of'        // 症状 --属于--> 体质（如：气短乏力属于气虚质）
};

// =========================================================================
//                              核心函数
// =========================================================================

/**
 * 加载原始数据文件
 * 
 * 从 JSON 文件中读取药材和方剂数据，这些数据是构建知识图谱的原材料。
 * 
 * @returns {Object} 包含 herbs（药材数组）和 prescriptions（方剂数组）的对象
 */
function loadData() {
    try {
        // 读取并解析 JSON 数据
        const herbs = JSON.parse(fs.readFileSync(HERBS_PATH, 'utf8'));
        const prescriptions = JSON.parse(fs.readFileSync(PRESCRIPTIONS_PATH, 'utf8'));
        return { herbs, prescriptions };
    } catch (error) {
        console.error('Error loading data files:', error.message);
        return { herbs: [], prescriptions: [] };
    }
}

/**
 * 构建知识图谱（核心函数）
 * 
 * 【处理流程】
 * 1. 加载原始数据
 * 2. 从药材数据中提取：药材-药性、药材-归经 关系
 * 3. 从方剂数据中提取：方剂-药材、方剂-症状、方剂-体质 关系
 * 4. 添加领域知识：症状-体质 关系（基于中医理论）
 * 5. 构建实体索引和关系索引（将文本转换为数字ID，便于后续计算）
 * 6. 生成索引化的三元组列表
 * 
 * @returns {Object} 知识图谱对象，包含：
 *   - entities: 所有实体及其索引
 *   - relations: 所有关系类型及其索引
 *   - triplets: 所有三元组（包括原始格式和索引格式）
 */
function buildKnowledgeGraph() {
    const { herbs, prescriptions } = loadData();

    // ===== 初始化实体集合 =====
    // 使用 Set 来自动去重
    const entities = {
        herbs: new Set(),                   // 药材集合
        prescriptions: new Set(),           // 方剂集合
        symptoms: new Set(),                // 症状集合
        constitutions: new Set(CONSTITUTIONS), // 体质集合（预定义）
        properties: new Set(),              // 药性集合（温、寒、平等）
        meridians: new Set()                // 经络集合（肺、脾、心等）
    };

    // ===== 初始化三元组列表 =====
    const triplets = [];

    // =====================================================================
    //                         第一步：处理药材数据
    // =====================================================================
    // 从每味药材中提取：
    // - 药材名称 -> 添加到实体集合
    // - (药材, has_property, 药性) -> 添加到三元组
    // - (药材, enters, 经络) -> 添加到三元组

    for (const herb of herbs) {
        const herbName = herb.name;
        entities.herbs.add(herbName);

        // 提取 "药材-药性" 关系
        // 例如：人参的 properties 为 "温"，则生成三元组 (人参, has_property, 温)
        if (herb.properties) {
            entities.properties.add(herb.properties);
            triplets.push({
                head: herbName,
                relation: RELATIONS.HAS_PROPERTY,
                tail: herb.properties
            });
        }

        // 提取 "药材-归经" 关系
        // 例如：人参的 meridians 为 ["脾", "肺", "心"]，则生成三个三元组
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

        // [新增] 提取 "药材-症状" 关系（主治功效）
        // 例如：人参的 indications 为 "气虚欲脱，脾气不足..."
        if (herb.indications) {
            // 使用 symptomNormalizer 中的解析函数处理逗号分隔的字符串
            const { parseSymptomInput } = require('./symptomNormalizer');
            const rawSymptoms = parseSymptomInput(herb.indications);

            for (const rawSymptom of rawSymptoms) {
                // 归一化症状
                const normalizedSymptom = normalizeSymptom(rawSymptom);
                const symptom = normalizedSymptom || rawSymptom;

                entities.symptoms.add(symptom);
                triplets.push({
                    head: herbName,
                    relation: RELATIONS.TREATS, // 复用 TREATS 关系
                    tail: symptom
                });
            }
        }
    }

    // =====================================================================
    //                         第二步：处理方剂数据
    // =====================================================================
    // 从每个方剂中提取：
    // - (方剂, contains, 药材) -> 组成关系
    // - (方剂, treats, 症状) -> 主治关系
    // - (方剂, suits, 体质) -> 适应体质关系

    for (const prescription of prescriptions) {
        const prescriptionName = prescription.name;
        entities.prescriptions.add(prescriptionName);

        // 提取 "方剂-药材" 关系（药物组成）
        // 例如：四君子汤的 composition 包含人参、白术等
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

        // 提取 "方剂-症状" 关系（主治功效）
        // 例如：四君子汤的 indications 包含 "脾胃气虚"、"食少便溏" 等
        if (prescription.indications && Array.isArray(prescription.indications)) {
            for (const rawSymptom of prescription.indications) {
                // 尝试归一化症状
                const normalizedSymptom = normalizeSymptom(rawSymptom);

                // 如果归一化成功且与原症状不同，则同时添加原症状和归一化症状
                // 这样既保留了原始信息的丰富性，又建立了标准连接
                const symptom = normalizedSymptom || rawSymptom;

                entities.symptoms.add(symptom);
                triplets.push({
                    head: prescriptionName,
                    relation: RELATIONS.TREATS,
                    tail: symptom
                });

                // 如果归一化发生了变化，额外添加一条从原症状到标准症状的连接（可选，或直接使用标准症状）
                // 这里我们选择：如果归一化了，就用归一化后的症状建立连接，
                // 这样能保证 "食少" 和 "食欲不振" 指向同一个节点，从而连接到 "气虚质"
            }
        }

        // 提取 "方剂-体质" 关系（适用体质）
        // 例如：四君子汤的 targetConstitution 为 ["气虚质"]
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

    // =====================================================================
    //                 第三步：添加领域知识（症状-体质关联）
    // =====================================================================
    // 这部分基于中医理论，手动建立典型症状与体质类型的关联。
    // 这些知识无法从数据文件中自动提取，需要领域专家知识。
    // 
    // 作用：当用户输入某个症状时，系统可以通过这些关联推断可能的体质类型，
    //      从而提供更精准的方剂推荐。

    const symptomConstitutionMap = {
        '平和质': ['精力充沛', '睡眠良好', '食欲正常', '二便通畅', '面色红润', '情绪稳定', '适应力强'],
        '气虚质': [
            '气短乏力', '食少便溏', '语声低微', '少气懒言', '神疲', '面色萎黄', '自汗', '倦怠乏力',
            '容易感冒', '稍动即汗', '头晕', '心悸', '气虚', '精神不振', '懒言少动', '脉弱',
            '食欲不振', '消化不良', '腹胀', '大便不成形', '四肢无力', '乏力', '疲劳'
        ],
        '阳虚质': [
            '畏寒肢冷', '腰膝酸软', '小便清长', '夜尿频多', '腰痛脚软', '身半以下常冷',
            '手脚冰凉', '喜热饮食', '精神不振', '面色苍白', '怕冷', '腹部冷痛', '大便溏薄',
            '浮肿', '小便不利', '阳痿', '早泄', '宫寒', '痛经', '月经量少', '舌淡胖'
        ],
        '阴虚质': [
            '口干咽燥', '盗汗', '五心烦热', '失眠多梦', '头晕目眩', '耳鸣耳聋', '手足心热', '潮热',
            '颧红', '便秘', '尿少色黄', '口渴喜冷饮', '形体消瘦', '舌红少苔', '心烦', '烦躁易怒',
            '腰膝酸痛', '遗精', '两目干涩', '视物模糊', '皮肤干燥', '脱发'
        ],
        '痰湿质': [
            '脘腹胀满', '肢体沉重', '口淡无味', '恶心呕吐', '嗳气吞酸', '不思饮食',
            '体形肥胖', '腹部肥满', '面部油腻', '多汗且黏', '胸闷', '痰多', '口黏腻',
            '头重如裹', '身重', '嗜睡', '大便黏滞', '舌苔厚腻', '浮肿', '皮肤油脂多'
        ],
        '湿热质': [
            '大热烦躁', '口燥咽干', '身热下利', '湿热黄疸', '热甚发斑',
            '面垢油光', '易生痤疮', '口苦', '口臭', '小便短赤', '大便燥结或黏滞',
            '舌红苔黄腻', '身热不扬', '脘痞腹胀', '带下色黄', '阴囊潮湿', '皮肤瘙痒', '湿疹'
        ],
        '血瘀质': [
            '胸痹心痛', '胁肋刺痛', '跌扑肿痛', '月经不调', '痛经经闭',
            '肤色晦暗', '色素沉着', '易现瘀斑', '口唇暗淡', '舌质紫暗', '舌有瘀点',
            '健忘', '眼眶暗黑', '肌肤甲错', '胸闷', '刺痛固定不移', '经血色暗有块'
        ],
        '气郁质': [
            '胸胁胀痛', '情志抑郁', '胸膈痞闷', '脘腹胀痛', '往来寒热', '心烦喜呕',
            '善太息', '郁郁寡欢', '易紧张焦虑', '多愁善感', '咽中如有物阻', '梅核气',
            '失眠', '烦躁易怒', '两胁胀满', '乳房胀痛', '痛经', '月经不调', '情绪波动'
        ],
        '特禀质': [
            '过敏性鼻炎', '慢性荨麻疹', '反复感冒', '风疹', '湿疹', '皮肤瘙痒', '荨麻疹',
            '哮喘', '过敏性哮喘', '鼻塞流涕', '打喷嚏', '皮肤过敏', '药物过敏', '食物过敏',
            '遗传性疾病', '先天缺陷', '对花粉过敏', '对尘螨过敏', '眼痒'
        ],
        '血虚质': [
            '面色苍白', '头晕眼花', '心悸失眠', '手足发麻', '月经量少', '经期延后',
            '唇甲色淡', '皮肤干燥', '肌肤不荣', '爪甲不荣', '健忘', '多梦', '视物模糊',
            '舌淡', '脉细', '产后虚弱', '失血过多'
        ]
    };

    // 遍历症状-体质映射，生成三元组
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

    // =====================================================================
    //                    第四步：构建实体和关系的索引
    // =====================================================================
    // 为什么需要索引？
    // - 机器学习算法无法直接处理文本，需要将实体名称转换为数字ID
    // - 数字索引可以直接用于向量查找，效率更高

    // 合并所有类型的实体为一个列表
    const allEntities = [
        ...entities.herbs,
        ...entities.prescriptions,
        ...entities.symptoms,
        ...entities.constitutions,
        ...entities.properties,
        ...entities.meridians
    ];

    // 去重（虽然 Set 已经去重，但合并后可能有交叉）
    const uniqueEntities = [...new Set(allEntities)];

    // 创建 "实体名称 -> 数字索引" 的映射表
    // 例如：{ "人参": 0, "黄芪": 1, "四君子汤": 87, ... }
    const entityToIndex = {};
    uniqueEntities.forEach((entity, index) => {
        entityToIndex[entity] = index;
    });

    // 创建 "关系类型 -> 数字索引" 的映射表
    // 例如：{ "contains": 0, "treats": 1, "suits": 2, ... }
    const relationToIndex = {};
    Object.values(RELATIONS).forEach((relation, index) => {
        relationToIndex[relation] = index;
    });

    // =====================================================================
    //                    第五步：将三元组转换为索引形式
    // =====================================================================
    // 原始三元组：{ head: "四君子汤", relation: "contains", tail: "人参" }
    // 索引三元组：{ head: 87, relation: 0, tail: 0 }
    // 索引形式是 TransE 算法的输入格式

    const indexedTriplets = triplets.map(t => ({
        head: entityToIndex[t.head],
        relation: relationToIndex[t.relation],
        tail: entityToIndex[t.tail],
        // 保留原始名称，便于调试和可视化
        headName: t.head,
        relationName: t.relation,
        tailName: t.tail
    }));

    // =====================================================================
    //                          返回知识图谱对象
    // =====================================================================
    return {
        entities: {
            list: uniqueEntities,           // 所有实体的有序列表
            toIndex: entityToIndex,         // 实体名称 -> 索引 映射
            count: uniqueEntities.length,   // 实体总数
            byType: {                       // 按类型分组的实体
                herbs: [...entities.herbs],
                prescriptions: [...entities.prescriptions],
                symptoms: [...entities.symptoms],
                constitutions: [...entities.constitutions],
                properties: [...entities.properties],
                meridians: [...entities.meridians]
            }
        },
        relations: {
            list: Object.values(RELATIONS), // 所有关系类型
            toIndex: relationToIndex,       // 关系类型 -> 索引 映射
            count: Object.keys(RELATIONS).length
        },
        triplets: {
            raw: triplets,                  // 原始三元组（文本格式）
            indexed: indexedTriplets,       // 索引化三元组（数字格式）
            count: triplets.length
        }
    };
}

/**
 * 将知识图谱数据保存到 JSON 文件
 * 
 * @param {Object} kg - 知识图谱对象
 * @param {string} outputPath - 输出文件路径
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
 * 打印知识图谱的统计信息
 * 用于验证数据构建是否正确
 * 
 * @param {Object} kg - 知识图谱对象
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

// 导出模块接口
module.exports = {
    buildKnowledgeGraph,
    saveKnowledgeGraph,
    printStats,
    RELATIONS,
    CONSTITUTIONS
};
