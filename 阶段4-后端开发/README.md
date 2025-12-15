# 阶段4：后端开发 - 工作清单

## 📋 任务概览

**阶段时间**：第4-6周（14个工作日）  
**主要目标**：完成Node.js + Express + MongoDB后端系统开发

---

## ✅ 任务清单

### 第1周（第4周）：环境搭建与基础框架（5天）

#### 4.1 开发环境搭建（1天）
- [ ] 安装Node.js（16.x或以上）
- [ ] 安装MongoDB（本地或使用MongoDB Atlas）
- [ ] 安装MongoDB Compass（数据库GUI工具）
- [ ] 安装Postman或Thunder Client（API测试）
- [ ] 配置VS Code开发环境
  - [ ] 安装ESLint插件
  - [ ] 安装Prettier插件
  - [ ] 配置代码格式化
- [ ] 验证环境可用性

#### 4.2 项目初始化（1天）
- [ ] 创建后端项目目录
- [ ] 初始化npm项目（npm init）
- [ ] 安装核心依赖
  - [ ] express
  - [ ] mongoose
  - [ ] jsonwebtoken
  - [ ] bcryptjs
  - [ ] dotenv
  - [ ] cors
- [ ] 安装开发依赖
  - [ ] nodemon
  - [ ] eslint
- [ ] 创建项目目录结构
- [ ] 配置.gitignore
- [ ] 配置package.json脚本

#### 4.3 数据库连接（1天）
- [ ] 创建MongoDB数据库
- [ ] 编写数据库连接配置（config/db.js）
- [ ] 配置环境变量（.env）
- [ ] 测试数据库连接
- [ ] 编写数据库错误处理

#### 4.4 基础模型创建（2天）
- [ ] 创建User模型（models/User.js）
  - [ ] 定义Schema
  - [ ] 添加字段验证
  - [ ] 创建索引
- [ ] 创建Herb模型（models/Herb.js）
- [ ] 创建Prescription模型（models/Prescription.js）
- [ ] 创建Recommendation模型（models/Recommendation.js）
- [ ] 测试模型创建

---

### 第2周（第5周）：核心功能开发（5天）

#### 4.5 用户认证模块（2天）
- [ ] 创建认证路由（routes/auth.js）
- [ ] 创建认证控制器（controllers/authController.js）
- [ ] 实现用户注册功能
  - [ ] 参数验证
  - [ ] 密码加密（bcrypt）
  - [ ] 保存用户到数据库
- [ ] 实现用户登录功能
  - [ ] 验证用户名/邮箱
  - [ ] 验证密码
  - [ ] 生成JWT Token
- [ ] 创建JWT中间件（middleware/auth.js）
- [ ] 测试认证接口

#### 4.6 中药材管理模块（1天）
- [ ] 创建中药材路由（routes/herbs.js）
- [ ] 创建中药材控制器（controllers/herbController.js）
- [ ] 实现中药材CRUD功能
  - [ ] 获取列表（支持分页）
  - [ ] 获取详情
  - [ ] 添加中药材
  - [ ] 更新中药材
  - [ ] 删除中药材
- [ ] 实现搜索功能
- [ ] 测试接口

#### 4.7 方剂管理模块（1天）
- [ ] 创建方剂路由（routes/prescriptions.js）
- [ ] 创建方剂控制器（controllers/prescriptionController.js）
- [ ] 实现方剂CRUD功能
  - [ ] 获取列表（支持分页）
  - [ ] 获取详情（包含药材信息）
  - [ ] 添加方剂
  - [ ] 更新方剂
  - [ ] 删除方剂
- [ ] 测试接口

#### 4.8 推荐算法开发（1天）
- [ ] 创建推荐算法文件（algorithms/recommender.js）
- [ ] 实现症状匹配算法
  - [ ] 症状相似度计算
  - [ ] 方剂筛选
- [ ] 实现体质适配算法
- [ ] 实现评分排序
- [ ] 生成推荐理由
- [ ] 测试算法准确性

---

### 第3周（第6周）：功能完善与优化（4天）

#### 4.9 推荐模块开发（1天）
- [ ] 创建推荐路由（routes/recommendations.js）
- [ ] 创建推荐控制器（controllers/recommendationController.js）
- [ ] 实现生成推荐功能
  - [ ] 接收症状和体质
  - [ ] 调用推荐算法
  - [ ] 保存推荐记录
  - [ ] 返回推荐结果
- [ ] 实现推荐历史查询
- [ ] 测试推荐功能

#### 4.10 用户管理模块（0.5天）
- [ ] 创建用户路由（routes/users.js）
- [ ] 创建用户控制器（controllers/userController.js）
- [ ] 实现获取用户信息
- [ ] 实现更新用户信息
- [ ] 测试接口

#### 4.11 数据导入（0.5天）
- [ ] 编写数据导入脚本（scripts/seed.js）
- [ ] 导入中药材数据
- [ ] 导入方剂数据
- [ ] 验证数据完整性

#### 4.12 错误处理与日志（1天）
- [ ] 创建错误处理中间件（middleware/errorHandler.js）
- [ ] 统一错误响应格式
- [ ] 添加日志记录（可选）
- [ ] 处理404错误
- [ ] 处理验证错误

