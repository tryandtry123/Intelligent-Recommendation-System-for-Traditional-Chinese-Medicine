/**
 * =========================================================================
 *           中医药智能体服务 (TCM AI Agent Service)
 * =========================================================================
 *
 * 对话式智能体核心模块：
 * 1. 意图分类 — 通过关键词规则识别用户提问类型
 * 2. 实体提取 — 利用症状归一化模块和数据库匹配提取实体
 * 3. 服务调用 — 复用现有的推荐服务、体质服务、数据模型
 * 4. 响应生成 — 组装自然语言回复
 */

const Herb = require('../models/Herb');
const Prescription = require('../models/Prescription');
const Knowledge = require('../models/Knowledge');
const fs = require('fs');
const path = require('path');
const { generateEmbeddingRecommendation, getStandardSymptomsList } = require('../knowledge-graph/recommendService');
const { normalizeSymptoms, parseSymptomInput, synonymMap, standardSymptoms } = require('../knowledge-graph/symptomNormalizer');
const constitutionService = require('./constitutionService');

// 加载药膳数据（从JSON文件，与recipes路由保持一致）
let recipesData = [];
try {
    const recipesPath = path.join(__dirname, '../data/recipes.json');
    recipesData = JSON.parse(fs.readFileSync(recipesPath, 'utf8'));
} catch (error) {
    console.warn('[Agent] 加载药膳数据失败:', error.message);
}

// =========================================================================
//                          意图类型定义
// =========================================================================

const INTENTS = {
    SYMPTOM_RECOMMEND: 'symptom_recommend',   // 症状 → 方剂推荐
    HERB_QUERY: 'herb_query',                 // 中药材查询
    PRESCRIPTION_QUERY: 'prescription_query', // 方剂查询
    CONSTITUTION_INFO: 'constitution_info',   // 体质咨询
    SEASONAL_HEALTH: 'seasonal_health',       // 节气养生
    RECIPE_QUERY: 'recipe_query',             // 药膳食疗
    KNOWLEDGE_QUERY: 'knowledge_query',       // 知识库查询
    GENERAL: 'general'                        // 通用问候/闲聊
};

// =========================================================================
//                      意图分类关键词规则
// =========================================================================

const intentPatterns = {
    [INTENTS.SYMPTOM_RECOMMEND]: {
        keywords: ['症状', '不舒服', '难受', '怎么办', '怎么调理', '推荐',
            '吃什么药', '开个方', '头痛', '头疼', '失眠', '咳嗽',
            '感冒', '发烧', '发热', '乏力', '疲劳', '腰痛', '胃痛',
            '拉肚子', '便秘', '恶心', '腹泻', '腹胀',
            '上火', '怕冷', '出汗', '多汗', '盗汗', '心悸', '焦虑',
            '食欲不振', '没胃口', '嗓子疼', '喉咙痛', '鼻塞', '流鼻涕',
            '眩晕', '头晕', '气短', '没力气', '浑身疼', '关节痛',
            '月经', '痛经', '口干', '口苦', '耳鸣', '眼干',
            '调理', '治疗', '方子', '方剂推荐', '有什么方'],
        priority: 10
    },
    [INTENTS.HERB_QUERY]: {
        keywords: ['中药', '药材', '功效', '性味', '归经', '用量',
            '什么药', '中草药', '草药', '本草',
            '人参', '黄芪', '当归', '枸杞', '甘草', '白术',
            '茯苓', '大枣', '陈皮', '半夏', '柴胡', '川芎',
            '熟地黄', '白芍', '知母', '黄柏', '麻黄', '桂枝'],
        priority: 8
    },
    [INTENTS.PRESCRIPTION_QUERY]: {
        keywords: ['方剂', '药方', '配方', '处方', '组成', '汤',
            '四君子', '六味', '逍遥', '归脾', '补中益气',
            '参苓白术', '桂枝汤', '麻黄汤', '小柴胡',
            '方名', '经典方'],
        priority: 8
    },
    [INTENTS.CONSTITUTION_INFO]: {
        keywords: ['体质', '气虚', '阳虚', '阴虚', '血虚', '痰湿',
            '湿热', '气郁', '血瘀', '特禀', '平和',
            '体质辨识', '什么体质', '体质类型', '体质特征',
            '体质调理', '是什么体质'],
        priority: 9
    },
    [INTENTS.SEASONAL_HEALTH]: {
        keywords: ['节气', '养生', '季节', '春天', '夏天', '秋天', '冬天',
            '春季', '夏季', '秋季', '冬季', '立春', '雨水', '惊蛰',
            '春分', '清明', '谷雨', '立夏', '小满', '芒种',
            '夏至', '小暑', '大暑', '立秋', '处暑', '白露',
            '秋分', '寒露', '霜降', '立冬', '小雪', '大雪',
            '冬至', '小寒', '大寒', '当季', '时令'],
        priority: 7
    },
    [INTENTS.RECIPE_QUERY]: {
        keywords: ['药膳', '食疗', '养生汤', '煲汤', '食谱', '养生粥',
            '怎么吃', '吃什么好', '食补', '进补', '补品',
            '养生茶', '代茶饮', '药膳食疗'],
        priority: 7
    },
    [INTENTS.KNOWLEDGE_QUERY]: {
        keywords: ['科普', '知识', '了解', '介绍', '什么是', '解释',
            '中医', '中医理论', '辨证', '望闻问切',
            '阴阳', '五行', '经络', '穴位', '针灸',
            '学习', '入门'],
        priority: 5
    },
    [INTENTS.GENERAL]: {
        keywords: ['你好', 'hello', 'hi', '在吗', '你是谁', '能做什么',
            '帮助', '谢谢', '感谢', '再见', '拜拜', '嗯', '好的',
            '你会什么', '你能干什么'],
        priority: 0
    }
};

