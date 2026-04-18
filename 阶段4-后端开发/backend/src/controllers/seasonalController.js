/**
 * 四季养生控制器 (Seasonal Controller)
 * 
 * 职责描述：
 * 实现中医“顺应天时”的养生理念。
 * 负责根据当前公历日期计算二十四节气，并从知识库中提取对应的生活起居、饮食调理建议。
 */
const { getSolarTerm } = require('../utils/dateUtils');
const solarTermsData = require('../data/solarTerms.json');

/**
 * 获取当前节气的养生建议
 * @route GET /api/seasonal/current
 */
exports.getCurrentSeasonalAdvice = (req, res) => {
    try {
        const today = new Date();
        // 核心逻辑：调用日期工具类，根据公历计算当前所属的二十四节气
        const solarTerm = getSolarTerm(today);

        res.json({
            date: today.toISOString().split('T')[0],
            solarTerm: solarTerm // 返回包含名称、释义、饮食建议的节气对象
        });
    } catch (error) {
        console.error('获取节气建议失败:', error);
        res.status(500).json({ message: '服务器内部错误' });
    }
};

/**
 * 获取全年度二十四节气百科
 * @route GET /api/seasonal/all
 */
exports.getAllSolarTerms = (req, res) => {
    try {
        // 直接返回完整的 JSON 静态资源
        res.json(solarTermsData);
    } catch (error) {
        console.error('获取所有节气失败:', error);
        res.status(500).json({ message: '服务器内部错误' });
    }
};
