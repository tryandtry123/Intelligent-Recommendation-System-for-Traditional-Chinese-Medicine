/**
 * Community - 中医健康社区首页
 *
 * 功能说明：
 * - 展示社区帖子列表，支持分页、排序、搜索和标签筛选
 * - 未登录用户点击发布按钮时弹出登录提示弹窗
 * - 已登录用户可发布新帖子（标题 + 内容 + 标签）
 * - 帖子卡片展示作者信息、浏览量、点赞数、评论数、是否已解决等状态
 * - 点击帖子卡片跳转到帖子详情页
 *
 * 数据流：
 * 1. 页面加载时调用 fetchPosts 获取第一页帖子列表
 * 2. 切换排序方式（最新/热门）或标签筛选时重新调用 fetchPosts
 * 3. 搜索提交后设置 page=1 并重新拉取数据
 * 4. 点击发布按钮：根据是否登录显示登录提示弹窗或发帖弹窗
 * 5. 发帖成功后关闭弹窗、清空表单、刷新列表
 *
 * 依赖：
 * - communityAPI: 来自 ../services/api，封装了社区相关的所有后端接口
 * - useAuth: 来自 ../contexts/AuthContext，获取当前用户登录状态
 * - SkeletonPost: 来自 ../components/SkeletonCard，列表加载时的骨架屏占位组件
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { communityAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare, ThumbsUp, Eye, Plus, Search, X, CheckCircle } from 'lucide-react';
import { SkeletonPost } from '../components/SkeletonCard';

/**
 * 中医健康社区主页组件
 *
 * 状态说明：
 * - posts: 帖子列表数据
 * - loading: 接口请求中状态，控制骨架屏显示
 * - page / totalPages: 分页状态
 * - sort: 排序方式，'newest'（最新发布）或 'popular'（热门讨论）
 * - showCreateModal: 发帖弹窗展开状态
 * - showLoginPrompt: 登录提示弹窗展开状态
 * - newPost: 发帖表单数据（标题、内容、标签）
 * - searchQuery: 搜索关键字
 * - selectedTag: 当前选中的标签筛选
 * - allTags: 所有可用标签列表（由后端返回）
 */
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

    /**
     * 副作用：分页/排序/标签筛选变化时重新拉取列表
     * 不将 searchQuery 加入依赖，因为搜索是由 handleSearch 主动触发而非实时更新
     */
    useEffect(() => {
        fetchPosts();
    }, [page, sort, selectedTag]);

    /**
     * 获取帖子列表
     *
     * 调用接口：GET /api/community/posts
     * 查询参数：page, sort, tag（可选）, search（可选）
     * 返回数据：{ posts: [], totalPages: number, allTags: string[] }
     *
     * 错误处理：接口异常时仅在控制台打印，列表显示为空状态
     */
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

    /**
     * 搜索提交处理
     * 阻止表单默认提交行为，重置页码为 1，重新拉取数据
     */
    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchPosts();
    };

    /**
     * 标签点击处理（支持切换）
     *
     * @param {string} tag - 被点击的标签名
     * @param {Event} e - 原生事件对象，用于阻止事件冒泡
     *
     * 逻辑：点击已选中的标签则取消选择（清除筛选），否则应用该标签筛选
     */
    const handleTagClick = (tag, e) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedTag(tag === selectedTag ? '' : tag);
        setPage(1);
    };

    /**
     * 发布按钮点击处理（权限分流）
     *
     * 逻辑：
     * - 未登录：弹出"请先登录"提示弹窗
     * - 已登录：打开发帖弹窗
     */
    const handleCreateClick = () => {
        if (!isAuthenticated) {
            setShowLoginPrompt(true);
        } else {
            setShowCreateModal(true);
        }
    };

    /**
     * 提交新帖子
     *
     * @param {Event} e - 表单提交事件
     *
     * 流程：
     * 1. 将逗号分隔的标签字符串拆分为数组
     * 2. 调用 communityAPI.createPost 创建帖子
     * 3. 成功后关闭弹窗、清空表单、刷新列表
     * 4. 失败时弹出 alert 提示
     */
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
            {/* 页面标题区：标题 + 副标题 + 发布按钮 */}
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

            {/* 搜索栏 */}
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
                    {/* 有搜索词时显示清除按钮 */}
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

            {/* 热门标签筛选区 */}
            {/* 仅在 allTags 有数据时渲染，最多显示前 10 个标签 */}
            {allTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                    <span className="text-sm text-gray-500 py-1">热门标签:</span>
                    {allTags.slice(0, 10).map((tag, idx) => (
                        <button
                            key={idx}
                            onClick={(e) => handleTagClick(tag, e)}
                            className={`px-3 py-1 rounded-full text-sm transition font-medium ${
                                selectedTag === tag
                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            }`}
                        >
                            #{tag}
                        </button>
                    ))}
                    {/* 有选中标签时显示"清除筛选"按钮 */}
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

            {/* 排序方式切换：最新发布 / 热门讨论 */}
            <div className="flex gap-4 mb-6">
                <button
                    onClick={() => setSort('newest')}
                    className={`px-4 py-2 rounded-lg transition ${
                        sort === 'newest' ? 'bg-emerald-100 text-emerald-700 font-medium' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                >
                    最新发布
                </button>
                <button
                    onClick={() => setSort('popular')}
                    className={`px-4 py-2 rounded-lg transition ${
                        sort === 'popular' ? 'bg-emerald-100 text-emerald-700 font-medium' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                >
                    热门讨论
                </button>
            </div>

            {/* 帖子列表区 */}
            {loading ? (
                /* 加载中：显示 5 个骨架屏占位 */
                <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <SkeletonPost key={i} />
                    ))}
                </div>
            ) : posts.length === 0 ? (
                /* 空列表状态 */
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
                /* 帖子卡片列表 */
                <div className="space-y-4">
                    {posts.map(post => (
                        <Link
                            to={`/community/${post._id}`}
                            key={post._id}
                            className="block bg-white p-6 rounded-xl shadow-sm hover:shadow-lg transition-all border border-gray-100 border-l-4 border-l-transparent hover:border-l-emerald-500"
                        >
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    {/* 标题行：标题 + "已解决"徽章 */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <h3 className="text-xl font-semibold text-gray-800">{post.title}</h3>
                                        {post.acceptedReply && (
                                            <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                                <CheckCircle size={12} />
                                                已解决
                                            </span>
                                        )}
                                    </div>
                                    {/* 内容预览：最多显示两行，超出省略 */}
                                    <p className="text-gray-600 line-clamp-2 mb-4">{post.content}</p>
                                    {/* 底部信息栏：作者头像+昵称、发布日期、标签组 */}
                                    <div className="flex items-center gap-4 text-sm text-gray-500">
                                        <span className="flex items-center gap-1">
                                            {/* 头像：优先使用实际头像，否则使用 ui-avatars 生成首字母头像 */}
                                            <img
                                                src={
                                                    post.author?.profile?.avatar && post.author.profile.avatar !== '/avatars/default.jpg'
                                                        ? (post.author.profile.avatar.startsWith('/uploads/')
                                                            ? `http://localhost:5000${post.author.profile.avatar}`
                                                            : post.author.profile.avatar)
                                                        : `https://ui-avatars.com/api/?name=${post.author?.username || 'U'}`
                                                }
                                                alt="avatar"
                                                className="w-5 h-5 rounded-full"
                                            />
                                            {post.author?.username || '匿名用户'}
                                        </span>
                                        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                                        {/* 标签组：点击标签可进行筛选，同时阻止链接跳转 */}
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
                                {/* 右侧统计数据：浏览、点赞、评论数 */}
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

            {/* 分页控件：仅在总页数大于 1 时渲染 */}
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

            {/* 登录提示弹窗：未登录用户点击发布时显示 */}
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

            {/* 发布帖子弹窗：已登录用户点击发布时显示 */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-2xl">
                        <h2 className="text-2xl font-bold mb-6">发布新提问</h2>
                        <form onSubmit={handleCreatePost}>
                            {/* 标题输入框 */}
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
                            {/* 内容详情输入框 */}
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">内容详情</label>
                                <textarea
                                    required
                                    rows="6"
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                                    value={newPost.content}
                                    onChange={e => setNewPost({ ...newPost, content: e.target.value })}
                                    placeholder="详细描述您的问题或分享..."
                                />
                            </div>
                            {/* 标签输入框：逗号分隔 */}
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
                            {/* 底部操作按钮 */}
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
