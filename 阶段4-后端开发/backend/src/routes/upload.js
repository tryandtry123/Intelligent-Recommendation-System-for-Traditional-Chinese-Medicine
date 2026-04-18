/**
 * 文件上传路由模块 (File Upload Routes)
 * 
 * 功能描述：
 * 该模块负责将用户上传的资源（如：头像、病历图片等）保存至分布式云存储（腾讯云 COS）。
 * 包含对文件类型及大小的严格过滤，确保系统安全。
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const COS = require('cos-nodejs-sdk-v5');

// --- 腾讯云 COS 分布式对象存储配置 ---
if (!process.env.COS_SECRET_ID || !process.env.COS_SECRET_KEY) {
    console.warn('[COS] 未配置 COS_SECRET_ID/COS_SECRET_KEY，文件上传功能将不可用');
}

const cos = new COS({
    SecretId: process.env.COS_SECRET_ID,
    SecretKey: process.env.COS_SECRET_KEY
});

const COS_BUCKET = process.env.COS_BUCKET || 'tcm-avatars-1393194029';
const COS_REGION = process.env.COS_REGION || 'ap-shanghai';

// --- Multer 中间件配置：处理 Multipart/form-data 数据 ---

// 使用内存存储，文件将暂时保存在内存 buffer 中，通过 Stream 发送至云端
const storage = multer.memoryStorage();

// 安全策略：文件过滤器
const fileFilter = (req, file, cb) => {
    // 逻辑：只接受标准格式的图片文件
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('只允许上传图片文件！'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 限制单张图片最大 5MB，节省带宽和存储
    }
});

/**
 * 封装：上传文件流到腾讯云 COS
 * @param {object} file - Multer 处理后的文件对象
 * @returns {Promise<string>} - 保存成功后的公网访问 URL
 */
const uploadToCOS = (file) => {
    return new Promise((resolve, reject) => {
        // 生成唯一文件名，防止重名覆盖
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const fileName = 'avatars/avatar-' + uniqueSuffix + path.extname(file.originalname);

        cos.putObject({
            Bucket: COS_BUCKET,
            Region: COS_REGION,
            Key: fileName,
            Body: file.buffer,
            ContentType: file.mimetype
        }, (err, data) => {
            if (err) {
                console.error('COS 上传失败:', err);
                reject(err);
            } else {
                // 成功：返回根据腾讯云规则生成的公网 URL
                const url = `https://${COS_BUCKET}.cos.${COS_REGION}.myqcloud.com/${fileName}`;
                resolve(url);
            }
        });
    });
};

/**
 * @route   POST /api/upload/avatar
 * @desc    上传用户头像，并更新档案
 * @access  Private
 * @param   {file} avatar - 表单字段名
 */
router.post('/avatar', upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: '请选择要上传的图片' });
        }

        // 调用异步上传逻辑
        const fileUrl = await uploadToCOS(req.file);

        res.json({
            success: true,
            message: '上传成功',
            url: fileUrl
        });
    } catch (error) {
        console.error('上传失败:', error);
        res.status(500).json({ success: false, message: '上传失败，请稍后重试' });
    }
});

module.exports = router;
