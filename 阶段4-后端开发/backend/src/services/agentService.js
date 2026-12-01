/**
 * =========================================================================
 *              岐黄 AI 向导服务 (TCM AI Guide Agent Service)
 * =========================================================================
 *
 * 【模块职责】
 * 担任全站“AI 引导员 + 智能中医向导”双引擎职责：
 * 1. 网站导览与当前页上下文指引：明确告诉用户网站有什么能力、当前页怎么用，并提供一键直达卡片。
 * 2. 中医专业问答与深层跳转：结合用户已测体质、用药禁忌档案与多轮上下文实体，
 *    提供症状配伍预览、数据库级本草/方剂精准检索、体质与节气调养建议，并支持带参直达目标页面。
 */

const Herb = require('../models/Herb');
const Prescription = require('../models/Prescription');
const Knowledge = require('../models/Knowledge');
const Recipe = require('../models/Recipe');
const { ensureRecipesSeeded } = require('./recipeSeedService');
const { ALL_CONSTITUTIONS } = require('../constants/tcm');
const { generateEmbeddingRecommendation } = require('../knowledge-graph/recommendService');
const { parseSymptomInput, synonymMap, standardSymptoms } = require('../knowledge-graph/symptomNormalizer');
const constitutionService = require('./constitutionService');
const { normalizeSafetyProfile } = require('./safetyGuard');

// =========================================================================
//                          意图类型定义
// =========================================================================

const INTENTS = {
    PAGE_GUIDE: 'page_guide',                 // 当前页面怎么用（页面上下文指引）
    SYMPTOM_RECOMMEND: 'symptom_recommend',   // 症状 → 方剂推荐
    HERB_QUERY: 'herb_query',                 // 中药材查询
    PRESCRIPTION_QUERY: 'prescription_query', // 方剂查询
    CONSTITUTION_INFO: 'constitution_info',   // 体质咨询
    SEASONAL_HEALTH: 'seasonal_health',       // 节气养生
    RECIPE_QUERY: 'recipe_query',             // 药膳食疗
    KNOWLEDGE_QUERY: 'knowledge_query',       // 知识库查询
    NAVIGATION_GUIDE: 'navigation_guide',     // 网站功能导航指引
    GENERAL: 'general'                        // 通用问候/引导
};

const CONSTITUTIONS = ALL_CONSTITUTIONS;

// 常见同义正则转义
const escapeRegExp = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// =========================================================================
//                    全站导航地图与页面向导提示
// =========================================================================

const navigationMap = [
    {
        route: '/tongue',
        name: 'AI 望舌辨证馆',
        description: '上传舌照实时采样或点选经典舌象，可视化解读五脏状态并匹配方膳',
        icon: '👅',
        keywords: ['望舌', '舌诊', '舌象', '看舌头', '舌苔', '拍照', 'ai望舌', '舌质', '裂纹舌', '齿痕', '望诊'],
        needLogin: false
    },
    {
        route: '/recommend',
        name: '智能体质辨证',
        description: '支持 60 题国标体质测评 + 症状输入 + 孕期过敏禁忌筛查开参考方',
        icon: '☯️',
        keywords: ['智能辨证', '智能推荐', '体质辨识', '体质测试', '做测试', '自测', '推荐方剂', '症状推荐', '对症推荐', '找方子', '辩证'],
        needLogin: false
    },
    {
        route: '/knowledge-graph',
        name: '知识图谱漫游',
        description: '点击方剂、药材、症状与体质星轨节点，直观探索中医药关联网络',
        icon: '🕸️',
        keywords: ['知识图谱', '图谱', '关系图', '配伍关系', '节点', '漫游', '图谱探索', '看图谱'],
        needLogin: false
    },
    {
        route: '/doctors',
        name: '名医 AI 预问诊',
        description: 'AI 梳理主诉病历后匹配坐诊中医师，支持模拟下单预约与评价闭环',
        icon: '🩺',
        keywords: ['名医', '医生', '找医生', '问医生', '预问诊', '在线问诊', '问诊', '挂号', '预约', '大夫', '看大夫'],
        needLogin: false
    },
    {
        route: '/herbs',
        name: '本草百科',
        description: '检索中药材的性味归经、功效主治、用法用量与使用禁忌',
        icon: '🌿',
        keywords: ['本草', '中药材', '药材', '查药', '药材大全', '中药', '看药', '找药', '药材查询', '草药', '中草药', '本草百科'],
        needLogin: false
    },
    {
        route: '/prescriptions',
        name: '经典方剂库',
        description: '研读经典名方组成、君臣佐使配伍、主治证候及加减化裁',
        icon: '📜',
        keywords: ['方剂库', '方剂大全', '方剂列表', '经典方剂', '查方剂', '看方剂', '找方剂', '全部方剂'],
        needLogin: false
    },
    {
        route: '/recipes',
        name: '药膳食疗馆',
        description: '按体质与类别挑选养生汤饮粥膳，查看详细食材步骤与忌口提示',
        icon: '🍲',
        keywords: ['药膳', '食疗', '食谱', '养生食谱', '煲汤', '药膳食疗', '食补', '养生粥', '养生茶'],
        needLogin: false
    },
    {
        route: '/seasonal',
        name: '节气养生馆',
        description: '查看当前节气时令气候特征、应季药食调养建议与养生贴士',
        icon: '🌸',
        keywords: ['节气养生', '节气详情', '节气页面', '当季', '时令', '二十四节气'],
        needLogin: false
    },
    {
        route: '/knowledge',
        name: '中医科普库',
        description: '浏览阴阳五行、经络穴位、望闻问切等中医药科普图文专栏',
        icon: '📚',
        keywords: ['知识库', '科普库', '中医科普', '科普文章', '看文章', '学中医'],
        needLogin: false
    },
    {
        route: '/community',
        name: '养生社区',
        description: '浏览与发布体质调理心得、食疗打卡分享，与同好交流互动',
        icon: '👥',
        keywords: ['社区', '论坛', '交流', '讨论', '发帖', '帖子', '健康社区', '养生社区'],
        needLogin: false
    },
    {
        route: '/report',
        name: '个人调养卷轴',
        description: '汇总九种体质得分、望舌结论、安全忌口与食疗穴位，支持导出长图/PDF',
        icon: '📜',
        keywords: ['报告', '调养报告', '卷轴', '健康报告', '长图', '导出报告', '打印报告', '调养卷轴', '体检单'],
        needLogin: false
    },
    {
        route: '/my-orders',
        name: '我的问诊订单',
        description: '查看在线问诊预约订单状态、支付明细与复诊评价入口',
        icon: '🧾',
        keywords: ['订单', '我的订单', '支付记录', '预约记录'],
        needLogin: true
    },
    {
        route: '/history',
        name: '历史辨证记录',
        description: '回看历史智能辨证结果、收藏的名方及对应症状记录',
        icon: '🕓',
        keywords: ['历史', '历史记录', '推荐历史', '记录', '收藏', '我的收藏', '收藏夹'],
        needLogin: true
    },
    {
        route: '/profile',
        name: '个人健康档案',
        description: '管理个人体质结果，配置孕期、哺乳期、过敏原及慢病用药禁忌',
        icon: '👤',
        keywords: ['个人中心', '健康档案', '禁忌档案', '个人信息', '我的资料', '修改资料'],
        needLogin: true
    },
    {
        route: '/algorithm',
        name: 'TransE 算法演示',
        description: '了解知识图谱三元组嵌入与体质规则加权的推荐引擎技术原理',
        icon: '🧪',
        keywords: ['算法', '演示', '算法演示', 'transe', '技术原理', '推荐原理'],
        needLogin: false
    },
    {
        route: '/login',
        name: '登录账号',
        description: '登录个人账号以保存体质档案、禁忌风控设置及问诊订单',
        icon: '🔑',
        keywords: ['登录', '登陆', '登入', '怎么登录'],
        needLogin: false
    },
    {
        route: '/register',
        name: '注册账号',
        description: '注册新账号开启您的个性化中医体质健康档案管理',
        icon: '📝',
        keywords: ['注册', '创建账号', '开号', '新用户', '怎么注册'],
        needLogin: false
    },
    {
        route: '/',
        name: '首页体验舱',
        description: '浏览二十四节气时令卡、每日本草雅签、快速自查与经络微练',
        icon: '🏠',
        keywords: ['首页', '主页', '回到首页', '返回首页', '回首页'],
        needLogin: false
    }
];