// 九种体质
const CONSTITUTIONS = ['平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质', '血瘀质', '气郁质', '特禀质'];

// =========================================================================
//                          意图分类函数
// =========================================================================

function classifyIntent(message) {
    const msg = message.trim().toLowerCase();
    let bestIntent = INTENTS.GENERAL;
    let bestScore = 0;

    // 检查是否包含症状词（利用同义词表和标准症状列表）
    const allSymptomWords = [
        ...Object.keys(synonymMap),
        ...Object.values(synonymMap),
        ...standardSymptoms
    ];
    const symptomMatchCount = allSymptomWords.filter(w => msg.includes(w)).length;

    // 如果匹配到多个症状词，强制设为症状推荐意图
    if (symptomMatchCount >= 2) {
        return INTENTS.SYMPTOM_RECOMMEND;
    }

    for (const [intent, config] of Object.entries(intentPatterns)) {
        let score = 0;
        for (const keyword of config.keywords) {
            if (msg.includes(keyword.toLowerCase())) {
                score += config.priority;
            }
        }
        if (score > bestScore) {
            bestScore = score;
            bestIntent = intent;
        }
    }

    // 如果匹配到至少1个症状词且没有更强意图，也走推荐
    if (symptomMatchCount >= 1 && bestIntent === INTENTS.GENERAL) {
        return INTENTS.SYMPTOM_RECOMMEND;
    }

    return bestIntent;
}

// =========================================================================
//                          实体提取函数
// =========================================================================

function extractSymptoms(message) {
    // 先尝试从消息中解析症状
    const parsed = parseSymptomInput(message);
    // 如果分割后只有一段（即整句话），用更细粒度的方式提取
    if (parsed.length <= 1) {
        // 从消息中逐一匹配标准症状和同义词
        const found = [];
        const allSynonyms = Object.keys(synonymMap);
        // 先匹配同义词（口语化表达）
        for (const syn of allSynonyms) {
            if (message.includes(syn)) {
                found.push(syn);
            }
        }
        // 再匹配标准症状
        for (const symptom of standardSymptoms) {
            if (message.includes(symptom) && !found.includes(symptom)) {
                found.push(symptom);
            }
        }
        if (found.length > 0) return found;
    }
    return parsed;
}

function extractConstitution(message) {
    for (const c of CONSTITUTIONS) {
        if (message.includes(c)) return c;
    }
    // 也匹配简写，如"气虚"→"气虚质"
    const shortMap = {
        '气虚': '气虚质', '阳虚': '阳虚质', '阴虚': '阴虚质',
        '血虚': '阴虚质', '痰湿': '痰湿质', '湿热': '湿热质',
        '血瘀': '血瘀质', '气郁': '气郁质', '特禀': '特禀质',
        '平和': '平和质'
    };
    for (const [short, full] of Object.entries(shortMap)) {
        if (message.includes(short)) return full;
    }
    return null;
}

