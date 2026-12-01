/**
 * 智能体控制器 (Agent Controller)
 * 
 * 职责描述：
 * 作为前端对话界面与后端 AI 逻辑的“接线员”。
 * 负责接收用户的健康咨询消息，进行基础清洗后，调用智能体服务获取专业回复。
 */

const { processMessage } = require('../services/agentService');

/**
 * 处理智能体聊天请求
 * @route POST /api/agent/chat
 */
exports.chat = async (req, res) => {
    try {
        const { message, context } = req.body;

        // 1. 请求合法性校验
        if (!message || typeof message !== 'string') {
            return res.status(400).json({
                success: false,
                message: '请输入您的问题'
            });
        }

        // 2. 性能与安全保护：截断过长的聊天输入，防止注入风险或处理超时
        const trimmedMessage = message.trim().substring(0, 500);

        // 3. 上下文识别：支持游客与已登录用户（结合用户体质、禁忌档案与前端当前所在页面）
        const response = await processMessage(trimmedMessage, {
            user: req.user || null,
            context: context && typeof context === 'object' ? context : {}
        });

        res.status(200).json({
            success: true,
            data: response
        });
    } catch (error) {
        console.error('[AgentController] 处理异常:', error.message);
        res.status(500).json({
            success: false,
            message: '智能助手暂时无法回答，请稍后再试',
            // 开发环境下返回错误详情，方便调试
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};
