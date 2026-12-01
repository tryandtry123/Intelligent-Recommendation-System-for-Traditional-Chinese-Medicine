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
const { CONSTITUTION_GUIDANCE } = require('../constants/tcm');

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