function extractHerbName(message) {
    // 常见中药材名称列表（用于快速匹配）
    const commonHerbs = [
        '人参', '黄芪', '当归', '枸杞', '甘草', '白术', '茯苓', '大枣',
        '陈皮', '半夏', '柴胡', '川芎', '熟地黄', '白芍', '知母', '黄柏',
        '麻黄', '桂枝', '生姜', '薄荷', '菊花', '金银花', '连翘', '板蓝根',
        '黄连', '黄芩', '栀子', '龙胆草', '丹参', '红花', '桃仁', '赤芍',
        '山楂', '神曲', '麦芽', '鸡内金', '莱菔子', '砂仁', '木香', '香附',
        '山药', '莲子', '芡实', '薏苡仁', '扁豆', '百合', '玉竹', '麦冬',
        '石斛', '西洋参', '党参', '太子参', '灵芝', '冬虫夏草', '鹿茸',
        '天麻', '钩藤', '决明子', '杜仲', '续断', '牛膝', '独活', '羌活',
        '防风', '荆芥', '苍术', '厚朴', '藿香', '佩兰', '附子', '肉桂',
        '干姜', '吴茱萸', '花椒', '艾叶', '益母草', '地黄', '何首乌',
        '阿胶', '龙眼肉', '酸枣仁', '远志', '合欢皮', '柏子仁'
    ];
    for (const herb of commonHerbs) {
        if (message.includes(herb)) return herb;
    }
    return null;
}

function extractPrescriptionName(message) {
    const commonPrescriptions = [
        '四君子汤', '六味地黄丸', '逍遥散', '归脾汤', '补中益气汤',
        '参苓白术散', '桂枝汤', '麻黄汤', '小柴胡汤', '大柴胡汤',
        '四物汤', '八珍汤', '十全大补汤', '金匮肾气丸', '右归丸',
        '左归丸', '天王补心丹', '酸枣仁汤', '半夏泻心汤', '理中汤',
        '四逆汤', '当归四逆汤', '血府逐瘀汤', '桃红四物汤', '温胆汤',
        '二陈汤', '平胃散', '藿香正气散', '银翘散', '桑菊饮',
        '龙胆泻肝汤', '导赤散', '白虎汤', '清胃散', '玉屏风散',
        '生脉散', '炙甘草汤', '苓桂术甘汤', '五苓散', '真武汤',
        '防己黄芪汤', '独活寄生汤', '川芎茶调散', '镇肝熄风汤'
    ];
    for (const p of commonPrescriptions) {
        if (message.includes(p)) return p;
    }
    // 模糊匹配 — 如果用户输入"四君子"也能匹配到"四君子汤"
    for (const p of commonPrescriptions) {
        const shortName = p.replace(/[汤丸散饮膏丹]/g, '');
        if (shortName.length >= 2 && message.includes(shortName)) return p;
    }
    return null;
}

// =========================================================================
//                       节气养生数据
// =========================================================================

function getCurrentSolarTerm() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();

    const solarTerms = [
        { name: '小寒', month: 1, startDay: 5 },
        { name: '大寒', month: 1, startDay: 20 },
        { name: '立春', month: 2, startDay: 4 },
        { name: '雨水', month: 2, startDay: 19 },
        { name: '惊蛰', month: 3, startDay: 6 },
        { name: '春分', month: 3, startDay: 21 },
        { name: '清明', month: 4, startDay: 5 },
        { name: '谷雨', month: 4, startDay: 20 },
        { name: '立夏', month: 5, startDay: 6 },
        { name: '小满', month: 5, startDay: 21 },
        { name: '芒种', month: 6, startDay: 6 },
        { name: '夏至', month: 6, startDay: 21 },
        { name: '小暑', month: 7, startDay: 7 },
        { name: '大暑', month: 7, startDay: 23 },
        { name: '立秋', month: 8, startDay: 7 },
        { name: '处暑', month: 8, startDay: 23 },
        { name: '白露', month: 9, startDay: 7 },
        { name: '秋分', month: 9, startDay: 23 },
        { name: '寒露', month: 10, startDay: 8 },
        { name: '霜降', month: 10, startDay: 23 },
        { name: '立冬', month: 11, startDay: 7 },
        { name: '小雪', month: 11, startDay: 22 },
        { name: '大雪', month: 12, startDay: 7 },
        { name: '冬至', month: 12, startDay: 22 }
    ];

    let current = solarTerms[solarTerms.length - 1];
    for (let i = 0; i < solarTerms.length; i++) {
        const term = solarTerms[i];
        if (month < term.month || (month === term.month && day < term.startDay)) {
            current = solarTerms[i === 0 ? solarTerms.length - 1 : i - 1];
            break;
        }
        if (i === solarTerms.length - 1) {
            current = term;
        }
    }
    return current.name;
}

