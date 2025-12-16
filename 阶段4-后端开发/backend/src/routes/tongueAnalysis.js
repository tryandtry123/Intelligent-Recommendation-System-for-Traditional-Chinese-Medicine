const express = require('express');
const router = express.Router();
const multer = require('multer');
const tongueService = require('../services/tongueService');

// 配置multer用于处理文件上传
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB限制
    },
    fileFilter: (req, file, cb) => {
        // 只接受图片
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('只支持上传图片文件'));
        }
    }
});

/**
 * POST /api/tongue-analysis/upload
 * 上传舌头照片并创建会话
 */
router.post('/upload', upload.single('image'), async (req, res) => {
    try {
        const { file } = req;

        if (!file) {
            return res.status(400).json({
                success: false,
                message: '请上传舌头照片'
            });
        }

        console.log('收到舌诊图片上传:', {
            filename: file.originalname,
            size: file.size,
            mimetype: file.mimetype
        });

        // 调用阿里云API创建会话
        const result = await tongueService.createSession(
            file.buffer,
            file.originalname,
            file.mimetype
        );

        if (result.code === 200) {
            res.json({
                success: true,
                sessionId: result.data.session_id,
                questions: result.data.question_list
            });
        } else {
            throw new Error(result.message || '创建会话失败');
        }
    } catch (error) {
        console.error('舌诊上传失败:', error);
        res.status(500).json({
            success: false,
            message: error.message || '分析失败，请稍后重试'
        });
    }
});

/**
 * POST /api/tongue-analysis/report
 * 提交问卷答案并获取诊断报告
 */
router.post('/report', async (req, res) => {
    try {
        const { sessionId, answers } = req.body;

        if (!sessionId || !answers) {
            return res.status(400).json({
                success: false,
                message: '缺少必要参数'
            });
        }

        if (!Array.isArray(answers) || answers.length === 0) {
            return res.status(400).json({
                success: false,
                message: '请完成问卷'
            });
        }

        console.log('提交舌诊问卷:', {
            sessionId,
            answerCount: answers.length
        });

        // 调用阿里云API获取报告
        const result = await tongueService.getReport(sessionId, answers);

        if (result.code === 200) {
            res.json({
                success: true,
                constitution: result.data.constitution,
                report: result.data
            });
        } else {
            throw new Error(result.message || '获取报告失败');
        }
    } catch (error) {
        console.error('获取舌诊报告失败:', error);
        res.status(500).json({
            success: false,
            message: error.message || '获取报告失败，请稍后重试'
        });
    }
});

module.exports = router;
