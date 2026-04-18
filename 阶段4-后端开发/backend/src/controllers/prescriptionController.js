/**
 * 方剂管理控制器 (Prescription Controller)
 * 
 * 职责描述：
 * 负责中医核心知识库——方剂（Prescription）的数据管理。
 * 支持方剂的智能化检索（基于体质适配）以及管理员对经典名方的数字化录入与维护。
 */
const Prescription = require('../models/Prescription');

/**
 * 获取方剂列表 (带分页与智能筛选)
 * 功能：支持按分类、适配体质进行过滤，同时提供模糊搜索。
 * @route GET /api/prescriptions
 */
exports.getAllPrescriptions = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        // 1. 动态构建查询条件
        let query = {};

        // 逻辑：按功能分类筛选 (如：补益剂、发表剂)
        if (req.query.category) {
            query.category = { $regex: req.query.category, $options: 'i' };
        }

        // 核心逻辑：按推荐体质筛选 (如：气虚质专用方)
        if (req.query.constitution) {
            query.targetConstitution = req.query.constitution;
        }

        // 搜索逻辑：支持名称与拼音双索引
        if (req.query.search) {
            query.$or = [
                { name: { $regex: req.query.search, $options: 'i' } },
                { pinyin: { $regex: req.query.search, $options: 'i' } }
            ];
        }

        // 2. 执行查询：关联方剂组成中的中药材基础资料
        const prescriptions = await Prescription.find(query)
            .populate('composition.herb', 'name pinyin')
            .limit(limit)
            .skip(skip)
            .sort({ name: 1 });

        const total = await Prescription.countDocuments(query);

        res.status(200).json({
            success: true,
            count: prescriptions.length,
            total,
            pagination: {
                page,
                limit,
                pages: Math.ceil(total / limit)
            },
            data: prescriptions
        });
    } catch (error) {
        console.error('获取方剂列表失败:', error);
        res.status(500).json({
            success: false,
            message: '获取方剂列表失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 获取方剂详尽内容 (方组药性深入分析)
 * 功能：展示方剂的用法用量、主治功效，并详尽解析每味组成中药的性味归经。
 * @route GET /api/prescriptions/:id
 */
exports.getPrescriptionById = async (req, res) => {
    try {
        const prescription = await Prescription.findById(req.params.id)
            .populate('composition.herb', 'name pinyin nature flavor meridian');

        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: '未找到该方剂'
            });
        }

        res.status(200).json({
            success: true,
            data: prescription
        });
    } catch (error) {
        console.error('获取方剂详情失败:', error);
        res.status(500).json({
            success: false,
            message: '获取方剂详情失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 快速联想搜索接口
 * @route GET /api/prescriptions/search/:name
 */
exports.searchPrescriptionByName = async (req, res) => {
    try {
        const prescriptions = await Prescription.find({
            $or: [
                { name: { $regex: req.params.name, $options: 'i' } },
                { pinyin: { $regex: req.params.name, $options: 'i' } }
            ]
        })
            .populate('composition.herb', 'name pinyin')
            .limit(10);

        res.status(200).json({
            success: true,
            count: prescriptions.length,
            data: prescriptions
        });
    } catch (error) {
        console.error('搜索方剂失败:', error);
        res.status(500).json({
            success: false,
            message: '搜索方剂失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 录入经典名方 (管理员专用)
 * @route POST /api/prescriptions
 */
exports.createPrescription = async (req, res) => {
    try {
        const prescription = await Prescription.create(req.body);
        res.status(201).json({
            success: true,
            data: prescription
        });
    } catch (error) {
        console.error('创建方剂失败:', error);
        res.status(400).json({
            success: false,
            message: '创建方剂失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 修改现有方剂资料 (管理员专用)
 * @route PUT /api/prescriptions/:id
 */
exports.updatePrescription = async (req, res) => {
    try {
        const prescription = await Prescription.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: '未找到该方剂'
            });
        }

        res.status(200).json({
            success: true,
            data: prescription
        });
    } catch (error) {
        console.error('更新方剂失败:', error);
        res.status(400).json({
            success: false,
            message: '更新方剂失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 作废/删除方剂 (管理员专用)
 * @route DELETE /api/prescriptions/:id
 */
exports.deletePrescription = async (req, res) => {
    try {
        const prescription = await Prescription.findByIdAndDelete(req.params.id);

        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: '未找到该方剂'
            });
        }

        res.status(200).json({
            success: true,
            message: '方剂已成功删除'
        });
    } catch (error) {
        console.error('删除方剂失败:', error);
        res.status(500).json({
            success: false,
            message: '删除方剂失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};