const seasonalAdvice = {
    '春': {
        season: '春季',
        principle: '春季养生以养肝为主，宜疏肝理气、清淡饮食',
        foods: '菠菜、韭菜、荠菜、春笋、大枣、枸杞、菊花茶',
        tips: '早睡早起，适当运动，保持心情舒畅，少食酸涩之物',
        herbs: '菊花、枸杞、薄荷、柴胡、白芍'
    },
    '夏': {
        season: '夏季',
        principle: '夏季养生以养心为主，宜清热消暑、益气生津',
        foods: '绿豆、西瓜、苦瓜、莲子、百合、薏仁粥',
        tips: '避免暴晒，适当午休，多饮水，饮食清淡，少食冷饮',
        herbs: '金银花、菊花、荷叶、薄荷、西洋参'
    },
    '秋': {
        season: '秋季',
        principle: '秋季养生以养肺为主，宜滋阴润燥、收敛固精',
        foods: '梨、百合、银耳、蜂蜜、莲藕、山药、芝麻',
        tips: '早睡早起，适度锻炼，注意保暖防燥，保持乐观情绪',
        herbs: '百合、麦冬、沙参、玉竹、石斛'
    },
    '冬': {
        season: '冬季',
        principle: '冬季养生以养肾为主，宜温补阳气、藏精固本',
        foods: '羊肉、牛肉、核桃、黑芝麻、桂圆、红枣、山药',
        tips: '早卧晚起，注意防寒保暖，适度进补，避免过度劳累',
        herbs: '肉桂、附子、杜仲、巴戟天、鹿茸'
    }
};

function getSeasonKey() {
    const month = new Date().getMonth() + 1;
    if (month >= 3 && month <= 5) return '春';
    if (month >= 6 && month <= 8) return '夏';
    if (month >= 9 && month <= 11) return '秋';
    return '冬';
}

// =========================================================================
//                     各意图处理器 (Handler)
// =========================================================================

async function handleSymptomRecommend(message) {
    const symptoms = extractSymptoms(message);
    const constitution = extractConstitution(message) || '平和质';

    if (symptoms.length === 0) {
        return {
            type: 'text',
            content: '我注意到您可能有一些不适，但我还不太确定具体症状。能描述一下您的症状吗？比如"头痛、失眠、乏力"这样列举，我能更准确地为您推荐。',
            suggestions: ['头痛失眠', '胃痛腹胀', '咳嗽痰多', '腰膝酸软']
        };
    }

    try {
        const result = await generateEmbeddingRecommendation(constitution, symptoms, 3);

        if (result && result.recommendations && result.recommendations.length > 0) {
            const recText = result.recommendations.map((r, i) =>
                `**${i + 1}. ${r.prescriptionName}**（匹配度：${r.score}分）\n${r.reason}`
            ).join('\n\n');

            return {
                type: 'recommendation',
                content: `根据您描述的症状"${symptoms.join('、')}"，结合${constitution}体质特点，为您推荐以下调理方案：\n\n${recText}\n\n⚠️ 以上推荐仅供参考，具体用药请咨询专业中医师。`,
                data: result.recommendations,
                suggestions: ['查看更多方剂', '了解我的体质', '什么是' + (result.recommendations[0]?.prescriptionName || '四君子汤')]
            };
        } else {
            return {
                type: 'text',
                content: `我识别到您的症状包括"${symptoms.join('、')}"，但暂时没有找到高度匹配的方剂。建议您：\n1. 尝试更详细地描述症状\n2. 到"智能推荐"页面使用完整的推荐功能\n3. 如症状持续，请及时就医`,
                suggestions: ['换个说法描述症状', '去智能推荐页面', '查看中药材信息']
            };
        }
    } catch (error) {
        console.error('[Agent] 推荐服务调用失败:', error.message);
        return {
            type: 'text',
            content: '抱歉，推荐服务暂时出现问题。您可以直接使用系统的"智能推荐"功能，或稍后再试。',
            suggestions: ['重试', '查看中药材', '了解体质']
        };
    }
}

