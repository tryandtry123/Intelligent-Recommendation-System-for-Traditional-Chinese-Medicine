/**
 * 收藏管理控制器 (Favorite Controller)
 * 
 * 职责描述：
 * 负责维护用户的“个人方剂库”。
 * 支持方剂的快速收藏与取消，以及个人收藏夹内容的深度聚合查询（包含方剂的成份、主治等详情）。
 */
const User = require('../models/User');

/**
 * 切换收藏状态 (添加/取消收藏开关)
 * 逻辑：根据当前 ID 是否在 favorites 数组中，动态选择 $pull (移除) 或 $addToSet (去重添加)。
 * @route PUT /api/favorites/:id
 */
exports.toggleFavorite = async (req, res) => {
    try {
        const userId = req.user.id;
        const prescriptionId = req.params.id;

        const user = await User.findById(userId);

        // 1. 状态判定：检查目标方剂 ID 是否已存在于收藏数组中
        const isFavorited = user.favorites.includes(prescriptionId);

        let updatedUser;
        if (isFavorited) {
            // [状态：已收藏] -> 执行“取消收藏”动作
            updatedUser = await User.findByIdAndUpdate(
                userId,
                { $pull: { favorites: prescriptionId } }, // 原子级从数组中删除
                { new: true }
            );
        } else {
            // [状态：未收藏] -> 执行“添加收藏”动作
            updatedUser = await User.findByIdAndUpdate(
                userId,
                { $addToSet: { favorites: prescriptionId } }, // 原子级添加，并确保 ID 唯一不重复
                { new: true }
            );
        }

        res.json({
            success: true,
            isFavorited: !isFavorited, // 返回切换后的最新状态
            favorites: updatedUser.favorites
        });
    } catch (error) {
        console.error('切换收藏状态失败:', error);
        res.status(500).json({
            success: false,
            message: '操作失败'
        });
    }
};

/**
 * 获取收藏列表 (含详细知识卡片)
 * 功能：不仅返回收藏的 ID，还通过 populate 关联出方剂的名称、功效、来源等详细中医数据。
 * @route GET /api/favorites
 */
exports.getFavorites = async (req, res) => {
    try {
        const userId = req.user.id;

        // 1. 级联查询：将 favorites 数组中的 ObjectId 转化为完整的方剂 JSON 对象
        const user = await User.findById(userId)
            .populate({
                path: 'favorites',
                // 精确选择前端展示所需的字段，避免返回过多冗余数据
                select: 'name category functions indications targetConstitution composition source'
            });

        res.json({
            success: true,
            count: user.favorites ? user.favorites.length : 0,
            data: user.favorites || []
        });
    } catch (error) {
        console.error('获取收藏列表失败:', error);
        res.status(500).json({
            success: false,
            message: '获取收藏列表失败'
        });
    }
};
