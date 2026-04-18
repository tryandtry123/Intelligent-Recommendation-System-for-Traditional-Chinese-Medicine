/**
 * 社区交流控制器 (Community Controller)
 * 
 * 职责描述：
 * 管理系统的社交互动功能，类似中医知识互助论坛。
 * 支持帖子的 CRUD、评论回复、点赞互动以及问答模式下的“最佳答案采纳”逻辑。
 */
const Post = require('../models/Post');

/**
 * 获取帖子列表
 * 功能：支持按标签筛选、关键词搜索、以及“最新/最热”两种排序方式。
 * @route GET /api/community
 */
exports.getPosts = async (req, res) => {
    try {
        const { tag, sort = 'newest', page = 1, limit = 10, search } = req.query;
        const query = {};

        // 1. 标签筛选逻辑
        if (tag) query.tags = tag;

        // 2. 模糊搜索逻辑：同时匹配标题和内容
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { content: { $regex: search, $options: 'i' } }
            ];
        }

        // 3. 排序策略：最新发布 vs 最多浏览
        const sortOption = sort === 'popular' ? { views: -1 } : { createdAt: -1 };

        // 4. 执行聚合查询：关联作者资料，并进行分页切片
        const posts = await Post.find(query)
            .populate('author', 'username profile')
            .sort(sortOption)
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Post.countDocuments(query);

        // 5. 辅助功能：获取系统中现有的所有标签，供前端筛选器展示
        const allTags = await Post.distinct('tags');

        res.json({
            posts,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            allTags
        });
    } catch (error) {
        res.status(500).json({ message: '获取帖子失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 创建新帖子
 * @route POST /api/community
 */
exports.createPost = async (req, res) => {
    try {
        const { title, content, tags } = req.body;
        
        // 生成帖子实例，关联当前登录用户
        const newPost = new Post({
            title,
            content,
            tags,
            author: req.user.id
        });

        const savedPost = await newPost.save();
        await savedPost.populate('author', 'username profile');

        res.status(201).json(savedPost);
    } catch (error) {
        res.status(500).json({ message: '发布帖子失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 获取帖子详情
 * 功能：返回帖子正文及所有回复，并触发“浏览量 +1”的被动更新。
 * @route GET /api/community/:id
 */
exports.getPostById = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id)
            .populate('author', 'username profile')
            .populate('replies.author', 'username profile');

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        // 浏览量自增逻辑
        post.views += 1;
        await post.save();

        res.json(post);
    } catch (error) {
        res.status(500).json({ message: '获取帖子详情失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 对帖子发表回复
 * @route POST /api/community/:id/replies
 */
exports.addReply = async (req, res) => {
    try {
        const { content } = req.body;
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        const newReply = {
            content,
            author: req.user.id
        };

        // 将回复入队并保存
        post.replies.push(newReply);
        await post.save();

        // 重新查询以获取包含作者头像的新回复对象
        const updatedPost = await Post.findById(req.params.id)
            .populate('replies.author', 'username profile');

        const addedReply = updatedPost.replies[updatedPost.replies.length - 1];

        res.status(201).json(addedReply);
    } catch (error) {
        res.status(500).json({ message: '回复失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 点赞/取消点赞 (原子开关切换)
 * @route PUT /api/community/:id/like
 */
exports.toggleLike = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        // 逻辑：如果已点赞则移除，未点赞则添加
        const index = post.likes.indexOf(req.user.id);
        if (index === -1) {
            post.likes.push(req.user.id);
        } else {
            post.likes.splice(index, 1);
        }

        await post.save();
        res.json(post.likes);
    } catch (error) {
        res.status(500).json({ message: '操作失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 采纳最佳答案
 * 功能：帖子作者选定一个满意的回复，标记为“已解决”状态。
 * @route PUT /api/community/:id/replies/:replyId/accept
 */
exports.acceptReply = async (req, res) => {
    try {
        const { replyId } = req.params;
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        // 鉴权：只有提问者本人拥有采纳权
        if (post.author.toString() !== req.user.id) {
            return res.status(403).json({ message: '只有帖子作者可以采纳回答' });
        }

        const reply = post.replies.id(replyId);
        if (!reply) {
            return res.status(404).json({ message: '回复不存在' });
        }

        // 状态切换：先重置所有回复的采纳状态，再设置当前回复（保证一贴一个最佳答案）
        post.replies.forEach(r => r.isAccepted = false);
        reply.isAccepted = true;
        post.acceptedReply = replyId;

        await post.save();
        res.json({ message: '已采纳该回答', acceptedReplyId: replyId });
    } catch (error) {
        res.status(500).json({ message: '采纳失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 删除帖子 (及其关联的回复数据)
 * @route DELETE /api/community/:id
 */
exports.deletePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        // 审计：确保删除操作由资源所有者发起
        if (post.author.toString() !== req.user.id) {
            return res.status(403).json({ message: '只能删除自己的帖子' });
        }

        await Post.findByIdAndDelete(req.params.id);
        res.json({ message: '帖子已删除' });
    } catch (error) {
        res.status(500).json({ message: '删除失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 编辑帖子：允许修改标题、内容及分类标签
 * @route PUT /api/community/:id
 */
exports.updatePost = async (req, res) => {
    try {
        const { title, content, tags } = req.body;
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        if (post.author.toString() !== req.user.id) {
            return res.status(403).json({ message: '只能编辑自己的帖子' });
        }

        post.title = title || post.title;
        post.content = content || post.content;
        post.tags = tags || post.tags;

        await post.save();
        await post.populate('author', 'username profile');

        res.json(post);
    } catch (error) {
        res.status(500).json({ message: '编辑失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 删除回复（子文档操作）
 * @route DELETE /api/community/:id/replies/:replyId
 */
exports.deleteReply = async (req, res) => {
    try {
        const { replyId } = req.params;
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        const reply = post.replies.id(replyId);
        if (!reply) {
            return res.status(404).json({ message: '回复不存在' });
        }

        if (reply.author.toString() !== req.user.id) {
            return res.status(403).json({ message: '只能删除自己的回复' });
        }

        // 利用 Mongoose SubDocument 的 pull 方法从数组中移除元素
        post.replies.pull(replyId);
        await post.save();

        res.json({ message: '回复已删除' });
    } catch (error) {
        res.status(500).json({ message: '删除失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

/**
 * 回复的点赞切换
 * @route PUT /api/community/:id/replies/:replyId/like
 */
exports.toggleReplyLike = async (req, res) => {
    try {
        const { replyId } = req.params;
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        const reply = post.replies.id(replyId);
        if (!reply) {
            return res.status(404).json({ message: '回复不存在' });
        }

        const index = reply.likes.indexOf(req.user.id);
        if (index === -1) {
            reply.likes.push(req.user.id);
        } else {
            reply.likes.splice(index, 1);
        }

        await post.save();
        res.json(reply.likes);
    } catch (error) {
        res.status(500).json({ message: '操作失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};