async function handleHerbQuery(message) {
    const herbName = extractHerbName(message);

    if (!herbName) {
        // 返回通用中药材介绍
        try {
            const herbs = await Herb.find({}).limit(5).select('name nature taste meridian effect');
            const list = herbs.map(h => `• **${h.name}**：${h.effect || h.nature || ''}`.substring(0, 80)).join('\n');
            return {
                type: 'text',
                content: `您想了解哪种中药材呢？以下是一些常见中药材：\n\n${list}\n\n请告诉我具体的药材名称，比如"人参有什么功效"。`,
                suggestions: ['人参', '黄芪', '当归', '枸杞', '甘草']
            };
        } catch (e) {
            return {
                type: 'text',
                content: '您想了解哪种中药材呢？请告诉我药材名称，比如"人参有什么功效"。',
                suggestions: ['人参', '黄芪', '当归', '枸杞']
            };
        }
    }

    try {
        const herb = await Herb.findOne({
            $or: [
                { name: { $regex: herbName, $options: 'i' } },
                { pinyin: { $regex: herbName, $options: 'i' } }
            ]
        });

        if (herb) {
            let info = `🌿 **${herb.name}**`;
            if (herb.pinyin) info += `（${herb.pinyin}）`;
            info += '\n\n';
            if (herb.nature) info += `**性味**：${herb.nature}\n`;
            if (herb.taste) info += `**味**：${herb.taste}\n`;
            if (herb.meridian) info += `**归经**：${Array.isArray(herb.meridian) ? herb.meridian.join('、') : herb.meridian}\n`;
            if (herb.effect) info += `**功效**：${herb.effect}\n`;
            if (herb.indication) info += `**主治**：${herb.indication}\n`;
            if (herb.dosage) info += `**用量**：${herb.dosage}\n`;
            if (herb.usage) info += `**用法**：${herb.usage}\n`;

            return {
                type: 'herb',
                content: info,
                data: herb,
                suggestions: ['查看含有' + herb.name + '的方剂', '其他中药材', '药膳推荐']
            };
        } else {
            return {
                type: 'text',
                content: `抱歉，暂时没有找到"${herbName}"的详细信息。您可以在"中药材"页面搜索查看。`,
                suggestions: ['人参', '黄芪', '当归', '查看所有中药材']
            };
        }
    } catch (error) {
        console.error('[Agent] 中药材查询失败:', error.message);
        return {
            type: 'text',
            content: '查询中药材信息时出现问题，请稍后再试。',
            suggestions: ['重试', '查看中药材页面']
        };
    }
}

async function handlePrescriptionQuery(message) {
    const prescriptionName = extractPrescriptionName(message);

    if (!prescriptionName) {
        try {
            const prescriptions = await Prescription.find({}).limit(5).select('name functions');
            const list = prescriptions.map(p => `• **${p.name}**：${(p.functions || '').substring(0, 50)}`).join('\n');
            return {
                type: 'text',
                content: `您想了解哪个方剂呢？以下是一些经典方剂：\n\n${list}\n\n请告诉我具体方剂名称，比如"四君子汤是什么"。`,
                suggestions: ['四君子汤', '六味地黄丸', '逍遥散', '归脾汤']
            };
        } catch (e) {
            return {
                type: 'text',
                content: '请告诉我您想了解的方剂名称，比如"四君子汤"。',
                suggestions: ['四君子汤', '六味地黄丸', '逍遥散']
            };
        }
    }

    try {
        const prescription = await Prescription.findOne({
            name: { $regex: prescriptionName.replace(/[汤丸散饮膏丹]/g, ''), $options: 'i' }
        }).populate('composition.herb', 'name');

        if (prescription) {
            let info = `📋 **${prescription.name}**\n\n`;
            if (prescription.source) info += `**出处**：${prescription.source}\n`;
            if (prescription.functions) info += `**功效**：${prescription.functions}\n`;
            if (prescription.indications && prescription.indications.length > 0) {
                info += `**主治**：${prescription.indications.join('、')}\n`;
            }
            if (prescription.composition && prescription.composition.length > 0) {
                const herbs = prescription.composition.map(c => {
                    const name = c.herb?.name || c.herb || '未知';
                    return c.dosage ? `${name} ${c.dosage}` : name;
                }).join('、');
                info += `**组成**：${herbs}\n`;
            }
            if (prescription.usage) info += `**用法**：${prescription.usage}\n`;

            return {
                type: 'prescription',
                content: info,
                data: prescription,
                suggestions: ['这个方剂治什么', '类似的方剂', '查看中药材详情']
            };
        } else {
            return {
                type: 'text',
                content: `抱歉，暂时没有找到"${prescriptionName}"的详细信息。`,
                suggestions: ['四君子汤', '六味地黄丸', '逍遥散', '查看方剂列表']
            };
        }
    } catch (error) {
        console.error('[Agent] 方剂查询失败:', error.message);
        return {
            type: 'text',
            content: '查询方剂信息时出现问题，请稍后再试。',
            suggestions: ['重试', '查看方剂页面']
        };
    }
}

