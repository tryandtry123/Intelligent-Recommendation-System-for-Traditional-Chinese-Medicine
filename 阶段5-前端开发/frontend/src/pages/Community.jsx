import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { communityAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare, ThumbsUp, Eye, Plus, Search, X, CheckCircle } from 'lucide-react';
import { SkeletonPost } from '../components/SkeletonCard';


const Community = () => {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [sort, setSort] = useState('newest');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showLoginPrompt, setShowLoginPrompt] = useState(false);
    const [newPost, setNewPost] = useState({ title: '', content: '', tags: '' });
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTag, setSelectedTag] = useState('');
    const [allTags, setAllTags] = useState([]);

    useEffect(() => {
        fetchPosts();
    }, [page, sort, selectedTag]);

    const fetchPosts = async () => {
        try {
            setLoading(true);
            const params = { page, sort };
            if (selectedTag) params.tag = selectedTag;
            if (searchQuery) params.search = searchQuery;

            const res = await communityAPI.getPosts(params);
            setPosts(res.data.posts);
            setTotalPages(res.data.totalPages);
            setAllTags(res.data.allTags || []);
        } catch (error) {
            console.error('Failed to fetch posts:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchPosts();
    };

    const handleTagClick = (tag, e) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedTag(tag === selectedTag ? '' : tag);
        setPage(1);
    };

    const handleCreateClick = () => {
        if (!isAuthenticated) {
            setShowLoginPrompt(true);
        } else {
            setShowCreateModal(true);
        }
    };

    const handleCreatePost = async (e) => {
        e.preventDefault();
        try {
            const tagsArray = newPost.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
            await communityAPI.createPost({ ...newPost, tags: tagsArray });
            setShowCreateModal(false);
            setNewPost({ title: '', content: '', tags: '' });
            fetchPosts();
        } catch (error) {
            console.error('Failed to create post:', error);
            alert('发布失败，请重试');
        }
    };

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">中医社区</h1>
                    <p className="text-gray-600">交流养生心得，分享健康生活</p>
                </div>
                <button
                    onClick={handleCreateClick}
                    className="bg-emerald-600 text-white px-6 py-2 rounded-full hover:bg-emerald-700 transition flex items-center gap-2"
                >
                    <Plus size={20} />
                    发布提问
                </button>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="mb-6">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="搜索问题..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => { setSearchQuery(''); setPage(1); fetchPosts(); }}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            <X size={18} />
                        </button>
                    )}
                </div>
            </form>

            {/* Tags Filter */}
            {allTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                    <span className="text-sm text-gray-500 py-1">热门标签:</span>
                    {allTags.slice(0, 10).map((tag, idx) => (
                        <button
                            key={idx}
                            onClick={(e) => handleTagClick(tag, e)}
                            className={`px-3 py-1 rounded-full text-sm transition font-medium ${selectedTag === tag
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                }`}
                        >
                            #{tag}
                        </button>
                    ))}
                    {selectedTag && (
                        <button
                            onClick={() => setSelectedTag('')}
                            className="text-sm text-gray-500 hover:text-gray-700 underline"
                        >
                            清除筛选
                        </button>
                    )}
                </div>
            )}

            {/* Sort Filters */}
            <div className="flex gap-4 mb-6">
                <button
                    onClick={() => setSort('newest')}
                    className={`px-4 py-2 rounded-lg transition ${sort === 'newest' ? 'bg-emerald-100 text-emerald-700 font-medium' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    最新发布
                </button>
                <button
                    onClick={() => setSort('popular')}
                    className={`px-4 py-2 rounded-lg transition ${sort === 'popular' ? 'bg-emerald-100 text-emerald-700 font-medium' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    热门讨论
                </button>
            </div>

            {/* Posts List */}
            {loading ? (
                <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <SkeletonPost key={i} />
                    ))}
                </div>
            ) : posts.length === 0 ? (
                <div className="text-center py-20">
                    <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-gray-400 mb-2">
                        {searchQuery || selectedTag ? '没有找到相关帖子' : '还没有帖子'}
                    </h3>
                    <p className="text-gray-400">
                        {searchQuery || selectedTag ? '试试其他关键词或清除筛选' : '快来发布第一个问题吧！'}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {posts.map(post => (
                        <Link to={`/community/${post._id}`} key={post._id} className="block bg-white p-6 rounded-xl shadow-sm hover:shadow-lg transition-all border border-gray-100 border-l-4 border-l-transparent hover:border-l-emerald-500">
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <h3 className="text-xl font-semibold text-gray-800">{post.title}</h3>
                                        {post.acceptedReply && (
                                            <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                                <CheckCircle size={12} />
                                                已解决
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-gray-600 line-clamp-2 mb-4">{post.content}</p>
                                    <div className="flex items-center gap-4 text-sm text-gray-500">
                                        <span className="flex items-center gap-1">
                                            <img src={post.author?.profile?.avatar && post.author.profile.avatar !== '/avatars/default.jpg' ? (post.author.profile.avatar.startsWith('/uploads/') ? `http://localhost:5000${post.author.profile.avatar}` : post.author.profile.avatar) : `https://ui-avatars.com/api/?name=${post.author?.username || 'U'}`} alt="avatar" className="w-5 h-5 rounded-full" />
                                            {post.author?.username || '匿名用户'}
                                        </span>
                                        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                                        <div className="flex gap-2">
                                            {post.tags.map((tag, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={(e) => handleTagClick(tag, e)}
                                                    className="bg-emerald-50 px-2 py-0.5 rounded text-xs text-emerald-700 border border-emerald-100 hover:bg-emerald-100 font-medium"
                                                >
                                                    #{tag}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2 text-gray-400 ml-4">
                                    <div className="flex items-center gap-1">
                                        <Eye size={16} />
                                        <span className="text-sm">{post.views}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <ThumbsUp size={16} />
                                        <span className="text-sm">{post.likes.length}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <MessageSquare size={16} />
                                        <span className="text-sm">{post.replies?.length || 0}</span>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex justify-center mt-8 gap-2">
                    <button
                        disabled={page === 1}
                        onClick={() => setPage(p => p - 1)}
                        className="px-4 py-2 border rounded disabled:opacity-50"
                    >
                        上一页
                    </button>
                    <span className="px-4 py-2">第 {page} 页 / 共 {totalPages} 页</span>
                    <button
                        disabled={page === totalPages}
                        onClick={() => setPage(p => p + 1)}
                        className="px-4 py-2 border rounded disabled:opacity-50"
                    >
                        下一页
                    </button>
                </div>
            )}

            {/* Login Prompt Modal */}
            {showLoginPrompt && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md text-center">
                        <h2 className="text-xl font-bold mb-4">请先登录</h2>
                        <p className="text-gray-600 mb-6">登录后即可发布问题和参与讨论</p>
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

            {/* Create Post Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-2xl">
                        <h2 className="text-2xl font-bold mb-6">发布新提问</h2>
                        <form onSubmit={handleCreatePost}>
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">标题</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={newPost.title}
                                    onChange={e => setNewPost({ ...newPost, title: e.target.value })}
                                    placeholder="请输入简短清晰的标题"
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">内容详情</label>
                                <textarea
                                    required
                                    rows="6"
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={newPost.content}
                                    onChange={e => setNewPost({ ...newPost, content: e.target.value })}
                                    placeholder="详细描述您的问题或分享..."
                                ></textarea>
                            </div>
                            <div className="mb-6">
                                <label className="block text-gray-700 mb-2">标签 (用逗号分隔)</label>
                                <input
                                    type="text"
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={newPost.tags}
                                    onChange={e => setNewPost({ ...newPost, tags: e.target.value })}
                                    placeholder="例如：感冒, 食疗, 养生"
                                />
                            </div>
                            <div className="flex justify-end gap-4">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                                >
                                    取消
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
                                >
                                    发布
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Community;
