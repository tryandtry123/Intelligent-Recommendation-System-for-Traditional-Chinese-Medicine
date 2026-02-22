const Herb = require('../models/Herb');

/**
 * 获取所有中药材（带分页和筛选）
 * @route GET /api/herbs
 */
exports.getAllHerbs = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        // 构建查询条件
        let query = {};

        // 按性味筛选
        if (req.query.nature) {
            query.nature = req.query.nature;
        }

        // 按归经筛选
        if (req.query.meridian) {
            query.meridian = req.query.meridian;
        }

        // 搜索功能（按名称或拼音）
        if (req.query.search) {
            query.$or = [
                { name: { $regex: req.query.search, $options: 'i' } },
                { pinyin: { $regex: req.query.search, $options: 'i' } }
            ];
        }

        const herbs = await Herb.find(query)
            .limit(limit)
            .skip(skip)
            .sort({ name: 1 });

        const total = await Herb.countDocuments(query);

        res.status(200).json({
            success: true,
            count: herbs.length,
            total,
            pagination: {
                page,
                limit,
                pages: Math.ceil(total / limit)
            },
            data: herbs
        });
    } catch (error) {
        console.error('获取中药材列表失败:', error);
        res.status(500).json({
            success: false,
            message: '获取中药材列表失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 根据ID获取中药材详情
 * @route GET /api/herbs/:id
 */
exports.getHerbById = async (req, res) => {
    try {
        const herb = await Herb.findById(req.params.id);

        if (!herb) {
            return res.status(404).json({
                success: false,
                message: '未找到该中药材'
            });
        }

        res.status(200).json({
            success: true,
            data: herb
        });
    } catch (error) {
        console.error('获取中药材详情失败:', error);
        res.status(500).json({
            success: false,
            message: '获取中药材详情失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 按名称搜索中药材
 * @route GET /api/herbs/search/:name
 */
exports.searchHerbByName = async (req, res) => {
    try {
        const herbs = await Herb.find({
            $or: [
                { name: { $regex: req.params.name, $options: 'i' } },
                { pinyin: { $regex: req.params.name, $options: 'i' } }
            ]
        }).limit(10);

        res.status(200).json({
            success: true,
            count: herbs.length,
            data: herbs
        });
    } catch (error) {
        console.error('搜索中药材失败:', error);
        res.status(500).json({
            success: false,
            message: '搜索中药材失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};
