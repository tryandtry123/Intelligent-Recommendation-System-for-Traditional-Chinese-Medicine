/**
 * AI 望舌辨证控制器 (Tongue Diagnosis Controller)
 *
 * 职责描述：
 * 结合前端 Canvas 实时图像色彩/舌苔纹理提取指标（或经典舌象样本/手动观察特征），
 * 基于中医《舌诊》望舌质、望舌苔与脏腑分部理论（舌尖心肺、舌中脾胃、舌边肝胆、舌根肾）
 * 输出体质倾向判定、调理建议，并联动 MongoDB 中的真实方剂与药膳推荐。
 */
const Prescription = require('../models/Prescription');
const Recipe = require('../models/Recipe');
const asyncHandler = require('../utils/asyncHandler');
const { ensureRecipesSeeded } = require('../services/recipeSeedService');

const TONGUE_PRESETS = [
    {
        id: 'pale_swollen',
        label: '淡白胖大 · 齿痕苔白',
        tag: '气虚 / 阳虚倾向',
        tongueColor: '淡白',
        coatingColor: '白苔',
        coatingThickness: '薄润或偏滑',
        moisture: '水滑偏湿',
        features: ['胖大舌', '边缘齿痕'],
        previewPalette: { body: '#E8B7B9', coating: '#F5F2EB', spots: false, cracks: false, teethMarks: true }
    },
    {
        id: 'red_cracked',
        label: '舌红少苔 · 伴裂纹',
        tag: '阴虚内热倾向',
        tongueColor: '红绛',
        coatingColor: '少苔/剥苔',
        coatingThickness: '少苔偏干',
        moisture: '偏燥少津',
        features: ['裂纹舌', '少苔'],
        previewPalette: { body: '#C94A52', coating: '#EFECE6', spots: false, cracks: true, teethMarks: false }
    },
    {
        id: 'yellow_greasy',
        label: '舌红苔黄 · 厚腻浊',
        tag: '湿热 / 痰湿倾向',
        tongueColor: '偏红',
        coatingColor: '黄苔',
        coatingThickness: '厚腻',
        moisture: '黏腻',
        features: ['苔厚腻', '口苦黏腻'],
        previewPalette: { body: '#D96B6B', coating: '#E6CC75', spots: false, cracks: false, teethMarks: false }
    },
    {
        id: 'purple_stasis',
        label: '舌质紫暗 · 边有瘀点',
        tag: '血瘀 / 气郁倾向',
        tongueColor: '紫暗',
        coatingColor: '薄白',
        coatingThickness: '薄苔',
        moisture: '正常偏暗',
        features: ['瘀点瘀斑', '舌下络脉迂曲'],
        previewPalette: { body: '#8D5263', coating: '#E8E3DC', spots: true, cracks: false, teethMarks: false }
    }
];

