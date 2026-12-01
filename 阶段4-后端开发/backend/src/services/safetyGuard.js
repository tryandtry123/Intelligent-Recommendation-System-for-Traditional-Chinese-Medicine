/**
 * 中医用药安全与人群禁忌风控服务 (Safety & Contraindication Guard)
 *
 * 职责描述：
 * 结合用户安全禁忌档案（孕期、哺乳期、过敏史、慢病史、年龄）与方剂成分/禁忌字段，
 * 在推荐结果输出前执行前置拦截与风险分级提示：
 * - contraindicated (blocked: true): 妊娠禁用/明确过敏冲突，置底并建议隐藏推荐剂量
 * - caution: 妊娠慎用、慢病禁忌、毒性/峻烈药材或儿童高龄提示
 * - safe: 未触发已知高风险禁忌
 */

const PREGNANCY_FORBIDDEN_HERBS = [
    '巴豆', '牵牛子', '麝香', '水蛭', '虻虫', '三棱', '莪术',
    '川乌', '草乌', '附子', '雄黄', '雷公藤', '斑蝥', '甘遂',
    '大戟', '芫花', '商陆', '番泻叶', '朱砂', '关木通', '马兜铃'
];

const PREGNANCY_CAUTION_HERBS = [
    '桃仁', '红花', '大黄', '芒硝', '牛膝', '半夏', '干姜',
    '肉桂', '牡丹皮', '丹参', '延胡索', '益母草', '枳实', '厚朴',
    '泽泻', '瞿麦', '薏苡仁', '麻黄', '苦杏仁', '杏仁', '郁金', '三七'
];

const LACTATION_CAUTION_HERBS = [
    '大黄', '芒硝', '番泻叶', '麦芽', '附子', '川乌', '草乌', '半夏', '雷公藤', '朱砂'
];

const POTENT_OR_TOXIC_HERBS = [
    '附子', '川乌', '草乌', '半夏', '细辛', '苦杏仁', '麻黄',
    '朱砂', '雄黄', '雷公藤', '马兜铃', '关木通', '巴豆', '甘遂', '大戟', '芫花'
];

const CHRONIC_CONDITION_RULES = {
    '高血压': {
        herbs: ['麻黄', '甘草', '附子', '肉桂', '人参', '红参', '细辛'],
        message: '含可能影响血压或升阳温燥药材，高血压人群需谨慎评估并监测血压。'
    },
    '心脏病': {
        herbs: ['附子', '川乌', '草乌', '麻黄', '细辛', '人参'],
        message: '含温阳兴奋或潜在心脏毒性的药材，心血管疾病患者请在专科医师指导下使用。'
    },
    '肝肾功能不全': {
        herbs: ['细辛', '何首乌', '朱砂', '雄黄', '雷公藤', '马兜铃', '关木通', '泽泻', '黄药子'],
        message: '含需经肝肾代谢或存在潜在肝肾负担的药材，肝肾功能异常者慎用或忌用。'
    },
    '胃溃疡': {
        herbs: ['大黄', '芒硝', '石膏', '黄连', '黄柏', '龙胆草', '知母'],
        message: '含苦寒攻下或清热燥湿伤胃之品，消化道溃疡患者易受刺激，建议饭后遵医嘱慎用。'
    },
    '糖尿病': {
        herbs: ['蜂蜜', '饴糖', '大枣', '熟地黄', '甘草'],
        message: '含甘甜滋腻成分，血糖波动期患者建议注意血糖监测或遵医嘱调整配伍。'
    }
};

/**
 * 匹配药材名称（兼容炮制品前缀，如"制附子"匹配"附子"、"法半夏"匹配"半夏"、"炙甘草"匹配"甘草"）
 */
const findMatchedHerbs = (composition = [], targetList = []) => {
    const matched = [];
    for (const item of composition) {
        const name = item?.herbName || item?.name || '';
        if (!name) continue;
        if (targetList.some((target) => name.includes(target) || target.includes(name))) {
            matched.push(name);
        }
    }
    return [...new Set(matched)];
};

/**
 * 规范化用户安全档案输入
 */