const PAGE_GUIDE_TIPS = {
    '/': {
        name: '首页体验舱',
        summary: '这里汇集了实时二十四节气养生卡与三大轻互动：**每日本草雅签**、**AI 一句话快筛**和**经络穴位 60 秒呼吸微练**。',
        steps: [
            '不知道自己偏什么体质？可以先去【AI 望舌辨证馆】传照片或选经典舌象自查',
            '想直接拿方剂与食疗参考？可去【智能体质辨证】做症状/问卷评估',
            '想直观探索方药对应关系？可进入【知识图谱漫游】'
        ],
        nextRoutes: ['/tongue', '/recommend', '/knowledge-graph', '/doctors'],
        suggestions: ['带我去AI望舌辨证', '我最近失眠多梦', '人参有什么功效', '知识图谱在哪']
    },
    '/tongue': {
        name: 'AI 望舌辨证馆',
        summary: '望舌是中医“望闻问切”之首。本页支持上传自然光舌照自动采样色苔，也可直接点选 4 种经典舌象样本对比自查。',
        steps: [
            '上传清晰正对光线的舌面照片，或点击左侧“淡白胖大 / 红绛少苔 / 黄腻苔 / 紫暗瘀点”样本',
            '根据实际情况加选【边缘齿痕】【裂纹舌】等辅助特征并更新判定',
            '点击右侧互动舌图分区查看心肺、脾胃、肝胆、肾对应状态，并一键带入【智能体质辨证】或【名医预问诊】'
        ],
        nextRoutes: ['/recommend', '/doctors', '/recipes'],
        suggestions: ['黄腻苔是什么体质', '白虎汤有什么功效', '带我去智能体质辨证']
    },
    '/knowledge-graph': {
        name: '中医药知识图谱漫游',
        summary: '本页将后台 1400+ 中医实体与 3600+ 关系开放为可点击的径向星轨图，方便查看“方剂—药材—症状—体质—性味—归经”的立体关联。',
        steps: [
            '在顶部搜索框输入药材、方剂或症状名（如人参、四君子汤、失眠）并切换中心节点',
            '直接点击画布上的任意外围节点，图谱会自动以该节点为中心继续展开漫游',
            '右上角支持“回退上一步”，右侧面板同步展示当前中心实体的百科与跳转按钮'
        ],
        nextRoutes: ['/prescriptions', '/herbs', '/recommend'],
        suggestions: ['四君子汤的组成', '人参有什么功效', '含黄芪的方剂有哪些']
    },
    '/recommend': {
        name: '智能体质辨证推荐',
        summary: '本页集成了“60 题国标体质问卷 + 症状组合分析 + 人群用药禁忌风控前置拦截”。',
        steps: [
            '可先完成标准体质测评，或在右侧直接选择体质并补充症状（支持口语输入与标准症状点选）',
            '务必展开并如实勾选【孕期/哺乳期/过敏药材/慢病史】，系统会自动拦截慎用或禁用药味',
            '生成的方案可直接收藏、核对加减化裁，或点击转诊卡片携带主诉去预约名医'
        ],
        nextRoutes: ['/doctors', '/tongue', '/recipes'],
        suggestions: ['九种体质有什么区别', '气虚质适合吃什么药膳', '带我去名医预问诊']
    },
    '/doctors': {
        name: '名医 AI 预问诊',
        summary: '可在预约医师前由 AI 预问诊梳理主诉症状、病程与禁忌摘要，并支持模拟预约下单与评价。',
        steps: [
            '按科室或擅长体质挑选坐诊医师，点击发起图文/预问诊',
            '若尚未做过体质评估，也可先去【AI 望舌辨证馆】或【智能辨证】完善信息再预约',
            '下单后可在【我的问诊订单】跟进沟通与评价闭环'
        ],
        nextRoutes: ['/my-orders', '/recommend', '/tongue'],
        suggestions: ['我最近胃胀乏力', '带我去我的问诊订单', '带我去智能体质辨证']
    },
    '/report': {
        name: '个人中医调养卷轴',
        summary: '将您的九种体质评估、望舌自查结果、安全忌口红线、推荐药膳与穴位合成为一份国风调养报告，可保存高清长图或打印 PDF。',
        steps: [
            '页面会自动聚合您做过的体质测试、AI 望舌、禁忌风控与药膳数据（未登录也可自由切换体质预览）',
            '点击上方“保存高清长图”或“打印 / 导出 PDF”，即可保存或用于答辩/复诊展示'
        ],
        nextRoutes: ['/recommend', '/tongue', '/doctors'],
        suggestions: ['带我去AI望舌辨证', '带我去智能体质辨证', '带我去名医预问诊']
    },
    '/herbs': {
        name: '本草百科',
        summary: '可按名称或拼音搜索中药材，点击卡片查看四气五味、归经、功效主治与使用禁忌。',
        steps: [
            '输入想查的药材（如黄芪、当归、连翘），或直接问我某味药的功效与配伍方剂',
            '也可以点“图谱中查看”了解该药材常出现在哪些经典方剂中'
        ],
        nextRoutes: ['/knowledge-graph', '/prescriptions'],
        suggestions: ['黄芪有什么功效', '含人参的方剂有哪些', '带我去知识图谱漫游']
    },
    '/prescriptions': {
        name: '经典方剂库',
        summary: '汇总经典名方的类别、君臣佐使药味组成、适应证候及加减化裁建议。',
        steps: [
            '支持按“补益剂/解表剂/清热剂”等分类或关键词筛选，登录后可收藏常用方剂',
            '想知道某方剂的药味关系网，可直接点击卡片或问我帮你跳到知识图谱中心节点'
        ],
        nextRoutes: ['/knowledge-graph', '/herbs', '/recommend'],
        suggestions: ['逍遥散是什么', '六味地黄丸的禁忌', '带我去知识图谱漫游']
    },
    '/recipes': {
        name: '药膳食疗馆',
        summary: '秉持“药食同源”理念，按九种体质与汤/粥/茶/菜分类精选居家食疗方案。',
        steps: [
            '先按自己的体质标签筛选（如气虚质、阴虚质、湿热质），再点开菜谱查看精准克重与步骤',
            '若拿不准自身体质，建议先测【AI 望舌】或【智能辨证】'
        ],
        nextRoutes: ['/seasonal', '/tongue', '/recommend'],
        suggestions: ['当季适合吃什么', '气虚质适合什么药膳', '带我去节气养生馆']
    }
};

// =========================================================================
//                      工具函数：构建导航卡片与分类意图
// =========================================================================

const toNavCard = (item, overrides = {}) => ({
    route: overrides.route || item.route,
    name: overrides.name || item.name,
    icon: overrides.icon || item.icon,
    description: overrides.description || item.description,
    needLogin: Boolean(item.needLogin)
});

const findNavByRoute = (route) => navigationMap.find((n) => n.route === route);

const makeDeepNavCard = (baseRoute, customRoute, customName, customDesc) => {
    const base = findNavByRoute(baseRoute);
    if (!base) return null;
    return toNavCard(base, {
        route: customRoute || base.route,
        name: customName || base.name,
        description: customDesc || base.description
    });
};

