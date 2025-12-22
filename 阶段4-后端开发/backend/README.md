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
│   ├── controllers/           # 控制器
│   │   ├── authController.js           # 认证逻辑
│   │   ├── herbController.js           # 药材逻辑
│   │   ├── prescriptionController.js   # 方剂逻辑
│   │   └── recommendationController.js # 推荐逻辑
│   ├── routes/                # 路由
│   │   ├── auth.js                     # 认证路由
│   │   ├── herbs.js                    # 药材路由
│   │   ├── prescriptions.js            # 方剂路由
│   │   ├── recommendations.js          # 推荐路由
│   │   └── constitutionQuestionnaire.js # 体质问卷路由
│   ├── middleware/            # 中间件
│   │   └── auth.js            # JWT 认证中间件
│   ├── services/              # 服务层
│   │   └── constitutionService.js # 体质评估服务
│   ├── knowledge-graph/       # 知识图谱与推荐引擎
│   │   ├── kgData.js          # KG 构建逻辑
│   │   ├── transE.js          # TransE 算法实现
│   │   ├── trainEmbedding.js  # 嵌入训练脚本
│   │   ├── recommendService.js # 嵌入推荐服务
│   │   └── symptomNormalizer.js # 症状归一化工具
│   ├── data/                  # 静态数据
│   │   ├── herbs.json         # 药材数据
│   │   └── prescriptions.json # 方剂数据
│   ├── seed.js                # 数据库种子脚本
│   └── server.js              # 服务器入口
├── .env                       # 环境变量（本地）
├── .env.example               # 环境变量示例
├── promoteAdmin.js            # 管理员权限提升脚本
└── package.json
```

## 🚀 启动步骤

### 1. 配置环境变量

复制 `.env.example` 为 `.env`，并根据需要修改：

```bash
cp .env.example .env
```

**重要配置项：**
- `MONGODB_URI`: MongoDB连接地址
- `JWT_SECRET`: JWT密钥（建议更改为复杂字符串）

### 2. 确保MongoDB已运行

确保本地或远程 MongoDB 服务已启动。

### 3. 安装依赖

```bash
npm install
```

### 4. 初始化数据与训练模型

如果是首次运行，需要导入初始数据并训练知识图谱模型：

```bash
# 导入种子数据到 MongoDB
node src/seed.js

# 训练知识图谱嵌入向量（生成 embeddings.json）
node src/knowledge-graph/trainEmbedding.js
```

### 5. 启动开发服务器

```bash
npm run dev
```

服务器将在 `http://localhost:5000` 启动。

## 📋 已完成功能

✅ **基础架构**：Express + MongoDB + JWT 认证系统  
✅ **核心模型**：用户、药材、方剂、推荐记录  
✅ **知识图谱**：基于 TransE 算法的知识嵌入推荐引擎  
✅ **体质评估**：完整的体质自测问卷系统及算法  
✅ **数据管理**：支持药材和方剂的 CRUD 操作及图片上传  
✅ **智能推荐**：结合体质与症状的向量空间相似度推荐  

## 🔜 下一步工作

1. 优化推荐算法的超参数以提升准确度
2. 增加更多中医典籍数据
3. 实现更完善的后台管理界面
4. 容器化部署 (Docker)

## 📝 注意事项

- 运行推荐功能前必须确保 `src/knowledge-graph/embeddings.json` 已生成。
- 生产环境请务必修改 `JWT_SECRET`。
- 图片上传默认保存在 `uploads/` 目录。
