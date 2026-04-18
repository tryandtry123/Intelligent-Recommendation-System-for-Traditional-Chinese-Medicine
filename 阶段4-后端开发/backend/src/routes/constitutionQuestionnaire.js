/**
 * 体质辨识问卷路由模块 (Constitution Questionnaire Routes)
 * 
 * 功能描述：
 * 该模块依照《中医体质分类与判定》标准，提供自测问卷的获取及计算评估功能。
 */
const express = require('express');
const router = express.Router();
const constitutionService = require('../services/constitutionService');
const { optionalProtect } = require('../middleware/auth');

/**
 * @route   GET /api/constitution-questionnaire
 * @desc    获取标准的 60 题中医体质自测问卷
 * @access  Public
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
 * @route   POST /api/constitution-questionnaire/evaluate
 * @desc    提交答案并计算最终体质结论
 * @access  Optional Private (登录用户会自动保存结果到档案)
 * @param   {Array} answers - 格式：[{questionId: 1, answer: 3}, ...]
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


        const result = await constitutionService.evaluateQuestionnaire(answers, userId);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('评估问卷失败:', error);
        res.status(400).json({
            success: false,
            message: process.env.NODE_ENV !== 'production' ? (error.message || '评估失败') : '评估失败，请检查答案格式'
        });
    }
});

module.exports = router;
