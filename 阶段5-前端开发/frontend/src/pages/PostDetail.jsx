import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { communityAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare, ThumbsUp, ArrowLeft, Send, CheckCircle, Trash2, Edit2, X } from 'lucide-react';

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

    useEffect(() => {
        fetchPostDetail();
    }, [id]);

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

    const handleAcceptReply = async (replyId) => {
        try {
            await communityAPI.acceptReply(id, replyId);
            fetchPostDetail();
        } catch (error) {
            console.error('Failed to accept reply:', error);
            alert('操作失败');
        }
    };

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

    const handleEditPost = () => {
        setEditData({
            title: post.title,
            content: post.content,
            tags: post.tags.join(', ')
        });
        setShowEditModal(true);
    };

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

    const handleDeletePost = async () => {
        try {
            await communityAPI.deletePost(id);
            navigate('/community');
        } catch (error) {
            console.error('Failed to delete post:', error);
            alert('删除失败');
        }
    };

    const isAuthor = user && post?.author?._id === user.id;

    if (loading) return (
        <div className="flex justify-center items-center py-20">
            <div className="relative">
                <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-emerald-600"></div>
                <MessageSquare className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-500 w-5 h-5" />
            </div>
        </div>
    );
    if (!post) return (
        <div className="text-center py-20">
            <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-400 mb-2">帖子不存在</h3>
            <p className="text-gray-400">可能已被删除或链接有误</p>
        </div>
    );

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <button
                onClick={() => navigate('/community')}
                className="flex items-center text-gray-600 hover:text-emerald-600 mb-6 transition"
            >
                <ArrowLeft size={20} className="mr-1" />
                返回社区
            </button>

            {/* Main Post */}
            <div className="bg-white rounded-2xl shadow-sm p-8 mb-8 border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <img
                            src={post.author?.profile?.avatar && post.author.profile.avatar !== '/avatars/default.jpg' ? (post.author.profile.avatar.startsWith('/uploads/') ? `http://localhost:5000${post.author.profile.avatar}` : post.author.profile.avatar) : `https://ui-avatars.com/api/?name=${post.author?.username || 'U'}`}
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

                <div className="flex items-center gap-2 mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">{post.title}</h1>
                    {post.acceptedReply && (
                        <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                            <CheckCircle size={14} />
                            已解决
                        </span>
                    )}
                </div>
                <div className="prose max-w-none text-gray-700 mb-6 whitespace-pre-wrap">
                    {post.content}
                </div>

                <div className="flex gap-2 mb-6">
                    {post.tags.map((tag, idx) => (
                        <span key={idx} className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm">#{tag}</span>
                    ))}
                </div>

                <div className="flex items-center gap-6 pt-6 border-t border-gray-100">
                    <button
                        onClick={handleLike}
                        className={`flex items-center gap-2 transition ${post.likes.includes(user?.id) ? 'text-emerald-600' : 'text-gray-500 hover:text-emerald-600'}`}
                    >
                        <ThumbsUp size={20} className={post.likes.includes(user?.id) ? "fill-current" : ""} />
                        <span>{post.likes.length} 点赞</span>
                    </button>
                    <div className="flex items-center gap-2 text-gray-500">
                        <MessageSquare size={20} />
                        <span>{post.replies.length} 回复</span>
                    </div>
                </div>
            </div>

            {/* Reply Section */}
            <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 mb-6">全部回复 ({post.replies.length})</h3>

                <form onSubmit={handleReply} className="mb-8 relative">
                    <textarea
                        value={replyContent}
                        onChange={e => setReplyContent(e.target.value)}
                        placeholder={isAuthenticated ? "写下您的见解..." : "请登录后回复..."}
                        className="w-full p-4 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none bg-gray-50"
                        rows="3"
                    ></textarea>
                    <button
                        type="submit"
                        disabled={submitting || !replyContent.trim()}
                        className="absolute bottom-3 right-3 bg-emerald-600 text-white p-2 rounded-lg hover:bg-emerald-700 transition disabled:opacity-50"
                    >
                        <Send size={18} />
                    </button>
                </form>

                <div className="space-y-6">
                    {post.replies.map((reply) => (
                        <div
                            key={reply._id}
                            className={`flex gap-4 pb-6 border-b border-gray-100 last:border-0 last:pb-0 ${reply.isAccepted ? 'bg-green-50 -mx-4 px-4 py-4 rounded-xl border-2 border-green-200' : ''}`}
                        >
                            <img
                                src={reply.author?.profile?.avatar && reply.author.profile.avatar !== '/avatars/default.jpg' ? (reply.author.profile.avatar.startsWith('/uploads/') ? `http://localhost:5000${reply.author.profile.avatar}` : reply.author.profile.avatar) : `https://ui-avatars.com/api/?name=${reply.author?.username || 'U'}`}
                                alt="avatar"
                                className="w-10 h-10 rounded-full"
                            />
                            <div className="flex-1">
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
                                <p className="text-gray-700 whitespace-pre-wrap mb-3">{reply.content}</p>
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => handleReplyLike(reply._id)}
                                        className={`flex items-center gap-1 text-sm transition ${reply.likes?.includes(user?.id) ? 'text-emerald-600' : 'text-gray-400 hover:text-emerald-600'}`}
                                    >
                                        <ThumbsUp size={14} className={reply.likes?.includes(user?.id) ? "fill-current" : ""} />
                                        <span>{reply.likes?.length || 0}</span>
                                    </button>
                                    {isAuthor && !reply.isAccepted && !post.acceptedReply && (
                                        <button
                                            onClick={() => handleAcceptReply(reply._id)}
                                            className="flex items-center gap-1 text-sm text-gray-400 hover:text-green-600 transition"
                                        >
                                            <CheckCircle size={14} />
                                            <span>采纳</span>
                                        </button>
                                    )}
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
                    {post.replies.length === 0 && (
                        <div className="text-center text-gray-400 py-4">暂无回复，快来抢沙发吧！</div>
                    )}
                </div>
            </div>

            {/* Login Prompt Modal */}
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

            {/* Edit Post Modal */}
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
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={editData.content}
                                    onChange={e => setEditData({ ...editData, content: e.target.value })}
                                ></textarea>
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

            {/* Delete Confirm Modal */}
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