const intentPatterns = {
    [INTENTS.PAGE_GUIDE]: {
        keywords: [
            '当前页面怎么用', '本页怎么用', '这个页面怎么用', '当前页指南', '本页指南',
            '这一页怎么用', '这个功能怎么用', '我下一步', '下一步做什么', '这里怎么玩'
        ],
        priority: 15
    },
    [INTENTS.NAVIGATION_GUIDE]: {
        keywords: [
            '带我去', '带我逛', '帮我找', '怎么找', '在哪里', '在哪儿', '哪里有', '哪个页面',
            '怎么去', '怎么用', '怎么进入', '怎么打开', '找不到', '去哪里', '跳转', '导航',
            '入口在哪', '页面在哪', '功能在哪', '去查看', '去测试', '去看',
            '有什么功能', '全站导览', '功能总览', '网站怎么用', '网站介绍', '新手怎么用',
            '带我体验', '都有什么', '有哪些功能', '查看全部方剂', '查看全部药材', '看知识图谱'
        ],
        priority: 13
    },
    [INTENTS.SYMPTOM_RECOMMEND]: {
        keywords: [
            '症状', '不舒服', '难受', '怎么办', '怎么调理', '症状找调理', '帮我分析症状',
            '推荐', '吃什么药', '开个方', '头痛', '头疼', '失眠', '咳嗽',
            '感冒', '发烧', '发热', '乏力', '疲劳', '腰痛', '胃痛', '胃胀',
            '拉肚子', '便秘', '恶心', '腹泻', '腹胀', '上火', '怕冷', '手脚冰凉',
            '出汗', '多汗', '盗汗', '心悸', '焦虑', '食欲不振', '没胃口',
            '嗓子疼', '喉咙痛', '鼻塞', '流鼻涕', '眩晕', '头晕', '气短', '没力气',
            '关节痛', '月经', '痛经', '口干', '口苦', '耳鸣', '眼干', '多梦', '长痘',
            '治疗', '方剂推荐', '有什么方'
        ],
        priority: 10
    },
    [INTENTS.HERB_QUERY]: {
        keywords: [
            '查药', '查方', '中药', '药材', '功效', '性味', '归经', '用量', '中草药', '草药', '本草',
            '含什么方剂', '含有', '人参', '黄芪', '当归', '枸杞', '甘草', '白术', '茯苓',
            '大枣', '陈皮', '半夏', '柴胡', '川芎', '熟地黄', '白芍', '知母', '黄柏', '麻黄', '桂枝'
        ],
        priority: 8
    },
    [INTENTS.PRESCRIPTION_QUERY]: {
        keywords: [
            '方剂', '药方', '配方', '处方', '组成', '汤', '四君子', '六味', '逍遥',
            '归脾', '补中益气', '参苓白术', '桂枝汤', '麻黄汤', '小柴胡', '白虎汤',
            '一贯煎', '血府逐瘀', '生脉散', '玉屏风', '酸枣仁汤', '方名', '经典方'
        ],
        priority: 8
    },
    [INTENTS.CONSTITUTION_INFO]: {
        keywords: [
            '体质', '气虚', '阳虚', '阴虚', '血虚', '痰湿', '湿热', '气郁', '血瘀',
            '特禀', '平和', '体质辨识', '什么体质', '体质类型', '体质特征', '体质调理', '黄腻苔'
        ],
        priority: 9
    },
    [INTENTS.SEASONAL_HEALTH]: {
        keywords: [
            '节气', '当季', '时令', '春天', '夏天', '秋天', '冬天',
            '春季', '夏季', '秋季', '冬季', '立春', '雨水', '惊蛰', '春分',
            '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
            '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪',
            '大雪', '冬至', '小寒', '大寒'
        ],
        priority: 7
    },
    [INTENTS.RECIPE_QUERY]: {
        keywords: [
            '药膳', '食疗', '养生汤', '煲汤', '食谱', '养生粥', '怎么吃',
            '吃什么好', '食补', '进补', '养生茶', '代茶饮', '药膳食疗', '看药膳'
        ],
        priority: 7
    },
    [INTENTS.KNOWLEDGE_QUERY]: {
        keywords: [
            '科普', '知识', '了解', '介绍', '解释', '中医理论', '望闻问切',
            '阴阳', '五行', '经络', '穴位', '针灸', '学习', '入门'
        ],
        priority: 5
    },
    [INTENTS.GENERAL]: {
        keywords: ['你好', 'hello', 'hi', '在吗', '你是谁', '能做什么', '帮助', '谢谢', '感谢', '再见', '拜拜', '重试'],
        priority: 0
    }
};

function classifyIntent(message) {
    const msg = message.trim().toLowerCase();

    // 显式“带我去/查看/去xx页”优先走全站导航
    if (/^(带我去|去|打开|进入|查看全部)/.test(msg) || msg.includes('页面') || msg.includes('入口在哪')) {
        if (PAGE_GUIDE_TIPS && /当前页面|本页|这一页/.test(msg)) {
            return INTENTS.PAGE_GUIDE;
        }
        return INTENTS.NAVIGATION_GUIDE;
    }

    let bestIntent = INTENTS.GENERAL;
    let bestScore = 0;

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

    const allSymptomWords = [
        ...Object.keys(synonymMap),
        ...Object.values(synonymMap),
        ...standardSymptoms
    ];
    const symptomMatchCount = allSymptomWords.filter((w) => msg.includes(w)).length;

    if (bestIntent === INTENTS.GENERAL && symptomMatchCount >= 1) {
        return INTENTS.SYMPTOM_RECOMMEND;
    }
    if (symptomMatchCount >= 2 && bestIntent !== INTENTS.NAVIGATION_GUIDE && bestIntent !== INTENTS.PAGE_GUIDE) {
        return INTENTS.SYMPTOM_RECOMMEND;
    }

    // 2~7字“xxx汤/丸/散/饮/膏/丹”直接识别为方剂查询
    if (bestIntent === INTENTS.GENERAL && /^[\u4e00-\u9fa5]{2,7}[汤丸散饮膏丹]$/.test(msg)) {
        return INTENTS.PRESCRIPTION_QUERY;
    }

    // 直接输入已知方剂或药材名（未命中其他高优意图时）
    if (bestIntent === INTENTS.GENERAL) {
        if (extractPrescriptionName(message)) return INTENTS.PRESCRIPTION_QUERY;
        if (extractHerbName(message)) return INTENTS.HERB_QUERY;
    }

    return bestIntent;
}

// =========================================================================
//                          实体提取与库级模糊匹配
// =========================================================================

function extractSymptoms(message) {
    const parsed = parseSymptomInput(message);
    if (parsed.length <= 1) {
        const found = [];
        for (const syn of Object.keys(synonymMap)) {
            if (message.includes(syn)) found.push(syn);
        }
        for (const symptom of standardSymptoms) {
            if (message.includes(symptom) && !found.includes(symptom)) found.push(symptom);
        }
        if (found.length > 0) return found;
    }
    return parsed;
}

function extractConstitution(message) {
    for (const c of CONSTITUTIONS) {
        if (message.includes(c)) return c;
    }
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
        '阿胶', '龙眼肉', '酸枣仁', '远志', '合欢皮', '柏子仁', '白及', '三七', '葛根'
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
        '防己黄芪汤', '独活寄生汤', '川芎茶调散', '镇肝熄风汤', '一贯煎'
    ];
    for (const p of commonPrescriptions) {
        if (message.includes(p)) return p;
    }
    for (const p of commonPrescriptions) {
        const shortName = p.replace(/[汤丸散饮膏丹]/g, '');
        if (shortName.length >= 2 && message.includes(shortName)) return p;
    }
    return null;
}

const cleanEntitySearchToken = (message) =>
    message
        .replace(/请问|帮我|查一下|查询|看看|介绍|什么是|有什么|有哪些|功效|作用|性味|归经|主治|用法|用量|组成|配方|禁忌|慎用|注意|的|方剂|药材|中药|中草药|？|\?/g, '')
        .trim();

// =========================================================================
//                       节气养生数据
// =========================================================================

function getCurrentSolarTerm() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();

    const solarTerms = [
        { name: '小寒', month: 1, startDay: 5 }, { name: '大寒', month: 1, startDay: 20 },
        { name: '立春', month: 2, startDay: 4 }, { name: '雨水', month: 2, startDay: 19 },
        { name: '惊蛰', month: 3, startDay: 6 }, { name: '春分', month: 3, startDay: 21 },
        { name: '清明', month: 4, startDay: 5 }, { name: '谷雨', month: 4, startDay: 20 },
        { name: '立夏', month: 5, startDay: 6 }, { name: '小满', month: 5, startDay: 21 },
        { name: '芒种', month: 6, startDay: 6 }, { name: '夏至', month: 6, startDay: 21 },
        { name: '小暑', month: 7, startDay: 7 }, { name: '大暑', month: 7, startDay: 23 },
        { name: '立秋', month: 8, startDay: 7 }, { name: '处暑', month: 8, startDay: 23 },
        { name: '白露', month: 9, startDay: 7 }, { name: '秋分', month: 9, startDay: 23 },
        { name: '寒露', month: 10, startDay: 8 }, { name: '霜降', month: 10, startDay: 23 },
        { name: '立冬', month: 11, startDay: 7 }, { name: '小雪', month: 11, startDay: 22 },
        { name: '大雪', month: 12, startDay: 7 }, { name: '冬至', month: 12, startDay: 22 }
    ];

    let current = solarTerms[solarTerms.length - 1];
    for (let i = 0; i < solarTerms.length; i++) {
        const term = solarTerms[i];
        if (month < term.month || (month === term.month && day < term.startDay)) {
            current = solarTerms[i === 0 ? solarTerms.length - 1 : i - 1];
            break;
        }
        if (i === solarTerms.length - 1) current = term;
    }
    return current.name;
}

