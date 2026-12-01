/**
 * 智能推荐路由模块 (Recommendation Engine Routes)
 * 
 * 功能描述：
 * 该模块是系统的核心引擎，负责根据用户的中医体质和当前症状，
 * 通过“知识图谱嵌入”和“规则匹配”算法生成个性化的中医调理方案。
 */
const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');
const { protect, optionalProtect } = require('../middleware/auth');

/**
 * @route   POST /api/recommend
 * @desc    智能生成方剂推荐
 * @access  Optional Private (登录后可永久保存推荐结果到个人档案)
 * @param   {string} constitution - 用户体质
 * @param   {Array} symptoms - 选中的症状列表
 */
router.post('/', optionalProtect, recommendationController.generateRecommendation);

/**
 * @route   GET /api/recommend/history
 * @desc    获取当前用户的历史推荐记录（支持分页查看）
 * @access  Private (强制登录)
 */
router.get('/history', protect, recommendationController.getHistory);

/**
 * @route   GET /api/recommend/symptoms
 * @desc    获取后端维护的标准中医症状列表（用于前端选择器的初始化）
 * @access  Public
 */
router.get('/symptoms', recommendationController.getSymptomsList);

/**
 * @route   GET /api/recommend/graph
 * @desc    获取交互式中医药知识图谱子图与实体检索结果（支持多维节点类型筛选）
 * @access  Public
 */
router.get('/graph', recommendationController.getKnowledgeGraph);

/**
 * @route   GET /api/recommend/graph/compare
 * @desc    双药材/双节点配伍对比（查找共同配伍经典方剂与协同属性）
 * @access  Public
 */
router.get('/graph/compare', recommendationController.compareKnowledgeGraphNodes);

/**
 * @route   GET /api/recommend/report-summary
 * @desc    汇总生成个人中医调养卷轴报告所需的方剂、药膳、穴位与安全禁忌数据
 * @access  Optional Private
 */
router.get('/report-summary', optionalProtect, recommendationController.getReportSummary);

module.exports = router;
