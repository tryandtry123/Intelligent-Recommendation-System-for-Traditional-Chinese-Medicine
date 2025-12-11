const Prescription = require('../models/Prescription');
const Recommendation = require('../models/Recommendation');

/**
 * 生成推荐
 * @route POST /api/recommend
 */
exports.generateRecommendation = async (req, res) => {
    try {
        const { symptoms, constitution, userId } = req.body;

        if (!constitution) {
            return res.status(400).json({
                success: false,
                message: '请提供体质类型(constitution)'
            });
        }

        // 1. 基于体质的筛选逻辑
        // 查找适合该体质的方剂 (targetConstitution 是数组，需要使用 $in 或直接匹配数组元素)
        console.log('查询体质:', constitution);
        console.log('体质字节:', Buffer.from(constitution).toString('hex'));
        const totalCount = await Prescription.countDocuments({});
        console.log('数据库总方剂数:', totalCount);

        // 先查询所有特禀质方剂确认数据格式
        const testQuery = await Prescription.find({}).select('name targetConstitution');
        console.log('数据库中的方剂格式:', JSON.stringify(testQuery.slice(0, 2)));

        const matchingPrescriptions = await Prescription.find({
            targetConstitution: constitution  // MongoDB会自动匹配数组中的元素
        }).select('name category functions indications targetConstitution composition source');

        console.log('查询到的方剂数量:', matchingPrescriptions.length);

        if (matchingPrescriptions.length === 0) {
            return res.json({
                success: true,
                message: '暂无针对该体质的推荐方剂',
                data: []
            });
        }

        // 2. 简单的评分逻辑 (原型阶段)
        // 目前主要基于体质匹配，未来可以加入症状匹配
        const recommendations = matchingPrescriptions.map(p => {
            let score = 80; // 基础分
            let reason = `该方剂适用于${constitution}，具有${p.functions}的功效。`;

            // 如果有症状输入，可以进行简单的关键词匹配加分 (这里仅作示例)
            if (symptoms && symptoms.length > 0) {
                let matchCount = 0;
                symptoms.forEach(symptom => {
                    if (JSON.stringify(p.indications).includes(symptom)) {
                        matchCount++;
                    }
                });
                if (matchCount > 0) {
                    score += matchCount * 5;
                    reason += ` 同时针对您提到的症状有疗效。`;
                }
            }

            // 限制最高分
            score = Math.min(score, 99);

            return {
                prescription: p._id,
                prescriptionName: p.name,
                score,
                reason,
                details: p // 返回方剂详情供前端展示
            };
        });

        // 按分数降序排序
        recommendations.sort((a, b) => b.score - a.score);

        // 添加排名
        recommendations.forEach((rec, index) => {
            rec.rank = index + 1;
        });

        // 3. 保存推荐记录 (如果有userId)
        if (userId) {
            try {
                await Recommendation.create({
                    userId,
                    symptoms: symptoms || [],
                    constitution,
                    recommendations: recommendations.map(r => ({
                        prescription: r.prescription,
                        prescriptionName: r.prescriptionName,
                        score: r.score,
                        rank: r.rank,
                        reason: r.reason
                    }))
                });
            } catch (err) {
                console.error('保存推荐记录失败:', err);
                // 不中断流程，继续返回结果
            }
        }

        // 4. 返回结果
        res.json({
            success: true,
            data: {
                constitution,
                count: recommendations.length,
                recommendations
            }
        });

    } catch (error) {
        console.error('生成推荐失败:', error);
        res.status(500).json({
            success: false,
            message: '生成推荐失败',
            error: error.message
        });
    }
};
