const express = require('express');
const router = express.Router();
const constitutionService = require('../services/constitutionService');
const { optionalProtect } = require('../middleware/auth');

/**
 * GET /api/constitution-questionnaire
 * 获取体质自测问卷
 */
router.get('/', async (req, res) => {
    try {
        const questionnaire = await constitutionService.getQuestionnaire();

        res.json({
            success: true,
            data: {
                totalQuestions: questionnaire.length,
                questions: questionnaire
            }
        });
    } catch (error) {
        console.error('获取问卷失败:', error);
        res.status(500).json({
            success: false,
            message: '获取问卷失败，请稍后重试'
        });
    }
});

/**
 * POST /api/constitution-questionnaire/evaluate
 * 评估问卷答案，返回体质类型
 * 请求体格式：{ answers: [{questionId: 1, answer: 3}, ...] }
 */
router.post('/evaluate', optionalProtect, async (req, res) => {
    try {
        const { answers } = req.body;
        const userId = req.user ? req.user.id : null;

        if (!answers || !Array.isArray(answers)) {
            return res.status(400).json({
                success: false,
                message: '请提供有效的答案数组'
            });
        }

        console.log('收到体质问卷评估请求，答案数量:', answers.length, '用户ID:', userId);

        const result = await constitutionService.evaluateQuestionnaire(answers, userId);

        console.log('体质评估结果:', result.primaryConstitution, '置信度:', result.confidence);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('评估问卷失败:', error);
        res.status(400).json({
            success: false,
            message: error.message || '评估失败，请检查答案格式'
        });
    }
});

module.exports = router;
