/**
 * 中医科普知识控制器 (Knowledge Controller)
 * 处理知识文章的CRUD操作
 */
const Knowledge = require('../models/Knowledge');

/**
 * @desc    获取所有知识文章（支持分类筛选和分页）
 * @route   GET /api/knowledge
 * @access  Public
 */
const getArticles = async (req, res) => {
    try {
        const { category, page = 1, limit = 50, search } = req.query;

        // 构建查询条件
        let query = { isPublished: true };

        if (category && category !== 'all') {
            query.category = category;
        }

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { summary: { $regex: search, $options: 'i' } },
                { tags: { $in: [new RegExp(search, 'i')] } }
            ];
        }

        // 分页
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // 查询文章
        const articles = await Knowledge.find(query)
            .select('-content') // 列表不返回完整内容
            .sort({ sortOrder: -1, createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        // 总数
        const total = await Knowledge.countDocuments(query);

        res.json({
            success: true,
            data: articles,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('获取知识文章失败:', error);
        res.status(500).json({
            success: false,
            message: '获取知识文章失败'
        });
    }
};

/**
 * @desc    获取单篇文章详情
 * @route   GET /api/knowledge/:id
 * @access  Public
 */
const getArticleById = async (req, res) => {
    try {
        const article = await Knowledge.findById(req.params.id);

        if (!article) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }

        // 增加阅读次数
        article.viewCount += 1;
        await article.save();

        res.json({
            success: true,
            data: article
        });
    } catch (error) {
        console.error('获取文章详情失败:', error);
        res.status(500).json({
            success: false,
            message: '获取文章详情失败'
        });
    }
};

/**
 * @desc    获取所有分类
 * @route   GET /api/knowledge/categories
 * @access  Public
 */
const getCategories = async (req, res) => {
    try {
        const categories = await Knowledge.distinct('category');

        // 分类信息
        const categoryInfo = {
            '基础理论': { icon: '📖', description: '阴阳五行、气血津液等基础概念' },
            '诊断方法': { icon: '🔍', description: '舌诊、脉诊、面诊等诊断技巧' },
            '体质养生': { icon: '🧘', description: '九种体质辨识与调养方法' },
            '经络穴位': { icon: '📍', description: '常用穴位与经络养生' },
            '养生保健': { icon: '🌿', description: '四季养生与日常保健' },
            '其他': { icon: '📚', description: '其他中医知识' }
        };

        const result = categories.map(cat => ({
            name: cat,
            ...categoryInfo[cat] || { icon: '📚', description: '' }
        }));

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('获取分类失败:', error);
        res.status(500).json({
            success: false,
            message: '获取分类失败'
        });
    }
};

/**
 * @desc    获取热门文章
 * @route   GET /api/knowledge/popular
 * @access  Public
 */
const getPopularArticles = async (req, res) => {
    try {
        const { limit = 5 } = req.query;

        const articles = await Knowledge.find({ isPublished: true })
            .select('title summary imageUrl viewCount category')
            .sort({ viewCount: -1 })
            .limit(parseInt(limit));

        res.json({
            success: true,
            data: articles
        });
    } catch (error) {
        console.error('获取热门文章失败:', error);
        res.status(500).json({
            success: false,
            message: '获取热门文章失败'
        });
    }
};

module.exports = {
    getArticles,
    getArticleById,
    getCategories,
    getPopularArticles
};