const CONSTITUTION_GUIDANCE = {
    '气虚质': {
        secondary: '阳虚质',
        summary: '舌体淡白偏胖且边缘见齿痕，多提示脾肺气虚、水湿运化无力，常见神疲乏力、气短懒言、食少便溏。',
        suggestedSymptoms: ['气短乏力', '食欲不振', '自汗'],
        organZones: {
            tip: '舌尖淡嫩，提示心肺宗气略显不足，易在劳累后心悸气短。',
            center: '舌中苔白微腻、边有齿痕，提示中焦脾胃健运偏弱，消化吸收易受生冷影响。',
            sides: '舌边呈浅齿痕印，肝脾协调偏缓，情绪劳倦易引发倦怠感。',
            root: '舌根淡润，下焦肾气尚稳，注意避免熬夜透支元气。'
        },
        dietAdvice: ['山药、黄芪、党参、大枣适量煲汤或煮粥健脾益气', '忌食生冷瓜果与过度油腻难消化之物'],
        lifestyleAdvice: ['规律作息，避免过度劳累与熬夜', '适合八段锦、散步等温和有氧运动以微汗为度'],
        acupoints: ['足三里（健脾益气）', '气海（培元固本）']
    },
    '阳虚质': {
        secondary: '气虚质',
        summary: '舌色淡白湿润、苔白水滑，提示温煦失职、寒湿内停，常见畏寒肢冷、腰膝冷痛、喜热饮。',
        suggestedSymptoms: ['畏寒怕冷', '腰膝酸软', '精神不振'],
        organZones: {
            tip: '舌尖淡白，心阳温煦力偏弱，冬季或空调环境易感胸闷微凉。',
            center: '舌中苔白水滑，脾阳不振，食凉易胃脘不适或大便溏薄。',
            sides: '舌边淡润无红，气血温运偏缓。',
            root: '舌根淡白滑润，提示肾阳温煦偏弱，夜间可能畏寒或起夜偏多。'
        },
        dietAdvice: ['适量选用生姜、肉桂、核桃、羊肉等温中散寒食材', '少食冰饮、苦寒茶饮及生冷寒凉瓜果'],
        lifestyleAdvice: ['重点做好腰腹、膝踝及足底保暖', '每日午后晒背 15 分钟，晚间温水泡脚'],
        acupoints: ['关元（温补肾阳）', '涌泉（引火归元、暖足固肾）']
    },
    '阴虚质': {
        secondary: '气郁质',
        summary: '舌质红绛偏瘦、苔少或见裂纹偏干，多属阴津亏耗、虚热内生，常见口干咽燥、五心烦热、夜间盗汗或失眠。',
        suggestedSymptoms: ['口干舌燥', '失眠多梦', '五心烦热'],
        organZones: {
            tip: '舌尖偏红明显，提示心火偏旺或心阴不足，易见入睡困难、多梦心烦。',
            center: '舌中少苔或见浅裂纹，胃阴亏虚，常感咽干微渴。',
            sides: '舌边偏红，肝阴不足易致眼干涩、情绪偏急躁。',
            root: '舌根少苔偏干，提示肾阴微亏，宜滋水涵木、减少熬夜。'
        },
        dietAdvice: ['多食银耳、百合、雪梨、麦冬、黑芝麻等滋阴润燥食物', '忌辛辣烧烤、浓茶咖啡及煎炸燥热之品'],
        lifestyleAdvice: ['务必保证 23 点前入睡以养阴血', '避免高温桑拿或剧烈大汗耗伤阴津'],
        acupoints: ['太溪（滋补肾阴）', '三阴交（养血滋阴助眠）']
    },
    '湿热质': {
        secondary: '痰湿质',
        summary: '舌质偏红且舌苔黄厚腻，提示湿热蕴结中焦或下焦，常见面部出油、口苦口黏、大便黏滞或烦热。',
        suggestedSymptoms: ['口苦', '胸闷', '大便黏滞'],
        organZones: {
            tip: '舌尖偏红，心胸微有郁热，易口干口苦。',
            center: '舌中黄厚腻苔最为显著，提示脾胃湿热内蕴、运化失司。',
            sides: '舌边偏红腻，肝胆湿热疏泄不畅，易见烦躁、头面出油长痘。',
            root: '舌根苔黄厚，下焦湿浊偏重，留意小便黄赤及下肢沉重感。'
        },
        dietAdvice: ['适量选用赤小豆、薏苡仁、冬瓜、荷叶、绿豆清热利湿', '严格控制甜食、油炸、酒类及辛辣肥甘厚味'],
        lifestyleAdvice: ['保持居室干燥通风，坚持中强度出汗运动排湿', '忌久坐熬夜以免加重湿热郁滞'],
        acupoints: ['阴陵泉（健脾利湿）', '丰隆（化痰祛湿）']
    },
    '痰湿质': {
        secondary: '气虚质',
        summary: '舌体胖大、舌苔厚腻白滑，提示水湿停聚成痰，常见身体困重、胸闷痰多、午后易困倦。',
        suggestedSymptoms: ['胸闷', '痰多', '身体沉重'],
        organZones: {
            tip: '舌尖略显淡胖，痰浊略阻心肺气机。',
            center: '舌中白厚腻苔明显，脾胃运化水湿负荷较重。',
            sides: '舌边多见微齿痕与滑腻苔，提示湿浊停留。',
            root: '舌根厚腻，下焦水液代谢偏缓，宜温化行水。'
        },
        dietAdvice: ['常饮陈皮茯苓山楂茶理气化痰，主食适度搭配薏米、白扁豆', '晚餐清淡七分饱，忌宵夜及高糖奶茶甜品'],
        lifestyleAdvice: ['每周保持 3-4 次快走、慢跑或八段锦促进气血津液运行', '避免长期处于潮湿阴冷环境'],
        acupoints: ['丰隆（化痰要穴）', '足三里（健脾化湿）']
    },
    '血瘀质': {
        secondary: '气郁质',
        summary: '舌质紫暗或舌边见瘀点瘀斑，提示气血运行不畅、脉络微滞，常见肤色晦暗、肩颈僵痛或经期血块。',
        suggestedSymptoms: ['刺痛', '胸闷', '痛经'],
        organZones: {
            tip: '舌尖暗红或偶见瘀点，提示心脉血行略滞。',
            center: '舌中苔薄略暗，中焦运化尚可但气血推动偏缓。',
            sides: '舌边常见暗紫斑点，多与肝气郁滞、血行不畅相关。',
            root: '舌根暗滞，下焦胞宫或腰部易感酸滞。'
        },
        dietAdvice: ['适量食用山楂、黑木耳、玫瑰花、莲藕等活血化瘀食材', '忌寒凉冰饮以免寒凝血脉'],
        lifestyleAdvice: ['避免久坐不动，每隔 1 小时起身舒展肩颈与腰部', '保持情绪舒畅，配合温和有氧运动促循环'],
        acupoints: ['血海（活血养血）', '太冲（疏肝行气活血）']
    },
    '平和质': {
        secondary: '气虚质',
        summary: '舌色淡红润泽、舌苔薄白均匀、舌体大小适中，提示脏腑气血阴阳调和，整体状态良好。',
        suggestedSymptoms: ['疲乏'],
        organZones: {
            tip: '舌尖淡红润泽，心肺气血通畅。',
            center: '舌中薄白苔均匀，脾胃受纳运化健旺。',
            sides: '舌边光滑无齿痕瘀斑，肝胆疏泄条达。',
            root: '舌根润泽适中，肾精充足，继续保持规律生活即可。'
        },
        dietAdvice: ['顺应二十四节气均衡膳食，五谷杂粮搭配时令果蔬', '饮食有节，不偏嗜寒凉或燥热'],
        lifestyleAdvice: ['维持规律睡眠与适度运动节律', '随季节更替适当微调起居即可'],
        acupoints: ['合谷（调和气血）', '足三里（日常保健强身）']
    }
};

