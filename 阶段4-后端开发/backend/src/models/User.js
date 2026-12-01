/**
 * 用户模型 (User Model)
 * 
 * 职责描述：
 * 该模型是系统的“核心身份档案”。
 * 它不仅负责基础的认证（账号密码、微信第三方登录），还承载了用户的“中医基因”——即体质属性。
 * 
 * 设计亮点：
 * 1. 【微信一体化】：支持 OpenID/UnionID 存储，采用 sparse 索引确保非微信用户场景。
 * 2. 【安全机制】：对密码字段设置 select: false，防止敏感信息在路由返回时泄露；内置哈希中间件。
 * 3. 【审计追踪】：内嵌 loginHistory 子文档，记录用户的登录设备、IP 及频率。
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ALL_CONSTITUTIONS } = require('../constants/tcm');

const userSchema = new mongoose.Schema({
    // 微信OpenID：针对当前小程序的唯一用户标识
    wechatOpenId: {
        type: String,
        unique: true,
        sparse: true  // 稀疏索引：允许其他注册方式的用户该字段为 null
    },
    // 微信UnionID：同主体下跨应用的唯一标识（如公众号、小程序、App 共享）
    wechatUnionId: {
        type: String,
        sparse: true
    },
    // 平台识别码：系统内的显示名称
    username: {
        type: String,
        required: [true, '请输入用户名'],
        unique: true,
        trim: true,
        minlength: [3, '用户名至少需要3个字符'],
        maxlength: [20, '用户名不能超过20个字符']
    },
    // 手机号：11位中国大陆手机号格式校验
    phone: {
        type: String,
        unique: true,
        sparse: true,
        match: [/^1[3-9]\d{9}$/, '请输入有效的手机号码']
    },
    // 电子邮箱：标准正则格式校验
    email: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, '请输入有效的电子邮箱地址']
    },
    // 登录密码：查询时默认隐藏 (select: false)，增强接口安全性
    password: {
        type: String,
        required: false, // 对第三方登录用户是非必填的
        minlength: [6, '密码至少需要6个字符'],
        select: false
    },
    // 【中医核心】：用户的体质倾向，这是推荐系统的检索因子
    constitution: {
        type: String,
        enum: ALL_CONSTITUTIONS,
        default: null
    },
    // 【安全风控档案】：人群禁忌与基础疾病标识，用于推荐前安全拦截
    healthProfile: {
        isPregnant: {
            type: Boolean,
            default: false
        },
        isLactating: {
            type: Boolean,
            default: false
        },
        allergies: [{
            type: String,
            trim: true
        }],
        chronicConditions: [{
            type: String,
            trim: true
        }]
    },
    // 权限控制标识：区分普通用户与平台管理员
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    // 个人展示资料
    profile: {
        gender: {
            type: String,
            enum: ['男', '女', '其他']
        },
        age: {
            type: Number,
            min: 1,
            max: 120
        },
        avatar: {
            type: String,
            default: '/avatars/default.jpg'
        }
    },
    // 用户的“收藏夹”：通过 ObjectId 数组实现与方剂表的虚拟关联
    favorites: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Prescription'
    }],
    // 时间戳：记录用户最后一次在线的时间
    lastLoginAt: {
        type: Date
    },
    // 【安全性记录】：登录足迹跟踪
    loginHistory: [{
        ip: String,
        userAgent: String,
        device: String,
        browser: String,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    // 自动记录文档的创建时间(createdAt)和更新时间(updatedAt)
    timestamps: true
});

/**
 * Mongoose Pre-save Hook: 
 * 在数据落盘前，检测密码是否变动，若是则自动执行 Bcrypt 哈希加密（10位盐值）。
 */
userSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

/**
 * 身份验证辅助方法: 
 * 对比输入的明文密码与数据库中的散列值。
 * @param {string} candidatePassword 明文密码
 * @returns {Promise<boolean>} 是否通过验证
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
