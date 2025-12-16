const axios = require('axios');
const FormData = require('form-data');

const APPCODE = process.env.ALIYUN_TONGUE_APPCODE || '42fc94deed6547379c5d4d5a88134e5e';
const API_BASE = 'https://ali-market-tongue-detect.macrocura.com/diagnose/tongue';

class TongueService {
    /**
     * API 1: 创建会话 - 上传舌头图片并获取问卷问题
     * @param {Buffer} imageBuffer - 图片Buffer
     * @param {string} filename - 文件名
     * @param {string} mimetype - MIME类型
     * @returns {Promise} API响应
     */
    async createSession(imageBuffer, filename, mimetype) {
        try {
            const formData = new FormData();
            formData.append('source_code', 'TCM_RECOMMENDATION_SYSTEM');
            formData.append('image', imageBuffer, {
                filename,
                contentType: mimetype
            });

            const response = await axios.post(
                `${API_BASE}/match/question/`,
                formData,
                {
                    headers: {
                        'Authorization': `APPCODE ${APPCODE}`,
                        ...formData.getHeaders()
                    },
                    timeout: 30000 // 30秒超时
                }
            );

            return response.data;
        } catch (error) {
            console.error('创建舌诊会话失败:', error.message);
            throw new Error('图片上传失败，请稍后重试');
        }
    }

    /**
     * API 2: 获取报告 - 提交问卷答案并获取体质诊断
     * @param {string} sessionId - 会话ID
     * @param {Array} answers - 问答列表
     * @returns {Promise} API响应
     */
    async getReport(sessionId, answers) {
        try {
            const response = await axios.post(
                `${API_BASE}/inquiry/report/`,
                {
                    session_id: sessionId,
                    answer_list: answers
                },
                {
                    headers: {
                        'Authorization': `APPCODE ${APPCODE}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 30000
                }
            );

            return response.data;
        } catch (error) {
            console.error('获取舌诊报告失败:', error.message);
            throw new Error('获取报告失败，请稍后重试');
        }
    }
}

module.exports = new TongueService();