#### 4.13 API测试与优化（1天）
- [ ] 使用Postman测试所有接口
- [ ] 创建Postman测试集合
- [ ] 修复发现的Bug
- [ ] 优化查询性能
- [ ] 添加必要的索引
- [ ] 编写API测试文档

---

## 📁 项目目录结构

```
backend/
├── config/
│   ├── db.js              # 数据库配置
│   └── config.js          # 应用配置
├── models/
│   ├── User.js            # 用户模型
│   ├── Herb.js            # 中药材模型
│   ├── Prescription.js    # 方剂模型
│   └── Recommendation.js  # 推荐记录模型
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── herbController.js
│   ├── prescriptionController.js
│   └── recommendationController.js
├── routes/
│   ├── auth.js
│   ├── users.js
│   ├── herbs.js
│   ├── prescriptions.js
│   └── recommendations.js
├── middleware/
│   ├── auth.js            # JWT认证中间件
│   ├── errorHandler.js    # 错误处理中间件
│   └── validator.js       # 数据验证中间件
├── algorithms/
│   ├── recommender.js     # 推荐算法
│   └── constitution.js    # 体质分析算法
├── utils/
│   ├── logger.js          # 日志工具
│   └── helpers.js         # 辅助函数
├── scripts/
│   └── seed.js            # 数据导入脚本
├── data/
│   ├── herbs.json         # 中药材数据
│   └── prescriptions.json # 方剂数据
├── tests/                 # 测试文件（可选）
├── .env                   # 环境变量
├── .env.example           # 环境变量示例
├── .gitignore
├── server.js              # 入口文件
├── package.json
└── README.md
```

---

## 📊 开发进度跟踪

| 模块 | 文件数 | 已完成 | 完成率 |
|-----|--------|--------|--------|
| 环境搭建 | - | 0% | 0% |
| 数据模型 | 4 | 0/4 | 0% |
| 认证模块 | 3 | 0/3 | 0% |
| 中药材模块 | 2 | 0/2 | 0% |
| 方剂模块 | 2 | 0/2 | 0% |
| 推荐模块 | 3 | 0/3 | 0% |
| 用户模块 | 2 | 0/2 | 0% |
| 中间件 | 3 | 0/3 | 0% |
| 工具函数 | 2 | 0/2 | 0% |
| **总计** | **21** | **0/21** | **0%** |

---

## 🎯 里程碑检查点

### 第4周末检查
- [ ] 开发环境搭建完成
- [ ] 项目初始化完成
- [ ] 数据库连接成功
- [ ] 4个数据模型创建完成

### 第5周末检查
- [ ] 用户认证功能可用
- [ ] 中药材和方剂CRUD功能完成
- [ ] 推荐算法基本实现
- [ ] 所有核心接口开发完成

### 第6周末检查
- [ ] 推荐功能完整可用
- [ ] 数据成功导入
- [ ] 所有接口通过测试
- [ ] API文档完成
- [ ] 代码质量达标

---

## 💡 开发要点

### 代码规范
- 使用ESLint进行代码检查
- 遵循Airbnb JavaScript Style Guide
- 函数和变量使用驼峰命名
- 添加必要的注释

### 安全性
- 密码使用bcrypt加密，salt轮数10
- JWT Secret使用环境变量存储
- 敏感信息不提交到Git
- API接口进行权限验证

### 性能优化
- 数据库查询使用索引
- 分页查询避免一次返回过多数据
- 使用lean()减少Mongoose开销
- 必要时使用缓存

### 错误处理
- 统一的错误响应格式
- 详细的错误日志
- 友好的错误提示
- 区分开发和生产环境的错误信息

---

## 🛠️ 推荐工具与资源

### 开发工具
- **VS Code** - 代码编辑器
- **MongoDB Compass** - 数据库可视化工具
- **Postman** - API测试工具
- **Git** - 版本控制

### NPM包推荐
- **express-validator** - 请求参数验证
- **morgan** - HTTP请求日志
- **helmet** - 安全头设置
- **compression** - 响应压缩

### 学习资源
- Express官方文档
- Mongoose官方文档
- JWT官方网站
- Node.js最佳实践

---

## 📚 参考代码示例

### server.js入口文件
```javascript
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// 加载环境变量
dotenv.config();

// 连接数据库
connectDB();

const app = express();

// 中间件
app.use(cors());
app.use(express.json());

// 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/herbs', require('./routes/herbs'));
app.use('/api/prescriptions', require('./routes/prescriptions'));
app.use('/api/recommendations', require('./routes/recommendations'));

// 错误处理中间件
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### 环境变量示例（.env.example）
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/tcm_recommendation
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
NODE_ENV=development
```

---

## ⚠️ 注意事项

1. **环境变量安全**：不要将.env文件提交到Git
2. **数据验证**：前后端都要进行数据验证
3. **错误处理**：避免向前端暴露敏感错误信息
4. **性能测试**：定期测试接口响应时间
5. **代码备份**：定期提交代码到Git仓库
6. **文档同步**：代码变更时同步更新API文档

---

**最后更新**：2025年11月22日  
**负责人**：徐楚添  
**目标**：完成功能完整、安全可靠的后端API系统