const seasonalAdvice = {
    '春': {
        season: '春季',
        principle: '养肝护脾为主，宜疏肝理气、减酸增甘',
        foods: '菠菜、韭菜、荠菜、山药、大枣、枸杞、菊花茶',
        tips: '早睡早起，户外散步舒展筋骨，保持心情舒畅',
        herbs: '菊花、枸杞、薄荷、柴胡、白芍'
    },
    '夏': {
        season: '夏季',
        principle: '养心消暑为主，宜清热生津、兼顾健脾祛湿',
        foods: '绿豆、苦瓜、莲子、百合、荷叶、薏苡仁',
        tips: '避开烈日暴晒，适当午休养心，少食过凉冰饮',
        herbs: '金银花、菊花、荷叶、薄荷、西洋参'
    },
    '秋': {
        season: '秋季',
        principle: '养肺润燥为主，宜滋阴生津、收敛固精',
        foods: '雪梨、百合、银耳、蜂蜜、莲藕、山药、黑芝麻',
        tips: '早睡早起，防秋凉温差，饮食少辛辣燥烤',
        herbs: '百合、麦冬、沙参、玉竹、石斛'
    },
    '冬': {
        season: '冬季',
        principle: '养肾藏精为主，宜温阳御寒、适度平补',
        foods: '羊肉、核桃、黑芝麻、桂圆、红枣、山药、黑豆',
        tips: '早卧晚起待日光，护暖腰腹足部，循序进补勿过腻',
        herbs: '肉桂、杜仲、枸杞、黄芪、当归'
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

async function handlePageGuide(context = {}) {
    const currentPath = context.currentPath || '/';
    const pageInfo = PAGE_GUIDE_TIPS[currentPath] || {
        name: findNavByRoute(currentPath)?.name || '平台功能页',
        summary: '您可以直接在当前页浏览对应中医内容，也可以告诉我您的具体困扰（如“最近失眠”、“查人参”、“看黄腻苔”），我帮您直接转到对应功能页。',
        steps: [
            '点击下方快捷入口直达核心辨证或探索页面',
            '或在对话框输入症状/药材名/方名获取实时解读'
        ],
        nextRoutes: ['/tongue', '/recommend', '/knowledge-graph', '/doctors'],
        suggestions: ['网站有什么功能', '我最近失眠多梦', '四君子汤是什么']
    };

    const stepsText = pageInfo.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
    const navigations = pageInfo.nextRoutes
        .map((r) => findNavByRoute(r))
        .filter(Boolean)
        .map((item) => toNavCard(item));

    return {
        type: 'navigation',
        content: `📍 您当前所在页面：**${pageInfo.name}**\n\n${pageInfo.summary}\n\n**推荐操作路径：**\n${stepsText}\n\n👇 可点击下方入口继续体验下一步：`,
        navigations,
        suggestions: pageInfo.suggestions || ['网站有什么功能', '症状找调理']
    };
}

async function handleFollowUpWithEntity(message, lastEntity) {
    if (!lastEntity || !lastEntity.name) return null;

    const msg = message.trim();
    // 若用户在新问题中已明确指名新药材、新方剂或跨主题查询，则不强行沿用上一轮实体
    const hasExplicitNewTopic =
        Boolean(extractHerbName(msg)) ||
        Boolean(extractPrescriptionName(msg)) ||
        /含(?:有)?[\u4e00-\u9fa5]{1,5}的(?:方剂|药方|方子)/.test(msg);
    if (hasExplicitNewTopic) return null;

    const isGraphFollowUp = /图谱|关系图|配伍关系|在图谱/.test(msg);
    const isIndicationsFollowUp = /治什么|主治|有什么用|功效|组成|怎么配/.test(msg);
    const isCautionFollowUp = /禁忌|注意|慎用|副作用|不能吃/.test(msg);
    const isUsageFollowUp = /怎么喝|怎么吃|用法|用量|煎服/.test(msg);
    const isSimilarFollowUp = /类似|同类|其他方|含有它|包含它|有哪些方剂/.test(msg);

    if (isGraphFollowUp) {
        return {
            type: 'navigation',
            content: `🕸️ 已为您定位到 **${lastEntity.name}** 在中医药知识图谱中的节点！点击下方卡片可直接漫游它关联的药材、主治症状与体质关系网络：`,
            navigations: [
                makeDeepNavCard(
                    '/knowledge-graph',
                    `/knowledge-graph?node=${encodeURIComponent(lastEntity.name)}`,
                    `在图谱中查看「${lastEntity.name}」`,
                    `以「${lastEntity.name}」为中心展开知识图谱关联`
                )
            ].filter(Boolean),
            entity: lastEntity,
            suggestions: ['网站有什么功能', '带我去智能体质辨证']
        };
    }

    if (lastEntity.type === 'prescription' && (isIndicationsFollowUp || isCautionFollowUp || isUsageFollowUp || isSimilarFollowUp)) {
        const prescription = await Prescription.findOne({
            name: { $regex: escapeRegExp(lastEntity.name), $options: 'i' }
        }).lean();

        if (prescription) {
            if (isCautionFollowUp) {
                return {
                    type: 'prescription',
                    content: `⚠️ **${prescription.name} · 用药禁忌与注意**\n\n**注意要点**：${prescription.cautions || '请辨证后遵医嘱加减，孕妇及特殊慢病群体使用前建议先进行风控评估。'}\n\n如需系统自动核对孕期/过敏/慢病禁忌，建议前往智能辨证页完成安全筛查。`,
                    entity: lastEntity,
                    navigations: [
                        makeDeepNavCard('/recommend', `/recommend?constitution=${encodeURIComponent(prescription.targetConstitution?.[0] || '平和质')}`, '去做人群安全筛查', '结合个人禁忌档案复核方剂安全性'),
                        makeDeepNavCard('/doctors', '/doctors', '咨询名医复核', '预约中医师辨证加减')
                    ].filter(Boolean),
                    suggestions: ['在知识图谱中看它', '它治什么', '带我去经典方剂库']
                };
            }

            if (isUsageFollowUp) {
                return {
                    type: 'prescription',
                    content: `🥣 **${prescription.name} · 煎服法参考**\n\n**参考用法**：${prescription.usage || '水煎温服（具体剂量需遵医嘱因人调整）。'}\n\n**组方药味**：${(prescription.composition || []).map((c) => `${c.herbName}${c.dosage ? ` ${c.dosage}` : ''}`).join('、')}`,
                    entity: lastEntity,
                    navigations: [
                        makeDeepNavCard('/prescriptions', `/prescriptions?search=${encodeURIComponent(prescription.name)}`, `在方剂库查看「${prescription.name}」`)
                    ].filter(Boolean),
                    suggestions: ['它的禁忌是什么', '在知识图谱中看它']
                };
            }

            if (isSimilarFollowUp) {
                const related = await Prescription.find({
                    category: prescription.category,
                    name: { $ne: prescription.name }
                }).limit(3).select('name functions category').lean();

                const listText = related.length > 0
                    ? related.map((r, i) => `${i + 1}. **${r.name}**（${r.category}）— ${r.functions}`).join('\n')
                    : '暂无同类别其他方剂记录，您可以前往经典方剂库按类别浏览。';

                return {
                    type: 'prescription',
                    content: `📜 与 **${prescription.name}** 同属「${prescription.category}」的经典方剂：\n\n${listText}`,
                    entity: lastEntity,
                    navigations: [
                        makeDeepNavCard('/prescriptions', '/prescriptions', '去经典方剂库浏览全部'),
                        makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(prescription.name)}`, `图谱探索「${prescription.name}」`)
                    ].filter(Boolean),
                    suggestions: ['网站有什么功能', '带我去智能体质辨证']
                };
            }

            const compText = (prescription.composition || [])
                .map((c) => `${c.herbName}${c.dosage ? ` ${c.dosage}` : ''}${c.role ? `(${c.role})` : ''}`)
                .join('、');

            return {
                type: 'prescription',
                content: `📜 **${prescription.name} · 主治与配伍**\n\n**功效**：${prescription.functions}\n**主治**：${(prescription.indications || []).join('、') || '见临床辨证'}\n**组成**：${compText}`,
                entity: lastEntity,
                navigations: [
                    makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(prescription.name)}`, `图谱看「${prescription.name}」`),
                    makeDeepNavCard('/prescriptions', `/prescriptions?search=${encodeURIComponent(prescription.name)}`, '去方剂库详情查看')
                ].filter(Boolean),
                suggestions: ['它的禁忌是什么', '怎么煎服', '类似方剂有哪些']
            };
        }
    }

    if (lastEntity.type === 'herb' && (isSimilarFollowUp || isCautionFollowUp || isUsageFollowUp || isIndicationsFollowUp)) {
        if (isSimilarFollowUp) {
            const matchedPrescriptions = await Prescription.find({
                'composition.herbName': { $regex: escapeRegExp(lastEntity.name), $options: 'i' }
            }).limit(4).select('name category functions').lean();

            const list = matchedPrescriptions.length > 0
                ? matchedPrescriptions.map((p, i) => `${i + 1}. **${p.name}**（${p.category}）— ${p.functions}`).join('\n')
                : `暂未检索到直接含「${lastEntity.name}」的常用方剂。`;

            return {
                type: 'prescription',
                content: `🌿 含有 **${lastEntity.name}** 的经典方剂（共展示 ${matchedPrescriptions.length} 首）：\n\n${list}`,
                entity: lastEntity,
                navigations: [
                    makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(lastEntity.name)}`, `图谱查看「${lastEntity.name}」所有方剂关系`),
                    makeDeepNavCard('/prescriptions', `/prescriptions?search=${encodeURIComponent(matchedPrescriptions[0]?.name || '')}`, '去经典方剂库查看')
                ].filter(Boolean),
                suggestions: ['它的禁忌是什么', '去本草百科查看', '网站有什么功能']
            };
        }

        const herb = await Herb.findOne({ name: { $regex: escapeRegExp(lastEntity.name), $options: 'i' } }).lean();
        if (herb) {
            if (isCautionFollowUp) {
                return {
                    type: 'herb',
                    content: `⚠️ **${herb.name} · 使用禁忌提示**\n\n${herb.contraindications || '暂无特殊禁忌录入，临床配伍请遵循“十八反、十九畏”及辨证原则。'}`,
                    entity: lastEntity,
                    navigations: [
                        makeDeepNavCard('/herbs', `/herbs?search=${encodeURIComponent(herb.name)}`, `去本草百科查看「${herb.name}」`)
                    ].filter(Boolean),
                    suggestions: ['含它的方剂有哪些', '在知识图谱中看它']
                };
            }
            if (isUsageFollowUp || isIndicationsFollowUp) {
                return {
                    type: 'herb',
                    content: `🌿 **${herb.name} · 主治与用量**\n\n**功效**：${herb.functions}\n**主治**：${herb.indications}\n**参考用量**：${herb.dosage}`,
                    entity: lastEntity,
                    navigations: [
                        makeDeepNavCard('/herbs', `/herbs?search=${encodeURIComponent(herb.name)}`, `去本草百科查看「${herb.name}」`),
                        makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(herb.name)}`, `图谱探索「${herb.name}」`)
                    ].filter(Boolean),
                    suggestions: ['含它的方剂有哪些', '它的禁忌是什么']
                };
            }
        }
    }

    return null;
}