async function handleConstitutionInfo(message) {
    const constitution = extractConstitution(message);

    if (!constitution) {
        return {
            type: 'text',
            content: '中医将人的体质分为九种类型：\n\n' +
                '1. **平和质** — 阴阳气血调和，身体健康\n' +
                '2. **气虚质** — 元气不足，容易疲乏、气短\n' +
                '3. **阳虚质** — 阳气不足，手脚发凉、怕冷\n' +
                '4. **阴虚质** — 阴液亏少，口燥咽干、手足心热\n' +
                '5. **痰湿质** — 痰湿凝聚，体形肥胖、腹部松软\n' +
                '6. **湿热质** — 湿热内蕴，面垢油光、口苦口臭\n' +
                '7. **血瘀质** — 血行不畅，肤色晦暗、易生斑点\n' +
                '8. **气郁质** — 气机郁滞，情绪低落、多愁善感\n' +
                '9. **特禀质** — 先天特殊，容易过敏\n\n' +
                '您可以告诉我想了解哪种体质，或者去做"体质辨识"问卷测试。',
            suggestions: ['气虚质', '阳虚质', '阴虚质', '去做体质测试']
        };
    }

    const description = constitutionService.getConstitutionDescription(constitution);

    if (description) {
        let info = `🏷️ **${constitution}**\n\n`;
        if (description.characteristics) {
            info += `**特征**：${Array.isArray(description.characteristics) ? description.characteristics.join('、') : description.characteristics}\n\n`;
        }
        if (description.advice) {
            info += `**调理建议**：${Array.isArray(description.advice) ? description.advice.join('；') : description.advice}\n\n`;
        }
        if (description.diet) {
            info += `**饮食建议**：${Array.isArray(description.diet) ? description.diet.join('、') : description.diet}\n\n`;
        }
        if (description.avoidFood) {
            info += `**忌食**：${Array.isArray(description.avoidFood) ? description.avoidFood.join('、') : description.avoidFood}\n`;
        }

        // 如果描述信息不够丰富，补充通用信息
        if (info.split('\n').length <= 4) {
            info = getConstitutionFallbackInfo(constitution);
        }

        return {
            type: 'constitution',
            content: info,
            data: { constitution, description },
            suggestions: [`${constitution}适合吃什么`, `${constitution}的方剂`, '做体质测试']
        };
    } else {
        return {
            type: 'constitution',
            content: getConstitutionFallbackInfo(constitution),
            suggestions: [`${constitution}适合吃什么`, '其他体质', '做体质测试']
        };
    }
}

function getConstitutionFallbackInfo(constitution) {
    const info = {
        '平和质': '🏷️ **平和质**\n\n**特征**：阴阳气血调和，体形匀称，面色红润，精力充沛\n**调理原则**：维持平衡，合理膳食，适量运动\n**饮食建议**：饮食均衡，不偏食，多食五谷杂粮、新鲜蔬果\n**推荐药膳**：山药薏仁粥、枸杞红枣茶',
        '气虚质': '🏷️ **气虚质**\n\n**特征**：容易疲乏，气短懒言，自汗，舌淡红\n**调理原则**：益气健脾，补气固表\n**饮食建议**：山药、黄芪、大枣、鸡肉、小米\n**忌食**：生冷寒凉、油腻不消化\n**推荐药膳**：黄芪炖鸡、四君子汤、山药排骨汤',
        '阳虚质': '🏷️ **阳虚质**\n\n**特征**：手脚发凉，畏寒怕冷，喜热饮食，精神不振\n**调理原则**：温补阳气，散寒通络\n**饮食建议**：羊肉、核桃、韭菜、生姜、桂圆\n**忌食**：寒凉食物、冷饮\n**推荐药膳**：当归生姜羊肉汤、桂圆红枣茶',
        '阴虚质': '🏷️ **阴虚质**\n\n**特征**：口燥咽干，手足心热，喜冷饮，大便干燥\n**调理原则**：滋阴润燥，养阴清热\n**饮食建议**：百合、银耳、梨、鸭肉、蜂蜜\n**忌食**：辛辣燥热、煎炸食物\n**推荐药膳**：银耳百合羹、枸杞菊花茶',
        '痰湿质': '🏷️ **痰湿质**\n\n**特征**：体形肥胖，腹部松软，痰多，口黏\n**调理原则**：健脾化湿，利湿祛痰\n**饮食建议**：薏苡仁、冬瓜、芡实、山楂、陈皮\n**忌食**：甜腻滋补、油腻食物\n**推荐药膳**：薏仁赤小豆汤、陈皮茶',
        '湿热质': '🏷️ **湿热质**\n\n**特征**：面垢油光，口苦口臭，易生痤疮，大便粘滞\n**调理原则**：清热利湿，疏肝利胆\n**饮食建议**：绿豆、苦瓜、黄瓜、冬瓜、莲藕\n**忌食**：辛辣刺激、油腻甘甜\n**推荐药膳**：绿豆薏仁汤、菊花决明子茶',
        '血瘀质': '🏷️ **血瘀质**\n\n**特征**：肤色晦暗，容易出现瘀斑，口唇暗淡\n**调理原则**：活血化瘀，行气通络\n**饮食建议**：山楂、黑木耳、红花、玫瑰花、醋\n**忌食**：寒凉收涩\n**推荐药膳**：山楂红糖水、玫瑰花茶、醋泡黑豆',
        '气郁质': '🏷️ **气郁质**\n\n**特征**：情绪抑郁，多愁善感，咽中如有异物\n**调理原则**：疏肝理气，开郁散结\n**饮食建议**：玫瑰花、佛手、陈皮、柑橘、薄荷\n**忌食**：收涩酸性食物\n**推荐药膳**：玫瑰花茶、佛手柑茶、薄荷粥',
        '特禀质': '🏷️ **特禀质**\n\n**特征**：先天禀赋异常，易过敏，如过敏性鼻炎、荨麻疹\n**调理原则**：益气固表，养血消风\n**饮食建议**：大枣、黄芪、灵芝、山药、蜂蜜\n**忌食**：已知过敏食物、辛辣刺激\n**推荐药膳**：黄芪大枣茶、灵芝炖鸡'
    };
    return info[constitution] || `🏷️ **${constitution}**\n\n请到"体质辨识"页面进行详细的体质评估，获取个性化调理方案。`;
}