const normalizeSafetyProfile = (inputProfile = {}, userDoc = null) => {
    const storedHealth = userDoc?.healthProfile || {};
    const hasExplicitInput = inputProfile && typeof inputProfile === 'object' && Object.keys(inputProfile).length > 0;

    const allergiesRaw = hasExplicitInput && inputProfile.allergies !== undefined
        ? inputProfile.allergies
        : (storedHealth.allergies || []);
    const chronicRaw = hasExplicitInput && inputProfile.chronicConditions !== undefined
        ? inputProfile.chronicConditions
        : (storedHealth.chronicConditions || []);

    const toStringArray = (val) => {
        if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
        if (typeof val === 'string') return val.split(/[,，、\s]+/).map((v) => v.trim()).filter(Boolean);
        return [];
    };

    const rawAge = hasExplicitInput && inputProfile.age !== undefined
        ? inputProfile.age
        : userDoc?.profile?.age;
    const numericAge = Number(rawAge);

    return {
        isPregnant: Boolean(
            hasExplicitInput && inputProfile.isPregnant !== undefined
                ? inputProfile.isPregnant
                : storedHealth.isPregnant
        ),
        isLactating: Boolean(
            hasExplicitInput && inputProfile.isLactating !== undefined
                ? inputProfile.isLactating
                : storedHealth.isLactating
        ),
        allergies: toStringArray(allergiesRaw),
        chronicConditions: toStringArray(chronicRaw),
        age: Number.isFinite(numericAge) && numericAge > 0 ? numericAge : null
    };
};

/**
 * 评估单个方剂的用药安全性
 */
const assessPrescriptionSafety = (prescription, safetyProfile) => {
    if (!prescription) {
        return { riskLevel: 'safe', blocked: false, warnings: [] };
    }

    const composition = Array.isArray(prescription.composition) ? prescription.composition : [];
    const cautionsText = String(prescription.cautions || '');
    const warnings = [];
    let blocked = false;
    let hasCaution = false;

    // 1. 过敏史交叉比对
    if (safetyProfile.allergies.length > 0) {
        const allergyMatches = [];
        for (const item of composition) {
            const herbName = item?.herbName || '';
            if (safetyProfile.allergies.some((alg) => herbName.includes(alg) || alg.includes(herbName))) {
                allergyMatches.push(herbName);
            }
        }
        if (allergyMatches.length > 0) {
            blocked = true;
            warnings.push({
                type: 'allergy',
                level: 'contraindicated',
                title: '过敏原禁忌拦截',
                message: `方剂中含有与您过敏史匹配的药材（${[...new Set(allergyMatches)].join('、')}），严禁自行使用。`,
                matchedHerbs: [...new Set(allergyMatches)]
            });
        }
    }

    // 2. 孕期禁忌与慎用检查
    if (safetyProfile.isPregnant) {
        const forbidden = findMatchedHerbs(composition, PREGNANCY_FORBIDDEN_HERBS);
        const cautionHerbs = findMatchedHerbs(composition, PREGNANCY_CAUTION_HERBS);
        const textForbidden = /孕妇.*(忌|禁)|妊娠.*(忌|禁)/.test(cautionsText);
        const textCaution = /孕妇|妊娠/.test(cautionsText) && !textForbidden;

        if (forbidden.length > 0 || textForbidden) {
            blocked = true;
            warnings.push({
                type: 'pregnancy',
                level: 'contraindicated',
                title: '妊娠期禁用拦截',
                message: forbidden.length > 0
                    ? `含妊娠期禁用/高风险药材（${forbidden.join('、')}），孕期禁止自行服用。`
                    : `典籍禁忌注明孕妇忌/禁用（${cautionsText}），孕期请勿使用。`,
                matchedHerbs: forbidden
            });
        } else if (cautionHerbs.length > 0 || textCaution) {
            hasCaution = true;
            warnings.push({
                type: 'pregnancy',
                level: 'caution',
                title: '妊娠期慎用提示',
                message: cautionHerbs.length > 0
                    ? `含活血/理气/滑利类妊娠慎用药材（${cautionHerbs.join('、')}），孕期使用必须经执业中医师面诊评估。`
                    : `提示孕期慎用：${cautionsText}`,
                matchedHerbs: cautionHerbs
            });
        }
    }

    // 3. 哺乳期提示
    if (safetyProfile.isLactating) {
        const lacHerbs = findMatchedHerbs(composition, LACTATION_CAUTION_HERBS);
        const textLactation = /哺乳/.test(cautionsText);
        if (lacHerbs.length > 0 || textLactation) {
            hasCaution = true;
            warnings.push({
                type: 'lactation',
                level: 'caution',
                title: '哺乳期慎用提示',
                message: lacHerbs.length > 0
                    ? `含可能影响乳汁或经乳汁分泌的药材（${lacHerbs.join('、')}），哺乳期请遵医嘱使用。`
                    : `注意事项提及哺乳期慎用：${cautionsText}`,
                matchedHerbs: lacHerbs
            });
        }
    }

    // 4. 慢病基础病交叉检查
    for (const cond of safetyProfile.chronicConditions) {
        const rule = CHRONIC_CONDITION_RULES[cond];
        if (!rule) continue;
        const matched = findMatchedHerbs(composition, rule.herbs);
        if (matched.length > 0) {
            hasCaution = true;
            warnings.push({
                type: 'chronic',
                level: 'caution',
                title: `${cond}人群慎用提示`,
                message: `包含 ${matched.join('、')}，${rule.message}`,
                matchedHerbs: matched
            });
        }
    }

    // 5. 毒性/峻烈中药材常规安全警示（全人群）
    const potentHerbs = findMatchedHerbs(composition, POTENT_OR_TOXIC_HERBS);
    if (potentHerbs.length > 0) {
        hasCaution = true;
        warnings.push({
            type: 'potent_herb',
            level: 'caution',
            title: '含峻烈/有毒需炮制规范药材',
            message: `方中含 ${potentHerbs.join('、')}，需严格控制剂量与先煎/炮制工艺，切勿自行抓药煎服。`,
            matchedHerbs: potentHerbs
        });
    }

    // 6. 儿童与高龄人群剂量警示
    if (safetyProfile.age !== null && (safetyProfile.age < 14 || safetyProfile.age >= 70)) {
        hasCaution = true;
        const groupLabel = safetyProfile.age < 14 ? '儿童/青少年（14岁以下）' : '高龄长者（70岁以上）';
        warnings.push({
            type: 'age',
            level: 'caution',
            title: `${groupLabel}剂量提醒`,
            message: `${groupLabel}脏腑功能及耐受度有别于青壮年，经典方剂用量需在中医师指导下酌情减量。`,
            matchedHerbs: []
        });
    }

    const riskLevel = blocked ? 'contraindicated' : hasCaution ? 'caution' : 'safe';
    return { riskLevel, blocked, warnings };
};

