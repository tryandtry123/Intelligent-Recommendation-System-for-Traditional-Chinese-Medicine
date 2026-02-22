const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const COS = require('cos-nodejs-sdk-v5');

// 腾讯云 COS 配置
if (!process.env.COS_SECRET_ID || !process.env.COS_SECRET_KEY) {
    console.warn('[COS] 未配置 COS_SECRET_ID/COS_SECRET_KEY，文件上传功能将不可用');
}

const cos = new COS({
    SecretId: process.env.COS_SECRET_ID,
    SecretKey: process.env.COS_SECRET_KEY
});

const COS_BUCKET = process.env.COS_BUCKET || 'tcm-avatars-1393194029';
const COS_REGION = process.env.COS_REGION || 'ap-shanghai';

// 使用内存存储，文件将保存在 buffer 中
const storage = multer.memoryStorage();

// 文件过滤器
const fileFilter = (req, file, cb) => {
    // 只接受图片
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
        fileSize: 5 * 1024 * 1024 // 限制 5MB
    }
});

/**
 * 上传文件到腾讯云 COS
 */
const uploadToCOS = (file) => {
    return new Promise((resolve, reject) => {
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
                // 返回公网访问 URL
                const url = `https://${COS_BUCKET}.cos.${COS_REGION}.myqcloud.com/${fileName}`;
                resolve(url);
            }
        });
    });
};

/**
 * @route   POST /api/upload/avatar
 * @desc    上传头像到腾讯云 COS
 * @access  Private
 */
router.post('/avatar', upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: '请选择要上传的图片' });
        }

        // 上传到 COS
        const fileUrl = await uploadToCOS(req.file);

        res.json({
            message: '上传成功',
            url: fileUrl
        });
    } catch (error) {
        console.error('上传失败:', error);
        res.status(500).json({ message: '上传失败，请稍后重试' });
    }
});

module.exports = router;
