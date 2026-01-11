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

// 公开路由
router.get('/', getPosts);
router.get('/:id', getPostById);

// 需要认证的路由
router.post('/', protect, createPost);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);
router.post('/:id/replies', protect, addReply);
router.put('/:id/like', protect, toggleLike);
router.put('/:id/replies/:replyId/accept', protect, acceptReply);
router.delete('/:id/replies/:replyId', protect, deleteReply);
router.put('/:id/replies/:replyId/like', protect, toggleReplyLike);

module.exports = router;
