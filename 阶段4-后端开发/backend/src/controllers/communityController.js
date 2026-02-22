const Post = require('../models/Post');

// 获取帖子列表（支持搜索和标签筛选）
exports.getPosts = async (req, res) => {
    try {
        const { tag, sort = 'newest', page = 1, limit = 10, search } = req.query;
        const query = {};

        // 标签筛选
        if (tag) query.tags = tag;

        // 搜索功能
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { content: { $regex: search, $options: 'i' } }
            ];
        }

        const sortOption = sort === 'popular' ? { views: -1 } : { createdAt: -1 };

        const posts = await Post.find(query)
            .populate('author', 'username profile')
            .sort(sortOption)
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Post.countDocuments(query);

        // 获取所有标签用于筛选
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

// 创建新帖子
exports.createPost = async (req, res) => {
    try {
        const { title, content, tags } = req.body;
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

// 获取帖子详情
exports.getPostById = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id)
            .populate('author', 'username profile')
            .populate('replies.author', 'username profile');

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        // 增加浏览量
        post.views += 1;
        await post.save();

        res.json(post);
    } catch (error) {
        res.status(500).json({ message: '获取帖子详情失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

// 回复帖子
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

        post.replies.push(newReply);
        await post.save();

        const updatedPost = await Post.findById(req.params.id)
            .populate('replies.author', 'username profile');

        const addedReply = updatedPost.replies[updatedPost.replies.length - 1];

        res.status(201).json(addedReply);
    } catch (error) {
        res.status(500).json({ message: '回复失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

// 点赞/取消点赞帖子
exports.toggleLike = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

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

// 采纳回答
exports.acceptReply = async (req, res) => {
    try {
        const { replyId } = req.params;
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        // 只有帖子作者可以采纳
        if (post.author.toString() !== req.user.id) {
            return res.status(403).json({ message: '只有帖子作者可以采纳回答' });
        }

        const reply = post.replies.id(replyId);
        if (!reply) {
            return res.status(404).json({ message: '回复不存在' });
        }

        // 取消之前的采纳
        post.replies.forEach(r => r.isAccepted = false);

        // 采纳当前回复
        reply.isAccepted = true;
        post.acceptedReply = replyId;

        await post.save();
        res.json({ message: '已采纳该回答', acceptedReplyId: replyId });
    } catch (error) {
        res.status(500).json({ message: '采纳失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

// 删除帖子
exports.deletePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: '帖子不存在' });
        }

        // 只有作者可以删除
        if (post.author.toString() !== req.user.id) {
            return res.status(403).json({ message: '只能删除自己的帖子' });
        }

        await Post.findByIdAndDelete(req.params.id);
        res.json({ message: '帖子已删除' });
    } catch (error) {
        res.status(500).json({ message: '删除失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

// 编辑帖子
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

// 删除回复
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

        // 只有回复作者可以删除
        if (reply.author.toString() !== req.user.id) {
            return res.status(403).json({ message: '只能删除自己的回复' });
        }

        post.replies.pull(replyId);
        await post.save();

        res.json({ message: '回复已删除' });
    } catch (error) {
        res.status(500).json({ message: '删除失败', ...(process.env.NODE_ENV !== 'production' && { error: error.message }) });
    }
};

// 点赞回复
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
