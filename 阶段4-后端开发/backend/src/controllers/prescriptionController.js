const Prescription = require('../models/Prescription');

/**
 * 获取所有方剂（带分页和筛选）
 * @route GET /api/prescriptions
 */
exports.getAllPrescriptions = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        let query = {};

        // 按分类筛选
        if (req.query.category) {
            query.category = { $regex: req.query.category, $options: 'i' };
        }

        // 按适宜体质筛选
        if (req.query.constitution) {
            query.targetConstitution = req.query.constitution;
        }

        // 搜索功能（按名称或拼音）
        if (req.query.search) {
            query.$or = [
                { name: { $regex: req.query.search, $options: 'i' } },
                { pinyin: { $regex: req.query.search, $options: 'i' } }
            ];
        }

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
 * 根据ID获取方剂详情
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
 * 按名称搜索方剂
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
 * 创建新方剂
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
 * 更新方剂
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
 * 删除方剂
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