/**
 * 为推荐列表执行安全评估、降权重排并生成整体风控摘要
 */
const applySafetyGuard = (recommendations = [], safetyProfile) => {
    const assessed = recommendations.map((rec) => {
        const safetyAssessment = assessPrescriptionSafety(rec.details, safetyProfile);
        return {
            ...rec,
            safetyAssessment
        };
    });

    // 将未触发绝对禁忌的方案排在前面，触发绝对禁忌的置底保留提示
    assessed.sort((a, b) => {
        const aBlocked = a.safetyAssessment?.blocked ? 1 : 0;
        const bBlocked = b.safetyAssessment?.blocked ? 1 : 0;
        if (aBlocked !== bBlocked) return aBlocked - bBlocked;
        return (a.rank || 999) - (b.rank || 999);
    });

    assessed.forEach((rec, idx) => {
        rec.rank = idx + 1;
    });

    const blockedCount = assessed.filter((r) => r.safetyAssessment?.blocked).length;
    const cautionCount = assessed.filter(
        (r) => !r.safetyAssessment?.blocked && r.safetyAssessment?.riskLevel === 'caution'
    ).length;

    const profileUsed =
        safetyProfile.isPregnant ||
        safetyProfile.isLactating ||
        safetyProfile.allergies.length > 0 ||
        safetyProfile.chronicConditions.length > 0 ||
        safetyProfile.age !== null;

    return {
        recommendations: assessed,
        safetySummary: {
            checked: true,
            profileUsed,
            hasWarnings: blockedCount > 0 || cautionCount > 0,
            blockedCount,
            cautionCount,
            activeFlags: {
                isPregnant: safetyProfile.isPregnant,
                isLactating: safetyProfile.isLactating,
                allergies: safetyProfile.allergies,
                chronicConditions: safetyProfile.chronicConditions,
                age: safetyProfile.age
            }
        }
    };
};

module.exports = {
    normalizeSafetyProfile,
    assessPrescriptionSafety,
    applySafetyGuard
};
