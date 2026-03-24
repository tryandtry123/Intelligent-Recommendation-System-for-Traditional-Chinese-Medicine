/**
 * 智能体控制器 (Agent Controller)
 * 处理用户与中医药智能助手的对话请求
 */

const { processMessage } = require('../services/agentService');

/**
 * 处理智能体聊天请求
 * @route POST /api/agent/chat
 * @body { message: string }
 */
exports.chat = async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || typeof message !== 'string') {
            return res.status(400).json({
                success: false,
                message: '请输入您的问题'
            });
        }

        // 截断过长的输入
        const trimmedMessage = message.trim().substring(0, 500);

        // 获取用户ID（如果已登录）
        const userId = req.user?.id || null;

        // 调用智能体服务处理消息
        const response = await processMessage(trimmedMessage, userId);

        res.status(200).json({
            success: true,
            data: response
        });
    } catch (error) {
        console.error('[AgentController] 处理失败:', error.message);
        res.status(500).json({
            success: false,
            message: '智能助手暂时无法回答，请稍后再试',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};