async function handleSeasonalHealth(message) {
    const currentTerm = getCurrentSolarTerm();
    const seasonKey = getSeasonKey();
    const advice = seasonalAdvice[seasonKey];

    let content = `🌿 当前节气：**${currentTerm}**（${advice.season}）\n\n`;
    content += `**养生原则**：${advice.principle}\n\n`;
    content += `**推荐食物**：${advice.foods}\n\n`;
    content += `**养生提示**：${advice.tips}\n\n`;
    content += `**推荐药材**：${advice.herbs}`;

    return {
        type: 'seasonal',
        content,
        suggestions: ['当季药膳推荐', '适合我体质的养生', '查看节气详情']
    };
}

async function handleRecipeQuery(message) {
    try {
        const constitution = extractConstitution(message);
        let filtered = [...recipesData];

        if (constitution) {
            const constitutionFiltered = filtered.filter(r =>
                r.targetConstitution && r.targetConstitution.includes(constitution)
            );
            if (constitutionFiltered.length > 0) {
                filtered = constitutionFiltered;
            }
        }

        const recipes = filtered.slice(0, 3);

        if (recipes && recipes.length > 0) {
            const list = recipes.map((r, i) => {
                let item = `**${i + 1}. ${r.name}**`;
                if (r.functions) item += `\n功效：${r.functions}`;
                if (r.ingredients && r.ingredients.length > 0) {
                    item += `\n食材：${r.ingredients.map(ing => typeof ing === 'object' ? `${ing.name}${ing.amount ? ' ' + ing.amount : ''}` : ing).join('、')}`;
                }
                return item;
            }).join('\n\n');

            return {
                type: 'recipe',
                content: `🍲 为您推荐以下药膳食疗方案：\n\n${list}\n\n更多药膳可以在"药膳食疗"页面查看。`,
                data: recipes,
                suggestions: ['更多食疗方案', '适合气虚的食疗', '季节养生']
            };
        } else {
            return {
                type: 'text',
                content: '🍲 药膳食疗是中医"药食同源"理念的实践。目前我可以为您推荐一些经典药膳：\n\n• **黄芪炖鸡** — 益气健脾\n• **山药排骨汤** — 补脾养胃\n• **银耳百合羹** — 滋阴润肺\n• **红枣枸杞粥** — 补血养颜\n\n您可以去"药膳食疗"页面查看更多食疗方案。',
                suggestions: ['适合我体质的药膳', '季节养生', '查看药膳页面']
            };
        }
    } catch (error) {
        console.error('[Agent] 药膳查询失败:', error.message);
        return {
            type: 'text',
            content: '🍲 推荐几款经典养生药膳：\n\n• **黄芪炖鸡** — 益气健脾\n• **山药排骨汤** — 补脾养胃\n• **银耳百合羹** — 滋阴润肺\n\n更多药膳可以在"药膳食疗"页面查看。',
            suggestions: ['查看药膳页面', '季节养生', '中药材查询']
        };
    }
}

