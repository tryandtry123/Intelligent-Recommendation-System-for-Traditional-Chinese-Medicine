/**
 * 症状归一化模块
 * 将口语化的症状描述映射到标准中医术语
 */

// 同义词映射表：口语化表达 -> 标准中医术语
const synonymMap = {
    // ============ 头部症状 ============
    "头疼": "头痛",
    "头胀": "头痛",
    "脑袋疼": "头痛",
    "头昏": "头晕",
    "发晕": "头晕",
    "天旋地转": "眩晕",
    "头重": "头重如裹",

    // ============ 睡眠症状 ============
    "睡不着": "失眠",
    "睡不着觉": "失眠",
    "晚上睡不着": "失眠",
    "难以入睡": "失眠",
    "睡眠不好": "失眠多梦",
    "做噩梦": "多梦",
    "老做梦": "多梦",
    "容易醒": "易醒",
    "睡不踏实": "失眠多梦",

    // ============ 体力/精神症状 ============
    "没劲": "乏力",
    "没力气": "乏力",
    "浑身没劲": "四肢乏力",
    "累": "疲劳",
    "很累": "疲劳",
    "容易累": "倦怠乏力",
    "精神不好": "精神萎靡",
    "提不起精神": "神疲",
    "懒得动": "少气懒言",
    "不想说话": "少气懒言",
    "说话没力气": "语声低微",

    // ============ 消化系统症状 ============
    "不想吃饭": "食欲不振",
    "吃不下": "食少",
    "没胃口": "纳呆",
    "肚子胀": "腹胀",
    "胃胀": "脘腹胀满",
    "拉肚子": "腹泻",
    "大便稀": "便溏",
    "大便不成形": "便溏",
    "拉不出来": "便秘",
    "大便干": "便秘",
    "想吐": "恶心",
    "反胃": "恶心",
    "打嗝": "嗳气",
    "反酸": "吞酸",
    "肚子疼": "腹痛",
    "胃疼": "胃脘疼痛",

    // ============ 寒热症状 ============
    "怕冷": "畏寒",
    "发冷": "恶寒",
    "手脚凉": "畏寒肢冷",
    "手脚冰凉": "畏寒肢冷",
    "发烧": "发热",
    "发热": "发热",
    "出汗多": "自汗",
    "白天出汗": "自汗",
    "晚上出汗": "盗汗",
    "睡觉出汗": "盗汗",
    "潮热": "潮热",
    "脸红": "面赤",

    // ============ 呼吸症状 ============
    "喘": "气喘",
    "喘不上气": "气短",
    "呼吸困难": "气短",
    "咳嗽": "咳嗽",
    "有痰": "咳痰",
    "嗓子疼": "咽痛",
    "喉咙疼": "咽痛",
    "嗓子干": "咽干",
    "声音哑": "声音嘶哑",
    "胸闷": "胸闷",

    // ============ 心脏/情绪症状 ============
    "心慌": "心悸",
    "心跳快": "心悸",
    "心烦": "心烦",
    "烦躁": "烦躁",
    "焦虑": "心神不安",
    "紧张": "心神不安",
    "情绪低落": "抑郁",
    "不开心": "情志抑郁",

    // ============ 腰腿症状 ============
    "腰疼": "腰痛",
    "腰酸": "腰膝酸软",
    "腿软": "腰膝酸软",
    "膝盖疼": "关节疼痛",
    "关节痛": "关节疼痛",
    "腿麻": "肢体麻木",
    "手麻": "肢体麻木",

    // ============ 口腔症状 ============
    "口渴": "口干",
    "嘴干": "口干",
    "口苦": "口苦",
    "嘴里苦": "口苦",
    "嘴里没味": "口淡无味",

    // ============ 泌尿症状 ============
    "尿多": "小便频数",
    "尿频": "尿频",
    "起夜多": "夜尿频多",
    "尿少": "小便不利",

    // ============ 女性症状 ============
    "月经不正常": "月经不调",
    "大姨妈不准": "月经不调",
    "痛经": "痛经",
    "来月经肚子疼": "痛经"
};

