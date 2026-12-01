/**
 * 中医药核心常量定义 (Single Source of Truth)
 *
 * 统一维护体质分类枚举与常见慢病禁忌选项，避免在模型、服务、图谱与脚本中多处硬编码导致不一致。
 */

// 国家标准《中医体质分类与判定》九种基础体质（用于 60 题标准化问卷）
const STANDARD_CONSTITUTIONS = [
    '平和质',
    '气虚质',
    '阳虚质',
    '阴虚质',
    '痰湿质',
    '湿热质',
    '血瘀质',
    '气郁质',
    '特禀质'
];

// 系统支持的全量体质类型（包含方剂与用户档案中使用的"血虚质"）
const ALL_CONSTITUTIONS = [
    '平和质',
    '气虚质',
    '阳虚质',
    '阴虚质',
    '痰湿质',
    '湿热质',
    '血瘀质',
    '血虚质',
    '气郁质',
    '特禀质'
];

// 常见基础慢病禁忌标签
const CHRONIC_CONDITIONS = [
    '高血压',
    '心脏病',
    '糖尿病',
    '肝肾功能不全',
    '胃溃疡'
];

module.exports = {
    STANDARD_CONSTITUTIONS,
    ALL_CONSTITUTIONS,
    CHRONIC_CONDITIONS
};