async function handleSymptomRecommend(message, user = null) {
    const symptoms = extractSymptoms(message);
    const mentionedConstitution = extractConstitution(message);
    const effectiveConstitution = mentionedConstitution || user?.constitution || '平和质';
    const usedProfileConstitution = !mentionedConstitution && Boolean(user?.constitution);

    if (symptoms.length === 0) {
        return {
            type: 'text',
            content: '请直接告诉我您当前最明显的 1～3 个不适症状（如“**最近头痛失眠**”“**饭后胃胀乏力**”“**手脚冰凉怕冷**”），我可以立即为您匹配参考方剂，并带您去完整辨证或望舌自查：',
            navigations: [
                makeDeepNavCard('/recommend', '/recommend', '直接去智能体质辨证', '支持 60 题测评与症状组合分析'),
                makeDeepNavCard('/tongue', '/tongue', '先去 AI 望舌自查', '上传舌照或点选样本辅助判断体质')
            ].filter(Boolean),
            suggestions: ['最近失眠多梦', '饭后胃胀乏力', '手脚冰凉怕冷', '口干口苦长痘']
        };
    }

    try {
        const result = await generateEmbeddingRecommendation(effectiveConstitution, symptoms, 3);
        const safety = normalizeSafetyProfile({}, user);
        const safetyAlerts = [];
        if (safety.isPregnant) safetyAlerts.push('孕期档案');
        if (safety.isLactating) safetyAlerts.push('哺乳期档案');
        if (safety.allergies.length > 0) safetyAlerts.push(`过敏原(${safety.allergies.join('、')})`);
        if (safety.chronicConditions.length > 0) safetyAlerts.push(`慢病史(${safety.chronicConditions.join('、')})`);

        const safetyNote = safetyAlerts.length > 0
            ? `\n\n🛡️ **安全提示**：检测到您已建档【${safetyAlerts.join('、')}】，建议点击下方「携症状深度辨证」执行完整人群用药禁忌拦截后再作参考。`
            : '';

        const profileNote = usedProfileConstitution
            ? `（已自动结合您个人档案中的【${effectiveConstitution}】进行匹配）`
            : '';

        if (result && result.recommendations && result.recommendations.length > 0) {
            const recText = result.recommendations.map((r, i) =>
                `**${i + 1}. ${r.prescriptionName}**（匹配度 ${r.score}%）\n${r.reason}`
            ).join('\n\n');

            const topName = result.recommendations[0].prescriptionName;
            const recommendRoute = `/recommend?constitution=${encodeURIComponent(effectiveConstitution)}&symptoms=${encodeURIComponent(symptoms.join('、'))}`;

            return {
                type: 'recommendation',
                content: `根据您描述的症状「${symptoms.join('、')}」与 **${effectiveConstitution}**${profileNote}，为您匹配以下经典调理方向：\n\n${recText}${safetyNote}\n\n⚠️ 以上仅作中医知识检索参考，具体用药请前往辨证页复核或咨询医师。`,
                data: result.recommendations,
                entity: {
                    type: 'prescription',
                    name: topName,
                    constitution: effectiveConstitution,
                    symptoms
                },
                navigations: [
                    makeDeepNavCard('/recommend', recommendRoute, '携症状深度辨证（含禁忌筛查）', `自动预填【${effectiveConstitution}】与症状「${symptoms.join('、')}」`),
                    makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(topName)}`, `在图谱中查看「${topName}」`, '查看该方剂的君臣佐使与主治网络'),
                    makeDeepNavCard('/doctors', '/doctors', '预约名医 AI 预问诊', '整理症状后由坐诊医师专业加减')
                ].filter(Boolean),
                suggestions: ['它的禁忌是什么', '去 AI 望舌自查', `查看${topName}组成`]
            };
        }

        return {
            type: 'text',
            content: `我已提取到您的症状「${symptoms.join('、')}」，当前对话快速检索未命中高分经典方。建议您前往智能辨证页使用完整症状库与问卷联合匹配，或先做一次 AI 望舌辨证：`,
            navigations: [
                makeDeepNavCard('/recommend', `/recommend?constitution=${encodeURIComponent(effectiveConstitution)}&symptoms=${encodeURIComponent(symptoms.join('、'))}`, '携带症状进入智能辨证页'),
                makeDeepNavCard('/tongue', '/tongue', 'AI 望舌辅助判断'),
                makeDeepNavCard('/doctors', '/doctors', '直接问诊专业医师')
            ].filter(Boolean),
            suggestions: ['我最近头痛失眠', '带我去AI望舌辨证', '网站有什么功能']
        };
    } catch (error) {
        console.error('[Agent] 推荐服务调用失败:', error.message);
        return {
            type: 'text',
            content: '抱歉，推荐引擎暂时忙碌。您可以直接点击下方卡片前往【智能体质辨证】或【名医 AI 预问诊】：',
            navigations: [
                makeDeepNavCard('/recommend', '/recommend', '进入智能体质辨证'),
                makeDeepNavCard('/doctors', '/doctors', '预约名医预问诊')
            ].filter(Boolean),
            suggestions: ['人参有什么功效', '网站有什么功能']
        };
    }
}

async function handleHerbQuery(message) {
    // 处理“含某药的方剂”直接提问
    const containMatch = message.match(/含(?:有)?([\u4e00-\u9fa5]{1,5})的(?:方剂|药方|方子)/);
    if (containMatch && containMatch[1]) {
        const herbKeyword = containMatch[1];
        const prescriptions = await Prescription.find({
            'composition.herbName': { $regex: escapeRegExp(herbKeyword), $options: 'i' }
        }).limit(4).select('name category functions').lean();

        const list = prescriptions.length > 0
            ? prescriptions.map((p, i) => `${i + 1}. **${p.name}**（${p.category}）— ${p.functions}`).join('\n')
            : `暂未查到标注含「${herbKeyword}」的常用方剂。`;

        return {
            type: 'prescription',
            content: `🌿 检索到含 **${herbKeyword}** 的代表方剂：\n\n${list}`,
            entity: { type: 'herb', name: herbKeyword },
            navigations: [
                makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(herbKeyword)}`, `图谱探索「${herbKeyword}」配伍网`),
                makeDeepNavCard('/herbs', `/herbs?search=${encodeURIComponent(herbKeyword)}`, `去本草百科看「${herbKeyword}」`)
            ].filter(Boolean),
            suggestions: [`${herbKeyword}有什么功效`, '在知识图谱中看它', '网站有什么功能']
        };
    }

    let herbName = extractHerbName(message);
    let herb = null;

    if (herbName) {
        herb = await Herb.findOne({ name: { $regex: escapeRegExp(herbName), $options: 'i' } }).lean();
    } else {
        const token = cleanEntitySearchToken(message);
        if (token.length >= 1 && token.length <= 8 && !/^(查药|查方|药材|中药)$/.test(token)) {
            herb = await Herb.findOne({
                $or: [
                    { name: { $regex: escapeRegExp(token), $options: 'i' } },
                    { pinyin: { $regex: escapeRegExp(token), $options: 'i' } }
                ]
            }).lean();
            if (herb) herbName = herb.name;
        }
    }

    if (!herb) {
        try {
            const herbs = await Herb.find({ name: { $not: /\?/ } })
                .limit(5)
                .select('name properties taste functions')
                .lean();
            const list = herbs
                .map((h) => `• **${h.name}**（${h.properties || ''}·${h.taste || ''}）：${(h.functions || '').substring(0, 36)}`)
                .join('\n');

            return {
                type: 'text',
                content: `🌿 您想查哪味中药材呢？直接输入名称即可，例如“**白及有什么功效**”“**黄芪怎么用**”。\n\n以下为药房精选药材示例：\n${list}`,
                navigations: [
                    makeDeepNavCard('/herbs', '/herbs', '进入本草百科全部检索'),
                    makeDeepNavCard('/prescriptions', '/prescriptions', '进入经典方剂库')
                ].filter(Boolean),
                suggestions: ['人参有什么功效', '黄芪有什么功效', '当归有什么功效', '四君子汤是什么']
            };
        } catch (e) {
            return {
                type: 'text',
                content: '请直接告诉我具体药材名称，如“人参有什么功效”，或前往【本草百科】检索全部药材。',
                navigations: [makeDeepNavCard('/herbs', '/herbs', '进入本草百科')].filter(Boolean),
                suggestions: ['人参有什么功效', '黄芪有什么功效']
            };
        }
    }

    let info = `🌿 **${herb.name}**`;
    if (herb.pinyin) info += `（${herb.pinyin}）`;
    info += '\n\n';
    if (herb.properties || herb.taste) info += `**性味**：${herb.properties || ''}${herb.taste ? `，${herb.taste}` : ''}\n`;
    if (herb.meridians && herb.meridians.length > 0) info += `**归经**：${herb.meridians.join('、')}\n`;
    if (herb.functions) info += `**功效**：${herb.functions}\n`;
    if (herb.indications) info += `**主治**：${herb.indications}\n`;
    if (herb.dosage) info += `**用量**：${herb.dosage}\n`;
    if (herb.contraindications) info += `**禁忌**：${herb.contraindications}\n`;

    return {
        type: 'herb',
        content: info.trim(),
        data: herb,
        entity: { type: 'herb', name: herb.name },
        navigations: [
            makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(herb.name)}`, `图谱看「${herb.name}」归经与组方`),
            makeDeepNavCard('/herbs', `/herbs?search=${encodeURIComponent(herb.name)}`, `去本草百科看「${herb.name}」`)
        ].filter(Boolean),
        suggestions: [`含${herb.name}的方剂有哪些`, '它的禁忌是什么', '在知识图谱中看它']
    };
}

async function handlePrescriptionQuery(message) {
    let prescriptionName = extractPrescriptionName(message);
    let prescription = null;

    if (prescriptionName) {
        const coreName = prescriptionName.replace(/[汤丸散饮膏丹]/g, '');
        prescription = await Prescription.findOne({
            $or: [
                { name: prescriptionName },
                { name: { $regex: escapeRegExp(coreName), $options: 'i' } }
            ]
        }).populate('composition.herb', 'name').lean();
    } else {
        const token = cleanEntitySearchToken(message);
        if (token.length >= 2 && token.length <= 10 && !/^(方剂|药方|经典方|经典方剂)$/.test(token)) {
            prescription = await Prescription.findOne({
                name: { $regex: escapeRegExp(token), $options: 'i' }
            }).populate('composition.herb', 'name').lean();
        }
    }

    if (!prescription) {
        try {
            const prescriptions = await Prescription.find({}).limit(5).select('name category functions').lean();
            const list = prescriptions
                .map((p) => `• **${p.name}**（${p.category}）：${(p.functions || '').substring(0, 40)}`)
                .join('\n');

            return {
                type: 'text',
                content: `📜 您想查看哪首经典方剂？直接输入方名即可（支持全部库内方剂，如“**玉屏风散是什么**”）：\n\n${list}`,
                navigations: [
                    makeDeepNavCard('/prescriptions', '/prescriptions', '去经典方剂库浏览全部'),
                    makeDeepNavCard('/knowledge-graph', '/knowledge-graph', '去知识图谱看方药关系')
                ].filter(Boolean),
                suggestions: ['四君子汤是什么', '六味地黄丸是什么', '逍遥散是什么', '带我去经典方剂库']
            };
        } catch (e) {
            return {
                type: 'text',
                content: '请告诉我您想了解的具体方剂名称，或点击下方按钮前往经典方剂库查阅。',
                navigations: [makeDeepNavCard('/prescriptions', '/prescriptions', '去经典方剂库')].filter(Boolean),
                suggestions: ['四君子汤是什么', '六味地黄丸是什么']
            };
        }
    }

    let info = `📜 **${prescription.name}**`;
    if (prescription.category) info += `（${prescription.category}）`;
    info += '\n\n';
    if (prescription.source) info += `**出处**：${prescription.source}\n`;
    if (prescription.functions) info += `**功效**：${prescription.functions}\n`;
    if (prescription.indications && prescription.indications.length > 0) {
        info += `**主治**：${prescription.indications.join('、')}\n`;
    }
    if (prescription.composition && prescription.composition.length > 0) {
        const herbs = prescription.composition.map((c) => {
            const name = c.herb?.name || c.herbName || '药材';
            const roleTag = c.role ? `(${c.role})` : '';
            return c.dosage ? `${name} ${c.dosage}${roleTag}` : `${name}${roleTag}`;
        }).join('、');
        info += `**组成**：${herbs}\n`;
    }
    if (prescription.usage) info += `**用法**：${prescription.usage}\n`;
    if (prescription.cautions) info += `**注意**：${prescription.cautions}\n`;

    return {
        type: 'prescription',
        content: info.trim(),
        data: prescription,
        entity: { type: 'prescription', name: prescription.name },
        navigations: [
            makeDeepNavCard('/knowledge-graph', `/knowledge-graph?node=${encodeURIComponent(prescription.name)}`, `图谱看「${prescription.name}」关系网络`),
            makeDeepNavCard('/prescriptions', `/prescriptions?search=${encodeURIComponent(prescription.name)}`, `去方剂库查看「${prescription.name}」`)
        ].filter(Boolean),
        suggestions: ['它的禁忌是什么', '怎么煎服', '类似方剂有哪些', '在知识图谱中看它']
    };
}

function getConstitutionFallbackInfo(constitution) {
    const info = {
        '平和质': '🏷️ **平和质**\n\n**特征**：阴阳气血调和，体形匀称，面色红润，精力充沛\n**调理原则**：维持平衡，顺应四季，规律作息\n**饮食建议**：五谷杂粮与新鲜果蔬均衡搭配\n**推荐药膳**：山药薏仁粥、枸杞红枣茶',
        '气虚质': '🏷️ **气虚质**\n\n**特征**：容易疲乏，气短懒言，自汗，舌淡边有齿痕\n**调理原则**：益气健脾，培土生金\n**饮食建议**：山药、黄芪、大枣、小米、莲子\n**忌食**：生冷寒凉、破气耗气之品\n**代表参考**：四君子汤、黄芪炖鸡',
        '阳虚质': '🏷️ **阳虚质**\n\n**特征**：手脚发凉，畏寒怕冷，喜热饮食，舌淡胖水滑\n**调理原则**：温补阳气，散寒通络\n**饮食建议**：羊肉、核桃、韭菜、生姜、桂圆\n**忌食**：生冷冰饮、苦寒清泻食物\n**代表参考**：金匮肾气丸、当归生姜羊肉汤',
        '阴虚质': '🏷️ **阴虚质**\n\n**特征**：口燥咽干，手足心热，失眠多梦，舌红少苔\n**调理原则**：滋阴润燥，养阴清虚热\n**饮食建议**：百合、银耳、雪梨、黑芝麻、石斛\n**忌食**：辛辣燥热、煎炸烧烤之物\n**代表参考**：六味地黄丸、银耳百合羹',
        '痰湿质': '🏷️ **痰湿质**\n\n**特征**：体形偏胖，腹部松软，口黏痰多，苔厚腻\n**调理原则**：健脾化湿，化痰泄浊\n**饮食建议**：薏苡仁、冬瓜、陈皮、茯苓、山楂\n**忌食**：甜腻膏粱厚味、油炸冷饮\n**代表参考**：二陈汤、薏仁赤小豆粥',
        '湿热质': '🏷️ **湿热质**\n\n**特征**：面垢油光，口苦口臭，易生痤疮，舌偏红苔黄腻\n**调理原则**：清热利湿，疏利肝胆\n**饮食建议**：绿豆、苦瓜、冬瓜、荷叶、赤小豆\n**忌食**：辛辣烧烤、甜腻酒类\n**代表参考**：白虎汤加减、荷叶清暑粥',
        '血瘀质': '🏷️ **血瘀质**\n\n**特征**：肤色晦暗，口唇暗紫，易生瘀斑，舌有瘀点\n**调理原则**：活血化瘀，行气通络\n**饮食建议**：山楂、黑木耳、玫瑰花、丹参\n**忌食**：过寒凝滞、高脂厚腻\n**代表参考**：血府逐瘀汤、山楂玫瑰饮',
        '气郁质': '🏷️ **气郁质**\n\n**特征**：情绪低落或急躁焦虑，叹气胸闷，咽有异物感\n**调理原则**：疏肝理气，解郁安神\n**饮食建议**：玫瑰花、佛手、陈皮、柑橘、薄荷\n**忌食**：过分酸涩收敛或生冷之品\n**代表参考**：逍遥散、佛手玫瑰茶',
        '特禀质': '🏷️ **特禀质**\n\n**特征**：先天禀赋敏感，易过敏性鼻炎、风团或药食过敏\n**调理原则**：益气固表，养血消风\n**饮食建议**：大枣、黄芪、山药、灵芝\n**忌食**：明确致敏食物、辛辣发物\n**代表参考**：玉屏风散、黄芪大枣茶'
    };
    return info[constitution] || `🏷️ **${constitution}**\n\n建议前往【智能体质辨证】完成 60 题国标测评，获取精准分型。`;
}

async function handleConstitutionInfo(message) {
    let constitution = extractConstitution(message);
    if (!constitution && /黄腻苔/.test(message)) constitution = '湿热质';

    if (!constitution) {
        return {
            type: 'text',
            content: '☯️ 中医临床将体质划分为九种核心类型，兼夹调理效果更佳：\n\n• **平和质** — 阴阳调和，精力充沛\n• **气虚质** — 乏力气短、舌淡齿痕\n• **阳虚质** — 畏寒肢冷、喜温热\n• **阴虚质** — 口干少津、手足心热\n• **痰湿质** — 腹部松软、苔腻痰多\n• **湿热质** — 面油长痘、口苦苔黄\n• **血瘀质** — 面晦唇紫、舌下脉曲\n• **气郁质** — 情志郁结、叹息胸闷\n• **特禀质** — 过敏体质、易发鼻敏\n\n您想了解哪种体质？也可以通过 AI 望舌或 60 题国标测试快速测出您的倾向：',
            navigations: [
                makeDeepNavCard('/tongue', '/tongue', '先去 AI 望舌辨体质', '3 秒识别舌质舌苔对应的体质倾向'),
                makeDeepNavCard('/recommend', '/recommend', '去做 60 题标准体质测评', '精准算出九种体质转化分')
            ].filter(Boolean),
            suggestions: ['气虚质怎么调理', '阴虚质怎么调理', '阳虚质怎么调理', '带我去AI望舌辨证']
        };
    }

    const baseSummary = constitutionService.getConstitutionDescription(constitution);
    const fullGuide = getConstitutionFallbackInfo(constitution);
    const content = baseSummary && baseSummary !== '暂无详细描述'
        ? `${fullGuide}\n\n💡 **体质概览**：${baseSummary}`
        : fullGuide;

    return {
        type: 'constitution',
        content,
        data: { constitution },
        entity: { type: 'constitution', name: constitution },
        navigations: [
            makeDeepNavCard('/recommend', `/recommend?constitution=${encodeURIComponent(constitution)}`, `定制「${constitution}」调理方案`, '带入本身体质并结合症状推荐方剂'),
            makeDeepNavCard('/recipes', `/recipes?constitution=${encodeURIComponent(constitution)}`, `看「${constitution}」专属药膳`),
            makeDeepNavCard('/tongue', '/tongue', '去 AI 望舌交叉印证')
        ].filter(Boolean),
        suggestions: [`${constitution}适合吃什么药膳`, '在知识图谱中看它', '带我去智能体质辨证']
    };
}

async function handleSeasonalHealth() {
    const currentTerm = getCurrentSolarTerm();
    const seasonKey = getSeasonKey();
    const advice = seasonalAdvice[seasonKey];

    const content = `🌸 当前节气：**${currentTerm}**（${advice.season}）\n\n` +
        `**养生总则**：${advice.principle}\n` +
        `**应季饮食**：${advice.foods}\n` +
        `**起居提醒**：${advice.tips}\n` +
        `**常用本草**：${advice.herbs}`;

    return {
        type: 'seasonal',
        content,
        navigations: [
            makeDeepNavCard('/seasonal', '/seasonal', '进入二十四节气养生馆', '查看各节气深度时令指南与动画预览'),
            makeDeepNavCard('/recipes', '/recipes', '挑一道应季养生药膳')
        ].filter(Boolean),
        suggestions: ['当季适合什么药膳', '九种体质有什么区别', '带我去节气养生馆']
    };
}

async function handleRecipeQuery(message) {
    try {
        await ensureRecipesSeeded();
        const constitution = extractConstitution(message);
        const query = constitution ? { targetConstitution: constitution } : {};
        let recipes = await Recipe.find(query).limit(3).lean();

        if (recipes.length === 0) {
            recipes = await Recipe.find().limit(3).lean();
        }

        if (recipes.length > 0) {
            const list = recipes.map((r, i) => {
                const ingredientsText = (r.ingredients || [])
                    .map((ing) => (typeof ing === 'object' ? `${ing.name}${ing.amount ? ' ' + ing.amount : ''}` : ing))
                    .slice(0, 5)
                    .join('、');
                return `**${i + 1}. ${r.name}**\n功效：${r.functions || '健脾和胃，日常调养'}${ingredientsText ? `\n食材：${ingredientsText}` : ''}`;
            }).join('\n\n');

            const targetRoute = constitution
                ? `/recipes?constitution=${encodeURIComponent(constitution)}`
                : '/recipes';

            return {
                type: 'recipe',
                content: `🍲 为您精选${constitution ? `适合【${constitution}】的` : ''}药膳食疗方案：\n\n${list}`,
                data: recipes,
                navigations: [
                    makeDeepNavCard('/recipes', targetRoute, constitution ? `去药膳馆看全部「${constitution}」食疗` : '去药膳食疗馆查看全部 55 道食谱'),
                    makeDeepNavCard('/seasonal', '/seasonal', '结合节气看时令食养')
                ].filter(Boolean),
                suggestions: ['气虚质适合什么药膳', '阴虚质适合什么药膳', '带我去药膳食疗馆']
            };
        }
    } catch (error) {
        console.error('[Agent] 药膳查询失败:', error.message);
    }

    return {
        type: 'text',
        content: '🍲 药膳食疗注重“药食同源”，可点击下方按钮进入药膳食疗馆按体质与汤/粥/茶分类检索全部食谱：',
        navigations: [makeDeepNavCard('/recipes', '/recipes', '进入药膳食疗馆')].filter(Boolean),
        suggestions: ['当季养生建议', '带我去药膳食疗馆']
    };
}

async function handleKnowledgeQuery(message) {
    try {
        const searchTerms = message.replace(/什么是|介绍一下|了解|解释|告诉我|科普|知识/g, '').trim();
        let articles = [];

        if (searchTerms.length > 1) {
            const safeRegex = escapeRegExp(searchTerms);
            articles = await Knowledge.find({
                $or: [
                    { title: { $regex: safeRegex, $options: 'i' } },
                    { category: { $regex: safeRegex, $options: 'i' } },
                    { tags: { $regex: safeRegex, $options: 'i' } }
                ]
            }).limit(3).select('title summary category').lean();
        }

        if (articles.length === 0) {
            articles = await Knowledge.find({}).limit(3).select('title summary category').lean();
        }

        if (articles.length > 0) {
            const list = articles.map((a, i) =>
                `**${i + 1}. ${a.title}**${a.category ? `（${a.category}）` : ''}\n${a.summary ? a.summary.substring(0, 72) + '...' : ''}`
            ).join('\n\n');

            return {
                type: 'knowledge',
                content: `📚 为您找到以下中医药科普文章：\n\n${list}`,
                data: articles,
                navigations: [
                    makeDeepNavCard('/knowledge', '/knowledge', '进入中医科普库阅读全文'),
                    makeDeepNavCard('/knowledge-graph', '/knowledge-graph', '去知识图谱立体看关系')
                ].filter(Boolean),
                suggestions: ['九种体质有什么区别', '带我去中医科普库', '带我去知识图谱漫游']
            };
        }
    } catch (error) {
        console.error('[Agent] 知识查询失败:', error.message);
    }

    return {
        type: 'text',
        content: '📚 您可以点击下方入口阅读中医基础理论、经络穴位与常见病症科普：',
        navigations: [makeDeepNavCard('/knowledge', '/knowledge', '进入中医科普库')].filter(Boolean),
        suggestions: ['九种体质有什么区别', '网站有什么功能']
    };
}

function handleNavigationGuide(message) {
    const msg = message.trim().toLowerCase();

    const overviewKeywords = [
        '有什么功能', '有哪些功能', '全站导览', '功能总览', '网站怎么用',
        '网站介绍', '不会用', '看不懂', '新手怎么用', '带我体验', '带我逛'
    ];
    if (overviewKeywords.some((k) => msg.includes(k))) {
        return buildNavigationOverview();
    }

    const matches = [];
    for (const nav of navigationMap) {
        let score = 0;
        for (const keyword of nav.keywords) {
            if (msg.includes(keyword.toLowerCase())) {
                score += keyword.length;
            }
        }
        if (score > 0) matches.push({ ...nav, score });
    }

    matches.sort((a, b) => b.score - a.score);

    if (matches.length === 0) {
        return buildNavigationOverview();
    }

    if (matches.length === 1 || matches[0].score > (matches[1]?.score || 0) * 1.4) {
        const target = matches[0];
        const loginTip = target.needLogin ? '\n\n🔐 **提示**：该功能需要先登录账号后再访问。' : '';

        return {
            type: 'navigation',
            content: `🧭 为您定位到 **${target.name}**${target.icon}\n\n${target.description}${loginTip}\n\n👇 点击下方卡片即可直接进入：`,
            navigations: [toNavCard(target)],
            suggestions: ['网站有什么功能', '当前页面怎么用', '我最近头痛失眠']
        };
    }

    const topMatches = matches.slice(0, 3);
    const navList = topMatches.map((m) => `${m.icon} **${m.name}**：${m.description}`).join('\n');

    return {
        type: 'navigation',
        content: `🧭 我为您匹配到以下相关功能入口：\n\n${navList}\n\n👇 点击任一卡片即可直达：`,
        navigations: topMatches.map((m) => toNavCard(m)),
        suggestions: ['网站有什么功能', '当前页面怎么用']
    };
}

function buildNavigationOverview() {
    const highlightRoutes = ['/tongue', '/recommend', '/knowledge-graph', '/doctors', '/herbs', '/recipes'];
    const corePages = highlightRoutes.map((r) => findNavByRoute(r)).filter(Boolean);

    return {
        type: 'navigation',
        content:
            '🧭 **我是您的「岐黄 AI 向导」** —— 既能直接帮您**辨症状、查方药、看体质**，也能充当您的**全站导游**一键跳转。\n\n' +
            '💡 **新手推荐体验路线：**\n' +
            '1️⃣ 先去 **AI 望舌辨证馆**（传舌照或点样本 3 秒测舌象）\n' +
            '2️⃣ 再进 **智能体质辨证**（60 题测评 + 禁忌风控开方）\n' +
            '3️⃣ 逛逛 **知识图谱漫游**（点击药材与名方立体关系网）\n' +
            '4️⃣ 如需临床指导，去 **名医 AI 预问诊** 梳理主诉后预约复核\n\n👇 点击下方功能卡片直接体验：',
        navigations: corePages.map((p) => toNavCard(p)),
        suggestions: ['当前页面怎么用', '我最近失眠多梦', '四君子汤是什么']
    };
}

function handleGeneral(message, user = null) {
    const msg = message.toLowerCase();

    if (['谢谢', '感谢', '多谢'].some((w) => msg.includes(w))) {
        return {
            type: 'text',
            content: '不客气！😊 有任何关于症状调理、查药查方或找不到网站入口的问题，随时召唤我。',
            navigations: [
                makeDeepNavCard('/tongue', '/tongue', '去 AI 望舌自查'),
                makeDeepNavCard('/recommend', '/recommend', '去智能体质辨证')
            ].filter(Boolean),
            suggestions: ['网站有什么功能', '我最近头痛失眠']
        };
    }

    if (['再见', '拜拜', '拜了'].some((w) => msg.includes(w))) {
        return {
            type: 'text',
            content: '顺祝安康，起居有时！🌿 有需要随时点右下角「岐黄 AI 向导」唤起我。',
            suggestions: ['网站有什么功能']
        };
    }

    if (['你是谁', '你叫什么', '你会什么', '能做什么', '你能干什么', '帮我干嘛'].some((w) => msg.includes(w))) {
        return buildNavigationOverview();
    }

    const userGreeting = user?.username
        ? `您好，**${user.username}**${user.constitution ? `（当前档案体质：**${user.constitution}**）` : ''}！`
        : '您好！';

    return {
        type: 'navigation',
        content:
            `${userGreeting}我是您的 **岐黄 AI 向导** 🧭。\n\n` +
            '• **不清楚怎么使用网站？** 点下方卡片直接跳转，或问我“当前页面怎么用”\n' +
            '• **想立刻自查健康？** 直接输入症状（如“头痛失眠”）、药材名或方剂名即可',
        navigations: ['/tongue', '/recommend', '/knowledge-graph', '/doctors']
            .map((r) => findNavByRoute(r))
            .filter(Boolean)
            .map((p) => toNavCard(p)),
        suggestions: ['网站有什么功能', '当前页面怎么用', '我最近头痛失眠', '人参有什么功效']
    };
}

// =========================================================================
//                       对话主线程：上下文消息路由总线
// =========================================================================

async function processMessage(message, userOrId = null) {
    const options =
        userOrId && typeof userOrId === 'object' && ('user' in userOrId || 'context' in userOrId)
            ? userOrId
            : { user: null, context: {} };

    const user = options.user || null;
    const context = options.context || {};

    if (!message || message.trim().length === 0) {
        return {
            ...handleGeneral('你好', user),
            intent: INTENTS.GENERAL,
            timestamp: new Date().toISOString()
        };
    }

    // 1. 优先尝试基于上一轮实体的多轮追问消解（如“它的禁忌是什么”“在图谱中看它”）
    const followUpResult = await handleFollowUpWithEntity(message, context.lastEntity);
    if (followUpResult) {
        console.log(`[Agent] 命中多轮上下文追踪 (${context.lastEntity?.name}): "${message}"`);
        return {
            ...followUpResult,
            intent: 'contextual_followup',
            timestamp: new Date().toISOString()
        };
    }

    // 2. 识别用户意图并路由到各领域处理器
    const intent = classifyIntent(message);
    console.log(`[Agent] 用户消息: "${message}" -> 命中意图: ${intent} (页面: ${context.currentPath || '/'})`);

    let response;
    switch (intent) {
        case INTENTS.PAGE_GUIDE:
            response = await handlePageGuide(context);
            break;
        case INTENTS.NAVIGATION_GUIDE:
            response = handleNavigationGuide(message);
            break;
        case INTENTS.SYMPTOM_RECOMMEND:
            response = await handleSymptomRecommend(message, user);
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
            response = await handleSeasonalHealth();
            break;
        case INTENTS.RECIPE_QUERY:
            response = await handleRecipeQuery(message);
            break;
        case INTENTS.KNOWLEDGE_QUERY:
            response = await handleKnowledgeQuery(message);
            break;
        case INTENTS.GENERAL:
        default:
            response = handleGeneral(message, user);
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
    INTENTS,
    PAGE_GUIDE_TIPS
};
