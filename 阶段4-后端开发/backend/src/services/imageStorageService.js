const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '../../uploads/tongue');

// Railway自动提供RAILWAY_PUBLIC_DOMAIN，本地开发使用localhost
const BASE_URL = process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : 'http://localhost:5000';

class ImageStorageService {
    /**
     * 初始化存储目录
     */
    async initialize() {
        try {
            await fs.mkdir(UPLOAD_DIR, { recursive: true });
            console.log('图片存储目录初始化成功:', UPLOAD_DIR);
        } catch (error) {
            console.error('创建图片存储目录失败:', error);
            throw error;
        }
    }

    /**
     * 保存图片并返回公网访问URL
     * @param {Buffer} buffer - 图片Buffer
     * @param {string} originalName - 原始文件名
     * @returns {Promise<string>} 图片URL
     */
    async saveImage(buffer, originalName) {
        try {
            // 生成唯一文件名：时间戳 + 随机字符串
            const ext = path.extname(originalName) || '.jpg';
            const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
            const filepath = path.join(UPLOAD_DIR, filename);

            // 保存图片
            await fs.writeFile(filepath, buffer);

            // 生成公网访问URL
            const imageUrl = `${BASE_URL}/api/images/tongue/${filename}`;

            console.log('图片保存成功:', {
                filename,
                size: buffer.length,
                url: imageUrl
            });

            return imageUrl;
        } catch (error) {
            console.error('保存图片失败:', error);
            throw new Error('图片保存失败');
        }
    }

    /**
     * 删除指定天数之前的旧图片
     * @param {number} daysOld - 保留天数，默认7天
     */
    async deleteOldImages(daysOld = 7) {
        try {
            const files = await fs.readdir(UPLOAD_DIR);
            const now = Date.now();
            const maxAge = daysOld * 24 * 60 * 60 * 1000;

            let deletedCount = 0;
            for (const file of files) {
                const filepath = path.join(UPLOAD_DIR, file);
                const stats = await fs.stat(filepath);

                if (now - stats.mtimeMs > maxAge) {
                    await fs.unlink(filepath);
                    deletedCount++;
                }
            }

            if (deletedCount > 0) {
                console.log(`清理了 ${deletedCount} 个过期图片`);
            }
        } catch (error) {
            console.error('清理旧图片失败:', error);
        }
    }

    /**
     * 获取存储目录路径
     */
    getUploadDir() {
        return UPLOAD_DIR;
    }
}

module.exports = new ImageStorageService();
