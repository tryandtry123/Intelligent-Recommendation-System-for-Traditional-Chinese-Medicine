/**
 * 中医科普知识控制器 (Knowledge Controller)
 * 
 * 职责描述：
 * 管理系统的“中医百科”内容。
 * 负责科普文章的分类检索、热度排行，以及根据阅读量进行的静态知识推荐。
 */
const Knowledge = require('../models/Knowledge');

/**
 * 获取知识文章列表
 * 功能：支持按分类筛选、关键词匹配、标签过滤，并实现了物理分页。
 * @route GET /api/knowledge
 */
const getArticles = async (req, res) => {
    try {
        const { category, page = 1, limit = 50, search } = req.query;

        // 1. 基础过滤：只显示已发布的文章
        let query = { isPublished: true };

        // 2. 选择性筛选：分类过滤
        if (category && category !== 'all') {
            query.category = category;
        }

        // 3. 搜索增强：支持标题、摘要、标签三位一体的模糊匹配
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { summary: { $regex: search, $options: 'i' } },
                { tags: { $in: [new RegExp(search, 'i')] } }
            ];
        }

        // 4. 分页偏移计算
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // 5. 执行查询：排除完整内容字段以节省列表请求带宽，按置顶权重和时间排序
        const articles = await Knowledge.find(query)
            .select('-content') 
            .sort({ sortOrder: -1, createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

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
 * 获取单篇文章详情 (及阅读计数)
 * @route GET /api/knowledge/:id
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

        // 逻辑：每被成功请求一次，文章阅读量被动增加 1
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
 * 获取全部分类 metadata
 * 功能：不仅返回分类名称，还附加了对应的图标和描述，用于前端“知识导航”组件。
 * @route GET /api/knowledge/categories
 */
const getCategories = async (req, res) => {
    try {
        // 利用聚合找出集合中出现过的所有分类
        const categories = await Knowledge.distinct('category');

        // 静态配置：为不同分类匹配更有中医特色的 UI 元素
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
 * 获取热门文章排行 (Top List)
 * @route GET /api/knowledge/popular
 */
const getPopularArticles = async (req, res) => {
    try {
        const { limit = 5 } = req.query;

        // 根据阅读量从高到低排序，获取头部数据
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
