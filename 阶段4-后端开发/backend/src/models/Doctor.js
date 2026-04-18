/**
 * 医生模型 (Doctor Model)
 * 
 * 职责描述：
 * 该模型是系统的“专业服务提供者”档案。
 * 存储通过平台审核的第三方中医专家资料，包括其资历、专长及实时在线状态。
 * 
 * 核心功能：
 * 1. 【资质标识】：通过 title (职称) 标记医师的层级（如主任医师）。
 * 2. 【服务定价】：consultationFee 实现差异化咨询收费（0为公益义诊）。
 * 3. 【信誉体系】：评分 (rating) 与接诊量 (consultationCount) 共同构成医生的搜索权重。
 * 4. 【实时调度】：isOnline 开关决定了医生是否出现在前端“立即咨询”的列表中。
 */
const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
    // 医师真实姓名
    name: {
        type: String,
        required: true,
        trim: true
    },
    // 专业技术职称枚举：反映医师的执业资深程度
    title: {
        type: String,
        required: true,
        enum: ['主任医师', '副主任医师', '主治医师', '住院医师', '中医师']
    },
    // 挂靠执业机构名称
    hospital: {
        type: String,
        required: true
    },
    // 执业科室 (默认：中医科)
    department: {
        type: String,
        default: '中医科'
    },
    // 擅长领域：如“不孕不育”、“心血管调理”
    specialties: [{
        type: String
    }],
    // 临床从业年限
    experience: {
        type: Number,
        default: 0
    },
    // 医师形象照 URL
    avatar: {
        type: String,
        default: ''
    },
    // 医师个人简介及学术成就
    introduction: {
        type: String,
        default: ''
    },
    // 单次咨询费用设定 (单位：元)
    consultationFee: {
        type: Number,
        default: 0
    },
    // 综合评价分数：结合用户评价动态计算
    rating: {
        type: Number,
        default: 5.0,
        min: 0,
        max: 5
    },
    // 累计接诊数：通过业务逻辑自动增长
    consultationCount: {
        type: Number,
        default: 0
    },
    // 【实时状态】：标记医师当前是否在岗
    isOnline: {
        type: Boolean,
        default: true
    },
    // 账号管理状态：active 可用，inactive 禁言/离职
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
}, {
    // 记录医师账号的入场及更新轨迹
    timestamps: true
});

/**
 * 索引优化：
 * 1. specialties: 加速按科室/擅长的精准过滤。
 * 2. rating: 默认按高分排行。
 * 3. 复合索引: 保证优先推荐处于 active 且 isOnline 的精英医师。
 */
doctorSchema.index({ specialties: 1 });
doctorSchema.index({ rating: -1 });
doctorSchema.index({ isOnline: 1, status: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
