/**
 * 中药材控制器 (Herb Controller)
 * 
 * 职责描述：
 * 负责中药材知识库的数据查询。
 * 支持复杂的组合筛选条件，包括性味、归经以及基于正则的模糊搜索。
 */
const Herb = require('../models/Herb');

/**
 * 获取所有中药材 (带分页与组合筛选)
 * 功能：主数据列表接口，支持动态查询参数。
 * @route GET /api/herbs
 */
exports.getAllHerbs = async (req, res) => {
    try {
        // 分页参数初始化
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        // 1. 构建 MongoDB 查询对象
        let query = {};

        // 2. 逻辑1：按性味筛选 (如：寒、热、温、凉、平)
        if (req.query.nature) {
            query.nature = req.query.nature;
        }

        // 3. 逻辑2：按归经筛选 (如：足厥阴肝经、手太阴肺经)
        if (req.query.meridian) {
            query.meridian = req.query.meridian;
        }

        // 4. 逻辑3：复合搜索功能（支持中文名称及全拼/简拼正则表达式匹配）
        if (req.query.search) {
            query.$or = [
                { name: { $regex: req.query.search, $options: 'i' } },
                { pinyin: { $regex: req.query.search, $options: 'i' } }
            ];
        }

        // 5. 执行查询：链式调用 limit/skip 实现物理分页，按名称字典序排列
        const herbs = await Herb.find(query)
            .limit(limit)
            .skip(skip)
            .sort({ name: 1 });

        // 6. 统计总数：用于前端分页器展示总页数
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
 * 根据数据库 ID 获取单味药材的详尽资料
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
 * 快速搜索接口 (主要用于下拉联想/热搜)
 * 功能：限制返回前 10 条结果，提升搜索响应速度。
 * @route GET /api/herbs/search/:name
 */
exports.searchHerbByName = async (req, res) => {
    try {
        const herbs = await Herb.find({
            $or: [
                { name: { $regex: req.params.name, $options: 'i' } },
                { pinyin: { $regex: req.params.name, $options: 'i' } }
            ]
        }).limit(10); // 性能优化：搜索建议类接口只需返回少量头部数据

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