// 标准症状列表（从数据库/知识图谱中提取）
const standardSymptoms = [
    // 全身症状
    "发热", "恶寒", "畏寒", "乏力", "疲劳", "消瘦", "自汗", "盗汗", "畏寒肢冷",
    // 头面部
    "头痛", "头晕", "眩晕", "目眩", "耳鸣", "失眠", "多梦", "健忘", "心悸", "心烦",
    // 消化系统
    "食欲不振", "食少", "纳呆", "腹胀", "腹痛", "腹泻", "便溏", "便秘", "恶心", "呕吐", "嗳气",
    "消化不良", "大便不成形", "大便黏滞",
    // 呼吸系统
    "咳嗽", "咳痰", "气短", "气喘", "胸闷", "咽痛", "声音嘶哑", "胸膈痞闷", "痰多",
    // 运动系统
    "四肢乏力", "腰膝酸软", "肢体麻木", "关节疼痛", "筋骨痿软", "手足发麻",
    // 精神神志
    "精神萎靡", "神疲", "少气懒言", "语声低微", "心神不安", "烦躁", "抑郁",
    "情志抑郁", "多愁善感", "易紧张焦虑", "情绪波动",
    // 口腔症状
    "口干", "口苦", "口淡无味", "口臭", "口黏腻",
    // 泌尿生殖
    "尿频", "尿少", "月经不调", "痛经", "经期延后", "月经量少", "带下色黄",
    // 皮肤症状
    "皮肤瘙痒", "皮肤干燥", "面部油腻", "易生痤疮", "湿疹", "荨麻疹", "皮肤过敏",
    // 方剂indications中常见
    "面色萎黄", "气短乏力", "食少便溏", "脾胃气虚", "腰痛脚软",
    "心悸失眠", "头晕目眩", "五心烦热", "潮热", "盗汗遗精",
    "胸胁胀痛", "脘腹胀满", "恶寒发热", "往来寒热",
    // 体质特征症状
    "手脚冰凉", "怕冷", "喜热饮食", "面色苍白", "浮肿",
    "颧红", "口渴喜冷饮", "形体消瘦", "舌红少苔",
    "体形肥胖", "腹部肥满", "头重如裹", "身重", "舌苔厚腻",
    "肤色晦暗", "易现瘀斑", "舌质紫暗", "刺痛固定不移",
    "善太息", "郁郁寡欢", "咽中如有物阻", "梅核气", "乳房胀痛",
    "过敏性鼻炎", "鼻塞流涕", "打喷嚏", "哮喘", "眼痒",
    "唇甲色淡", "头晕眼花", "视物模糊", "失血过多"
];

/**
 * 计算两个字符串的相似度（简化版Jaccard相似度）
 */
function stringSimilarity(str1, str2) {
    if (!str1 || !str2) return 0;
    if (str1 === str2) return 1;

    // 转换为字符集合
    const set1 = new Set(str1.split(''));
    const set2 = new Set(str2.split(''));

    // 计算交集
    const intersection = new Set([...set1].filter(x => set2.has(x)));

    // 计算并集
    const union = new Set([...set1, ...set2]);

    return intersection.size / union.size;
}

/**
 * 在标准症状列表中找到最匹配的症状
 */
function findClosestSymptom(input, threshold = 0.5) {
    let bestMatch = null;
    let bestScore = 0;

    for (const symptom of standardSymptoms) {
        // 完全包含判断
        if (symptom.includes(input) || input.includes(symptom)) {
            return symptom;
        }

        // 相似度计算
        const score = stringSimilarity(input, symptom);
        if (score > bestScore && score >= threshold) {
            bestScore = score;
            bestMatch = symptom;
        }
    }

    return bestMatch;
}

/**
 * 归一化单个症状
 * @param {string} symptom - 用户输入的症状
 * @returns {string|null} - 标准化后的症状，如果无法识别则返回null
 */
function normalizeSymptom(symptom) {
    if (!symptom || typeof symptom !== 'string') {
        return null;
    }

    // 去除空白字符
    const cleaned = symptom.trim();
    if (!cleaned) return null;

    // 1. 直接匹配同义词映射表
    if (synonymMap[cleaned]) {
        return synonymMap[cleaned];
    }

    // 2. 检查是否已经是标准症状
    if (standardSymptoms.includes(cleaned)) {
        return cleaned;
    }

    // 3. 模糊匹配兜底
    const closest = findClosestSymptom(cleaned);
    if (closest) {
        return closest;
    }

    // 4. 无法识别，返回原始输入（让后续流程处理）
    return cleaned;
}

/**
 * 归一化症状列表
 * @param {string[]} symptoms - 用户输入的症状数组
 * @returns {Object} - 包含标准化症状和未识别症状的对象
 */
function normalizeSymptoms(symptoms) {
    if (!Array.isArray(symptoms)) {
        return { normalized: [], unrecognized: [], mapping: {} };
    }

    const normalized = [];
    const unrecognized = [];
    const mapping = {}; // 记录映射关系，用于可解释性

    for (const symptom of symptoms) {
        const result = normalizeSymptom(symptom);
        if (result && standardSymptoms.includes(result)) {
            normalized.push(result);
            mapping[symptom] = result;
        } else if (result) {
            // 无法匹配到标准症状，但有值
            unrecognized.push(symptom);
            mapping[symptom] = null;
        }
    }

    // 去重
    const uniqueNormalized = [...new Set(normalized)];

    return {
        normalized: uniqueNormalized,
        unrecognized,
        mapping
    };
}

/**
 * 解析用户输入的症状字符串
 * 支持逗号、顿号、空格分隔
 * @param {string} input - 用户输入的症状字符串
 * @returns {string[]} - 症状数组
 */
function parseSymptomInput(input) {
    if (!input || typeof input !== 'string') {
        return [];
    }

    // 支持多种分隔符
    const separators = /[,，、;；\s]+/;
    const parts = input.split(separators).filter(s => s.trim());

    return parts.map(s => s.trim());
}

module.exports = {
    normalizeSymptom,
    normalizeSymptoms,
    parseSymptomInput,
    synonymMap,
    standardSymptoms
};