/**
 * 根据前端 Canvas 提取的真实图像色彩特征推导舌象分类
 */
const inferTongueFromImageMetrics = (metrics = {}) => {
    const redness = Number(metrics.rednessIndex || 0);
    const brightness = Number(metrics.brightness || 128);
    const yellowIndex = Number(metrics.yellowIndex || 0);
    const coatingDensity = Number(metrics.coatingDensity || 0.3);

    let tongueColor = '淡红';
    if (brightness < 92 && redness < 22) {
        tongueColor = '紫暗';
    } else if (redness >= 42) {
        tongueColor = '红绛';
    } else if (redness >= 26) {
        tongueColor = '偏红';
    } else if (brightness >= 158 || redness < 16) {
        tongueColor = '淡白';
    }

    let coatingColor = '薄白';
    if (yellowIndex >= 22) {
        coatingColor = '黄苔';
    } else if (coatingDensity < 0.16) {
        coatingColor = '少苔/剥苔';
    } else if (coatingDensity >= 0.45) {
        coatingColor = '白厚腻';
    }

    const coatingThickness = coatingDensity >= 0.45
        ? '厚腻'
        : coatingDensity < 0.16
            ? '少苔偏干'
            : '薄润适中';

    const moisture = coatingDensity >= 0.45 ? '湿润偏腻' : coatingDensity < 0.16 ? '偏燥少津' : '润泽适中';

    return { tongueColor, coatingColor, coatingThickness, moisture };
};

/**
 * 综合舌色、苔色、苔质与特征映射到主导体质
 */
