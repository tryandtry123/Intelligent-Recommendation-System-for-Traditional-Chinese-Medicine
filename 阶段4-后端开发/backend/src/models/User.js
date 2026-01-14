/**
 * 用户模型 (User Model)
 * 负责存储用户信息、认证凭据及体质评估结果
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    // 微信OpenID（微信登录用户的唯一标识）
    wechatOpenId: {
        type: String,
        unique: true,
        sparse: true  // 允许多个null值
    },
    // 微信UnionID（跨应用统一标识，可选）
    wechatUnionId: {
        type: String,
        sparse: true
    },
    // 用户名：唯一，长度3-20字符
    username: {
        type: String,
        required: [true, '请输入用户名'],
        unique: true,
        trim: true,
        minlength: [3, '用户名至少需要3个字符'],
        maxlength: [20, '用户名不能超过20个字符']
    },
    // 手机号：唯一，11位数字
    phone: {
        type: String,
        unique: true,
        sparse: true,  // 允许多个null值（兼容微信登录用户）
        match: [/^1[3-9]\d{9}$/, '请输入有效的手机号码']
    },
    // 电子邮箱：可选，唯一，格式校验
    email: {
        type: String,
        unique: true,
        sparse: true,  // 允许多个null值
        lowercase: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, '请输入有效的电子邮箱地址']
    },
    // 密码：加密存储，查询时默认不返回（微信登录用户可无密码）
    password: {
        type: String,
        required: false,  // 微信登录用户无需密码
        minlength: [6, '密码至少需要6个字符'],
        select: false
    },
    // 中医体质：枚举类型，默认为空
    constitution: {
        type: String,
        enum: ['平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质', '血瘀质', '气郁质', '特禀质'],
        default: null
    },
    // 角色：用户或管理员
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    // 个人资料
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
    // 收藏的方剂
    favorites: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Prescription'
    }],
    // 最后登录时间
    lastLoginAt: {
        type: Date
    },
    // 登录历史记录
    loginHistory: [{
        ip: String,
        userAgent: String,
        device: String,
        browser: String,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    // 创建时间
    createdAt: {
        type: Date,
        default: Date.now
    },
    // 更新时间
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    // 自动管理 createdAt 和 updatedAt
    timestamps: true
});

/**
 * 保存前的中间件：对密码进行哈希加密
 */
userSchema.pre('save', async function () {
    // 如果密码没有被修改，直接跳过
    if (!this.isModified('password')) {
        return;
    }

    // 生成盐值并加密
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

/**
 * 校验密码方法
 * @param {string} candidatePassword - 待校验的明文密码
 * @returns {Promise<boolean>} - 是否匹配
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
