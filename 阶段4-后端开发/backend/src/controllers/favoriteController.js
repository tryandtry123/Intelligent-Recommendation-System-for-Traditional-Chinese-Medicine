/**
 * 收藏管理控制器 (Favorite Controller)
 * 负责方剂收藏的添加和取消
 */
const User = require('../models/User');

/**
 * 切换收藏状态 (添加/取消收藏)
 * @route PUT /api/favorites/:id
 */
exports.toggleFavorite = async (req, res) => {
    try {
        const userId = req.user.id;
        const prescriptionId = req.params.id;

        const user = await User.findById(userId);

        // 检查是否已收藏
        const isFavorited = user.favorites.includes(prescriptionId);

        let updatedUser;
        if (isFavorited) {
            // 取消收藏
            updatedUser = await User.findByIdAndUpdate(
                userId,
                { $pull: { favorites: prescriptionId } },
                { new: true }
            );
        } else {
            // 添加收藏
            updatedUser = await User.findByIdAndUpdate(
                userId,
                { $addToSet: { favorites: prescriptionId } },
                { new: true }
            );
        }

        res.json({
            success: true,
            isFavorited: !isFavorited,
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
 * 获取收藏列表（含方剂详情）
 * @route GET /api/favorites
 */
exports.getFavorites = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await User.findById(userId)
            .populate({
                path: 'favorites',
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