async function handleKnowledgeQuery(message) {
    try {
        const searchTerms = message.replace(/什么是|介绍一下|了解|解释|告诉我/g, '').trim();
        let articles = [];

        if (searchTerms.length > 1) {
            articles = await Knowledge.find({
                $or: [
                    { title: { $regex: searchTerms, $options: 'i' } },
                    { category: { $regex: searchTerms, $options: 'i' } },
                    { tags: { $regex: searchTerms, $options: 'i' } }
                ]
            }).limit(3).select('title summary category');
        }

        if (articles.length === 0) {
            articles = await Knowledge.find({}).limit(3).select('title summary category');
        }

        if (articles.length > 0) {
            const list = articles.map((a, i) =>
                `**${i + 1}. ${a.title}**${a.category ? `（${a.category}）` : ''}\n${a.summary ? a.summary.substring(0, 80) + '...' : ''}`
            ).join('\n\n');

            return {
                type: 'knowledge',
                content: `📚 为您找到以下相关知识：\n\n${list}\n\n更多内容可以在"知识库"页面浏览。`,
                data: articles,
                suggestions: ['中医基础理论', '养生保健', '查看知识库']
            };
        }

        return {
            type: 'text',
            content: '📚 中医药是中华民族的瑰宝。您可以到"知识库"页面浏览以下内容：\n\n• 中医基础理论\n• 养生保健知识\n• 常见疾病的中医调理\n• 药食同源科普\n\n请问您想了解哪方面的知识？',
            suggestions: ['养生知识', '中药材入门', '体质辨识', '查看知识库']
        };
    } catch (error) {
        console.error('[Agent] 知识查询失败:', error.message);
        return {
            type: 'text',
            content: '获取知识内容时出现问题，您可以直接访问"知识库"页面浏览。',
            suggestions: ['重试', '查看知识库']
        };
    }
}

function handleGeneral(message) {
    const greetings = ['你好', 'hello', 'hi', '在吗', '嗨'];
    const whoAre = ['你是谁', '你叫什么', '你会什么', '能做什么', '你能干什么'];
    const thanks = ['谢谢', '感谢', '多谢'];
    const bye = ['再见', '拜拜', '拜了'];

    const msg = message.toLowerCase();

    if (thanks.some(w => msg.includes(w))) {
        return {
            type: 'text',
            content: '不客气！😊 很高兴能帮到您。如果还有其他疑问，随时可以问我。',
            suggestions: ['查看中药材', '了解体质', '药膳推荐']
        };
    }

    if (bye.some(w => msg.includes(w))) {
        return {
            type: 'text',
            content: '再见！祝您身体健康！🌿 有需要随时来找我～',
            suggestions: []
        };
    }

    if (whoAre.some(w => msg.includes(w))) {
        return {
            type: 'text',
            content: '您好！我是**中医药智能助手** 🌿\n\n我可以帮您：\n\n🔍 **症状分析** — 告诉我您的症状，如"头痛、失眠"，我为您推荐合适的方剂\n💊 **中药材查询** — 输入药材名称了解功效、性味、归经\n📋 **方剂查询** — 查询经典方剂的组成和功效\n🧬 **体质咨询** — 了解九种中医体质类型和调理建议\n🍲 **药膳推荐** — 获取养生食疗方案\n🌸 **节气养生** — 了解当前节气的养生之道\n📚 **中医知识** — 浏览中医药科普内容\n\n试试直接问我问题吧！',
            suggestions: ['我最近头痛', '人参有什么功效', '我是什么体质', '当季养生建议']
        };
    }

    // 默认欢迎语
    return {
        type: 'text',
        content: '您好！我是您的**中医药智能助手** 🌿\n\n有什么我可以帮您的吗？您可以直接描述症状、询问中药材或方剂信息。',
        suggestions: ['我最近失眠', '人参的功效', '气虚怎么调理', '当季养生建议']
    };
}

// =========================================================================
//                       主入口：处理用户消息
// =========================================================================

async function processMessage(message, userId = null) {
    if (!message || message.trim().length === 0) {
        return handleGeneral('你好');
    }

    const intent = classifyIntent(message);
    console.log(`[Agent] 用户消息: "${message}" -> 意图: ${intent}`);

    let response;

    switch (intent) {
        case INTENTS.SYMPTOM_RECOMMEND:
            response = await handleSymptomRecommend(message);
            break;
        case INTENTS.HERB_QUERY:
            response = await handleHerbQuery(message);
            break;
        case INTENTS.PRESCRIPTION_QUERY:
            response = await handlePrescriptionQuery(message);
            break;
        case INTENTS.CONSTITUTION_INFO:
            response = await handleConstitutionInfo(message);
            break;
        case INTENTS.SEASONAL_HEALTH:
            response = await handleSeasonalHealth(message);
            break;
        case INTENTS.RECIPE_QUERY:
            response = await handleRecipeQuery(message);
            break;
        case INTENTS.KNOWLEDGE_QUERY:
            response = await handleKnowledgeQuery(message);
            break;
        case INTENTS.GENERAL:
        default:
            response = handleGeneral(message);
            break;
    }

    return {
        ...response,
        intent,
        timestamp: new Date().toISOString()
    };
}

module.exports = {
    processMessage,
    classifyIntent,
    INTENTS
};
