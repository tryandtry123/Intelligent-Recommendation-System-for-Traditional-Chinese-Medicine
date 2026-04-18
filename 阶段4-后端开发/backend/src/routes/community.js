/**
 * 社区交流路由模块 (Community Routes)
 * 
 * 功能描述：
 * 处理系统内的动态分享、互助问答及互动功能。
 */
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
    getPosts,
    createPost,
    getPostById,
    addReply,
    toggleLike,
    acceptReply,
    deletePost,
    updatePost,
    deleteReply,
    toggleReplyLike
} = require('../controllers/communityController');

// --- 公开访问接口 (无需登录) ---

/**
 * @route   GET /api/community
 * @desc    获取社区帖子列表（支持分页、筛选）
 */
router.get('/', getPosts);

/**
 * @route   GET /api/community/:id
 * @desc    获取特定帖子的详细内容及回复
 */
router.get('/:id', getPostById);


// --- 私有操作接口 (必须登录) ---

/**
 * @route   POST /api/community
 * @desc    发布新帖子/提问
 */
router.post('/', protect, createPost);

/**
 * @route   PUT /api/community/:id
 * @desc    编辑修改自己的帖子内容
 */
router.put('/:id', protect, updatePost);

/**
 * @route   DELETE /api/community/:id
 * @desc    删除自己的帖子
 */
router.delete('/:id', protect, deletePost);

/**
 * @route   POST /api/community/:id/replies
 * @desc    对帖子发表回复/回答
 */
router.post('/:id/replies', protect, addReply);

/**
 * @route   PUT /api/community/:id/like
 * @desc    点赞/取消点赞帖子
 */
router.put('/:id/like', protect, toggleLike);

/**
 * @route   PUT /api/community/:id/replies/:replyId/accept
 * @desc    采纳某个回复为最佳答案（针对求助帖）
 */
router.put('/:id/replies/:replyId/accept', protect, acceptReply);

/**
 * @route   DELETE /api/community/:id/replies/:replyId
 * @desc    删除自己的回复
 */
router.delete('/:id/replies/:replyId', protect, deleteReply);

/**
 * @route   PUT /api/community/:id/replies/:replyId/like
 * @desc    对回复进行点赞
 */
router.put('/:id/replies/:replyId/like', protect, toggleReplyLike);

module.exports = router;
