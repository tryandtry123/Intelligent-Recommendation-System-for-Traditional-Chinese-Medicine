const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 配置存储
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, '../../public/uploads');
        // 确保目录存在
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // 生成唯一文件名: timestamp-random.ext
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
    }
});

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
 * @route   POST /api/upload/avatar
 * @desc    上传头像
 * @access  Private (需要在前端传递 token，这里简化处理，实际应该加 auth 中间件)
 */
router.post('/avatar', upload.single('avatar'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: '请选择要上传的图片' });
        }

        // 返回文件的访问 URL
        // 注意：这里假设服务器运行在 localhost:5000，前端会拼接 base URL
        // 或者返回相对路径，由前端处理
        const fileUrl = `/uploads/${req.file.filename}`;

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
