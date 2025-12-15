# 后端项目快速启动指南

## 📦 项目结构

```
backend/
├── src/
│   ├── config/
│   │   └── db.js              # 数据库连接配置
│   ├── models/
│   │   ├── User.js            # 用户模型
│   │   ├── Herb.js            # 中药材模型
│   │   ├── Prescription.js    # 方剂模型
│   │   └── Recommendation.js  # 推荐记录模型
│   ├── controllers/           # 控制器（待创建）
│   ├── routes/                # 路由（待创建）
│   ├── middleware/            # 中间件（待创建）
│   ├── utils/                 # 工具函数（待创建）
│   ├── data/                  # 初始数据（待创建）
│   └── server.js              # 服务器入口
├── .env.example               # 环境变量示例
└── package.json
```

## 🚀 启动步骤

### 1. 配置环境变量

复制 `.env.example` 为 `.env`，并根据需要修改：

```bash
cp .env.example .env
```

**重要配置项：**
- `MONGODB_URI`: MongoDB连接地址（需要先安装MongoDB）
- `JWT_SECRET`: JWT密钥（建议更改为复杂字符串）

### 2. 确保MongoDB已安装并运行

**Windows用户：**
```bash
# 启动MongoDB服务
net start MongoDB
```

**或使用MongoDB Compass可视化工具**

### 3. 安装依赖（已完成）

```bash
npm install
```

### 4. 启动开发服务器

```bash
npm run dev
```

服务器将在 `http://localhost:5000` 启动

### 5. 测试API

访问以下端点测试：
- `GET http://localhost:5000/` - 基本信息
- `GET http://localhost:5000/api/health` - 健康检查

## 📋 已完成功能

✅ 基础项目结构  
✅ Express服务器配置  
✅ MongoDB连接配置  
✅ 4个核心数据模型（User, Herb, Prescription, Recommendation）  
✅ CORS跨域支持  
✅ 环境变量管理

## 🔜 下一步工作

1. 创建数据导入脚本（将markdown数据转为JSON并导入数据库）
2. 实现用户认证相关API（注册、登录）
3. 实现中药材和方剂的CRUD接口
4. 实现推荐算法引擎
5. 添加JWT认证中间件

## 📝 注意事项

- 确保MongoDB服务正在运行
- 首次运行需要先导入种子数据
- `.env` 文件不会被git追踪（已在.gitignore中配置）
