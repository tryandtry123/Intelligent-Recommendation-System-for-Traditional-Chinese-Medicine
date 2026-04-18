/**
 * PostDetail - 社区帖子详情与互动页面
 *
 * 功能说明：
 * - 展示帖子的完整内容、作者信息、标签、点赞数
 * - 展示帖子的所有回复列表，含点赞、最佳答案采纳、删除功能
 * - 支持点赞/取消点赞（帖子级别和回复级别）
 * - 仅作者可见：编辑帖子、删除帖子、采纳回复为最佳答案
 * - 仅回复作者可见：删除自己的回复
 * - 未登录用户点击点赞/回复时弹出登录提示弹窗
 * - 回复功能：富文本评论输入 + 提交按钮
 *
 * 数据流：
 * 1. 组件挂载时调用 fetchPostDetail 获取帖子详情（含回复列表）
 * 2. 点击点赞 → 调用 communityAPI.toggleLike → 更新本地 likes 状态
 * 3. 点击回复 → 调用 communityAPI.addReply → 成功后清空输入框并刷新详情
 * 4. 点击"采纳" → 调用 communityAPI.acceptReply → 刷新详情
 * 5. 点击"编辑" → 填充表单弹窗 → 提交后调用 communityAPI.updatePost → 刷新
 * 6. 点击"删除帖子" → 二次确认 → 调用 communityAPI.deletePost → 跳转 /community
 * 7. 点击"删除回复" → 二次确认 → 调用 communityAPI.deleteReply → 刷新
 *
 * 依赖：
 * - communityAPI: 来自 ../services/api，封装了社区帖子的所有 CRUD 和互动接口
 * - useAuth: 来自 ../contexts/AuthContext，获取当前用户信息和 isAuthenticated
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { communityAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare, ThumbsUp, ArrowLeft, Send, CheckCircle, Trash2, Edit2, X } from 'lucide-react';

/**
 * 社区帖子详情页面组件
 *
 * 状态说明：
 * - post: 帖子详情对象（含 author、likes、replies 等嵌套数据）
 * - loading: 初始加载状态
 * - replyContent: 回复输入框内容
 * - submitting: 回复提交中状态（防止重复提交）
 * - showLoginPrompt: 登录提示弹窗展开状态
 * - showEditModal: 编辑帖子弹窗展开状态
 * - editData: 编辑表单数据（title、content、tags）
 * - showDeleteConfirm: 删除帖子二次确认弹窗展开状态
 *
 * 派生状态：
 * - isAuthor: 当前用户是否为帖子作者（决定是否显示编辑/删除/采纳按钮）
 */
const PostDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [replyContent, setReplyContent] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [showLoginPrompt, setShowLoginPrompt] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editData, setEditData] = useState({ title: '', content: '', tags: '' });
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    /**
     * 副作用：id 变化时重新获取帖子详情
     * 用于：从帖子列表页跳转回来或 URL 参数变化时刷新数据
     */
    useEffect(() => {
        fetchPostDetail();
    }, [id]);

    /**
     * 获取帖子详情（含完整回复列表）
     *
     * 调用接口：GET /api/community/{id}
     * 返回数据：{ success: true, data: Post }
     *
     * 错误处理：接口异常时帖子显示为空（触发空状态）
     */
    const fetchPostDetail = async () => {
        try {
            setLoading(true);
            const res = await communityAPI.getPostById(id);
            setPost(res.data);
        } catch (error) {
            console.error('Failed to fetch post detail:', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * 提交回复
     *
     * 权限校验：未登录用户弹出登录提示弹窗
     *
     * 调用接口：POST /api/community/{id}/replies
     * 请求体：replyContent（字符串）
     *
     * 成功后：清空输入框、刷新帖子详情（获取最新回复）
     */
    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyContent.trim()) return;

        if (!isAuthenticated) {
            setShowLoginPrompt(true);
            return;
        }

        try {
            setSubmitting(true);
            await communityAPI.addReply(id, replyContent);
            setReplyContent('');
            fetchPostDetail();
        } catch (error) {
            console.error('Failed to reply:', error);
            alert('回复失败，请重试');
        } finally {
            setSubmitting(false);
        }
    };

    /**
     * 点赞/取消点赞帖子
     *
     * 权限校验：未登录用户弹出登录提示弹窗
     *
     * 调用接口：POST /api/community/{id}/like
     * 返回数据：更新后的 likes 数组
     *
     * 特点：直接用返回的数组替换本地状态，无需再次获取整个帖子
     */
    const handleLike = async () => {
        if (!isAuthenticated) {
            setShowLoginPrompt(true);
            return;
        }
        try {
            const res = await communityAPI.toggleLike(id);
            setPost(prev => ({ ...prev, likes: res.data }));
        } catch (error) {
            console.error('Failed to like post:', error);
        }
    };

    /**
     * 点赞/取消点赞某条回复
     *
     * @param {string} replyId - 被点赞的回复 ID
     *
     * 调用接口：POST /api/community/{id}/replies/{replyId}/like
     * 注意：回复点赞后需要刷新整个帖子以获取最新点赞状态
     */
    const handleReplyLike = async (replyId) => {
        if (!isAuthenticated) {
            setShowLoginPrompt(true);
            return;
        }
        try {
            await communityAPI.toggleReplyLike(id, replyId);
            fetchPostDetail();
        } catch (error) {
            console.error('Failed to like reply:', error);
        }
    };

    /**
     * 采纳回复为最佳答案
     *
     * 限制条件：
     * - 仅帖子作者可操作
     * - 只能采纳一条（采纳新回复会自动取消之前的最佳答案）
     * - 已被采纳的回复不可再次操作
     *
     * 调用接口：POST /api/community/{id}/replies/{replyId}/accept
     */
    const handleAcceptReply = async (replyId) => {
        try {
            await communityAPI.acceptReply(id, replyId);
            fetchPostDetail();
        } catch (error) {
            console.error('Failed to accept reply:', error);
            alert('操作失败');
        }
    };

    /**
     * 删除单条回复
     *
     * 调用接口：DELETE /api/community/{id}/replies/{replyId}
     * 删除前有 window.confirm 二次确认，确认后不可撤销
     */
    const handleDeleteReply = async (replyId) => {
        if (!window.confirm('确定要删除这条回复吗？')) return;
        try {
            await communityAPI.deleteReply(id, replyId);
            fetchPostDetail();
        } catch (error) {
            console.error('Failed to delete reply:', error);
            alert('删除失败');
        }
    };

    /**
     * 打开编辑弹窗
     *
     * 预填充逻辑：将当前帖子的 title、content、tags 填入表单
     * tags 数组转逗号分隔字符串供输入框显示
     */
    const handleEditPost = () => {
        setEditData({
            title: post.title,
            content: post.content,
            tags: post.tags.join(', ')
        });
        setShowEditModal(true);
    };

    /**
     * 提交编辑后的帖子
     *
     * 调用接口：PUT /api/community/{id}
     * 请求体：{ title, content, tags: tagsArray }
     *
     * 成功后：关闭弹窗、刷新帖子详情
     */
    const handleUpdatePost = async (e) => {
        e.preventDefault();
        try {
            const tagsArray = editData.tags.split(',').map(t => t.trim()).filter(t => t);
            await communityAPI.updatePost(id, { ...editData, tags: tagsArray });
            setShowEditModal(false);
            fetchPostDetail();
        } catch (error) {
            console.error('Failed to update post:', error);
            alert('更新失败');
        }
    };

    /**
     * 删除整个帖子
     *
     * 调用接口：DELETE /api/community/{id}
     * 成功后：跳转回社区列表页 /community
     */
    const handleDeletePost = async () => {
        try {
            await communityAPI.deletePost(id);
            navigate('/community');
        } catch (error) {
            console.error('Failed to delete post:', error);
            alert('删除失败');
        }
    };

    /** 当前用户是否为帖子作者：控制编辑/删除/采纳按钮的显示 */
    const isAuthor = user && post?.author?._id === user.id;

    /** 加载中状态：居中旋转加载图标 */
    if (loading) return (
        <div className="flex justify-center items-center py-20">
            <div className="relative">
                <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-emerald-600"></div>
                <MessageSquare className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-500 w-5 h-5" />
            </div>
        </div>
    );

    /** 帖子不存在状态 */
    if (!post) return (
        <div className="text-center py-20">
            <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-400 mb-2">帖子不存在</h3>
            <p className="text-gray-400">可能已被删除或链接有误</p>
        </div>
    );

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            {/* 返回社区按钮 */}
            <button
                onClick={() => navigate('/community')}
                className="flex items-center text-gray-600 hover:text-emerald-600 mb-6 transition"
            >
                <ArrowLeft size={20} className="mr-1" />
                返回社区
            </button>

            {/* ================================================
             * 帖子主体区域
             * ================================================ */}
            <div className="bg-white rounded-2xl shadow-sm p-8 mb-8 border border-gray-100">
                {/* 作者信息 + 编辑/删除按钮（仅作者可见） */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <img
                            src={post.author?.profile?.avatar && post.author.profile.avatar !== '/avatars/default.jpg'
                                ? (post.author.profile.avatar.startsWith('/uploads/')
                                    ? `http://localhost:5000${post.author.profile.avatar}`
                                    : post.author.profile.avatar)
                                : `https://ui-avatars.com/api/?name=${post.author?.username || 'U'}`}
                            alt="avatar"
                            className="w-12 h-12 rounded-full"
                        />
                        <div>
                            <div className="font-semibold text-gray-800">{post.author?.username || '匿名用户'}</div>
                            <div className="text-sm text-gray-500">{new Date(post.createdAt).toLocaleString()}</div>
                        </div>
                    </div>
                    {isAuthor && (
                        <div className="flex gap-2">
                            <button
                                onClick={handleEditPost}
                                className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                title="编辑"
                            >
                                <Edit2 size={18} />
                            </button>
                            <button
                                onClick={() => setShowDeleteConfirm(true)}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="删除"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    )}
                </div>

                {/* 标题行：标题 + "已解决"徽章 */}
                <div className="flex items-center gap-2 mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">{post.title}</h1>
                    {post.acceptedReply && (
                        <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                            <CheckCircle size={14} />
                            已解决
                        </span>
                    )}
                </div>

                {/* 帖子正文内容：保留换行符 whitespace-pre-wrap */}
                <div className="prose max-w-none text-gray-700 mb-6 whitespace-pre-wrap">
                    {post.content}
                </div>

                {/* 标签组 */}
                <div className="flex gap-2 mb-6">
                    {post.tags.map((tag, idx) => (
                        <span key={idx} className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm">#{tag}</span>
                    ))}
                </div>

                {/* 底部互动栏：点赞数 + 回复数 */}
                <div className="flex items-center gap-6 pt-6 border-t border-gray-100">
                    <button
                        onClick={handleLike}
                        className={`flex items-center gap-2 transition ${
                            post.likes.includes(user?.id) ? 'text-emerald-600' : 'text-gray-500 hover:text-emerald-600'
                        }`}
                    >
                        <ThumbsUp size={20} className={post.likes.includes(user?.id) ? 'fill-current' : ''} />
                        <span>{post.likes.length} 点赞</span>
                    </button>
                    <div className="flex items-center gap-2 text-gray-500">
                        <MessageSquare size={20} />
                        <span>{post.replies.length} 回复</span>
                    </div>
                </div>
            </div>

            {/* ================================================
             * 回复列表区域
             * ================================================ */}
            <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 mb-6">
                    全部回复 ({post.replies.length})
                </h3>

                {/* 回复输入框 + 提交按钮 */}
                <form onSubmit={handleReply} className="mb-8 relative">
                    <textarea
                        value={replyContent}
                        onChange={e => setReplyContent(e.target.value)}
                        placeholder={isAuthenticated ? '写下您的见解...' : '请登录后回复...'}
                        disabled={!isAuthenticated}
                        className="w-full p-4 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none bg-gray-50"
                        rows="3"
                    />
                    <button
                        type="submit"
                        disabled={submitting || !replyContent.trim()}
                        className="absolute bottom-3 right-3 bg-emerald-600 text-white p-2 rounded-lg hover:bg-emerald-700 transition disabled:opacity-50"
                    >
                        <Send size={18} />
                    </button>
                </form>

                {/* 回复列表 */}
                <div className="space-y-6">
                    {post.replies.map((reply) => (
                        <div
                            key={reply._id}
                            /* 被采纳的回复高亮显示（绿色背景 + 边框） */
                            className={`flex gap-4 pb-6 border-b border-gray-100 last:border-0 last:pb-0 ${
                                reply.isAccepted ? 'bg-green-50 -mx-4 px-4 py-4 rounded-xl border-2 border-green-200' : ''
                            }`}
                        >
                            {/* 回复者头像 */}
                            <img
                                src={reply.author?.profile?.avatar && reply.author.profile.avatar !== '/avatars/default.jpg'
                                    ? (reply.author.profile.avatar.startsWith('/uploads/')
                                        ? `http://localhost:5000${reply.author.profile.avatar}`
                                        : reply.author.profile.avatar)
                                    : `https://ui-avatars.com/api/?name=${reply.author?.username || 'U'}`}
                                alt="avatar"
                                className="w-10 h-10 rounded-full"
                            />
                            <div className="flex-1">
                                {/* 回复者信息行：用户名 + 最佳答案标签 + 时间 */}
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-gray-800">{reply.author?.username || '匿名用户'}</span>
                                        {reply.isAccepted && (
                                            <span className="flex items-center gap-1 text-xs bg-green-600 text-white px-2 py-0.5 rounded-full">
                                                <CheckCircle size={12} />
                                                最佳答案
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-sm text-gray-400">{new Date(reply.createdAt).toLocaleString()}</span>
                                </div>

                                {/* 回复内容：保留换行 */}
                                <p className="text-gray-700 whitespace-pre-wrap mb-3">{reply.content}</p>

                                {/* 操作按钮行：点赞 + 采纳（仅作者）+ 删除（仅回复作者） */}
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => handleReplyLike(reply._id)}
                                        className={`flex items-center gap-1 text-sm transition ${
                                            reply.likes?.includes(user?.id) ? 'text-emerald-600' : 'text-gray-400 hover:text-emerald-600'
                                        }`}
                                    >
                                        <ThumbsUp size={14} className={reply.likes?.includes(user?.id) ? 'fill-current' : ''} />
                                        <span>{reply.likes?.length || 0}</span>
                                    </button>
                                    {/* 采纳按钮：仅帖子作者、未被采纳、无最佳答案时显示 */}
                                    {isAuthor && !reply.isAccepted && !post.acceptedReply && (
                                        <button
                                            onClick={() => handleAcceptReply(reply._id)}
                                            className="flex items-center gap-1 text-sm text-gray-400 hover:text-green-600 transition"
                                        >
                                            <CheckCircle size={14} />
                                            <span>采纳</span>
                                        </button>
                                    )}
                                    {/* 删除按钮：仅回复作者可见 */}
                                    {user?.id === reply.author?._id && (
                                        <button
                                            onClick={() => handleDeleteReply(reply._id)}
                                            className="flex items-center gap-1 text-sm text-gray-400 hover:text-red-600 transition"
                                        >
                                            <Trash2 size={14} />
                                            <span>删除</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* 无回复状态 */}
                    {post.replies.length === 0 && (
                        <div className="text-center text-gray-400 py-4">暂无回复，快来抢沙发吧！</div>
                    )}
                </div>
            </div>

            {/* ================================================
             * 登录提示弹窗
             * ================================================ */}
            {showLoginPrompt && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md text-center">
                        <h2 className="text-xl font-bold mb-4">请先登录</h2>
                        <p className="text-gray-600 mb-6">登录后即可参与互动</p>
                        <div className="flex justify-center gap-4">
                            <button
                                onClick={() => setShowLoginPrompt(false)}
                                className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                            >
                                取消
                            </button>
                            <button
                                onClick={() => navigate('/login')}
                                className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
                            >
                                去登录
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ================================================
             * 编辑帖子弹窗
             * ================================================ */}
            {showEditModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold">编辑帖子</h2>
                            <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleUpdatePost}>
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">标题</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={editData.title}
                                    onChange={e => setEditData({ ...editData, title: e.target.value })}
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">内容</label>
                                <textarea
                                    required
                                    rows="6"
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                                    value={editData.content}
                                    onChange={e => setEditData({ ...editData, content: e.target.value })}
                                />
                            </div>
                            <div className="mb-6">
                                <label className="block text-gray-700 mb-2">标签</label>
                                <input
                                    type="text"
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={editData.tags}
                                    onChange={e => setEditData({ ...editData, tags: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-4">
                                <button
                                    type="button"
                                    onClick={() => setShowEditModal(false)}
                                    className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                                >
                                    取消
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
                                >
                                    保存
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================================================
             * 删除帖子确认弹窗
             * ================================================ */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md text-center">
                        <h2 className="text-xl font-bold mb-4 text-red-600">确认删除</h2>
                        <p className="text-gray-600 mb-6">删除后无法恢复，确定要删除这篇帖子吗？</p>
                        <div className="flex justify-center gap-4">
                            <button
                                onClick={() => setShowDeleteConfirm(false)}
                                className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                            >
                                取消
                            </button>
                            <button
                                onClick={handleDeletePost}
                                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                            >
                                确认删除
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PostDetail;