const resolveConstitutionFromTongue = ({ tongueColor, coatingColor, coatingThickness, features = [] }) => {
    const featureSet = new Set(features);

    if (tongueColor === '紫暗' || featureSet.has('瘀点瘀斑') || featureSet.has('舌下络脉迂曲')) {
        return { constitution: '血瘀质', confidence: 88 };
    }
    if ((tongueColor === '偏红' || tongueColor === '红绛') && (coatingColor.includes('黄') || coatingThickness.includes('厚腻'))) {
        return { constitution: '湿热质', confidence: 86 };
    }
    if (tongueColor === '红绛' || coatingColor.includes('少苔') || featureSet.has('裂纹舌')) {
        return { constitution: '阴虚质', confidence: 85 };
    }
    if (coatingThickness.includes('厚腻') || featureSet.has('苔厚腻')) {
        return { constitution: '痰湿质', confidence: 84 };
    }
    if (tongueColor === '淡白' && (coatingThickness.includes('滑') || featureSet.has('水滑苔'))) {
        return { constitution: '阳虚质', confidence: 83 };
    }
    if (tongueColor === '淡白' || featureSet.has('边缘齿痕') || featureSet.has('胖大舌')) {
        return { constitution: '气虚质', confidence: 85 };
    }
    return { constitution: '平和质', confidence: 82 };
};

/**
 * 获取经典舌象样本列表
 * @route GET /api/tongue/presets
 */
exports.getPresets = asyncHandler(async (req, res) => {
    res.json({ success: true, data: TONGUE_PRESETS });
});

/**
 * 执行 AI 望舌辨证分析并联动真实方剂与药膳推荐
 * @route POST /api/tongue/analyze
 */
exports.analyzeTongue = asyncHandler(async (req, res) => {
    await ensureRecipesSeeded();

    const { presetId, imageMetrics, tongueColor, coatingColor, coatingThickness, features = [] } = req.body;

    let observation;
    let analysisSource = 'manual_inspection';

    if (presetId) {
        const preset = TONGUE_PRESETS.find((p) => p.id === presetId);
        if (!preset) {
            return res.status(404).json({ success: false, message: '未找到指定舌象样本' });
        }
        observation = {
            tongueColor: preset.tongueColor,
            coatingColor: preset.coatingColor,
            coatingThickness: preset.coatingThickness,
            moisture: preset.moisture,
            features: [...new Set([...preset.features, ...(Array.isArray(features) ? features : [])])]
        };
        analysisSource = 'preset_specimen';
    } else if (imageMetrics && typeof imageMetrics === 'object') {
        const inferred = inferTongueFromImageMetrics(imageMetrics);
        observation = {
            tongueColor: tongueColor || inferred.tongueColor,
            coatingColor: coatingColor || inferred.coatingColor,
            coatingThickness: coatingThickness || inferred.coatingThickness,
            moisture: inferred.moisture,
            features: Array.isArray(features) ? features : []
        };
        analysisSource = 'image_metrics';
    } else {
        observation = {
            tongueColor: tongueColor || '淡红',
            coatingColor: coatingColor || '薄白',
            coatingThickness: coatingThickness || '薄润适中',
            moisture: '润泽适中',
            features: Array.isArray(features) ? features : []
        };
    }

    const { constitution, confidence } = resolveConstitutionFromTongue(observation);
    const guide = CONSTITUTION_GUIDANCE[constitution] || CONSTITUTION_GUIDANCE['平和质'];

    // 联动数据库查询匹配的方剂与药膳
    const [matchedPrescriptions, matchedRecipes] = await Promise.all([
        Prescription.find({ targetConstitution: constitution })
            .select('name category functions indications targetConstitution composition source usage cautions')
            .limit(3)
            .lean(),
        Recipe.find({ targetConstitution: constitution })
            .limit(3)
            .lean()
    ]);

    res.json({
        success: true,
        data: {
            analysisSource,
            measuredMetrics: imageMetrics || null,
            observation,
            primaryConstitution: constitution,
            secondaryConstitution: guide.secondary,
            confidence,
            summary: guide.summary,
            organZones: guide.organZones,
            suggestedSymptoms: guide.suggestedSymptoms,
            dietAdvice: guide.dietAdvice,
            lifestyleAdvice: guide.lifestyleAdvice,
            acupoints: guide.acupoints,
            matchedPrescriptions,
            matchedRecipes,
            disclaimer: 'AI 望舌辨证受拍摄光线、饮食染色等因素影响，结果仅作体质自查与养生参考，不替代中医师临床望闻问切面诊。'
        }
    });
});
