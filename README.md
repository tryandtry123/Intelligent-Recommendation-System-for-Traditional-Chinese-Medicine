# 传统中药智能推荐系统

基于现代信息技术的中医药健康管理平台，采用知识图谱和人工智能技术为用户提供个性化的中药方剂推荐服务。

## 📋 项目概述

### 研究背景
中医药作为中华民族的瑰宝，在现代健康管理中发挥着重要作用。本系统旨在通过现代信息技术促进中医药知识的普及与应用，帮助用户进行健康调理。

### 核心功能
- **智能推荐**：基于症状和体质类型智能推荐方剂
- **体质辨识**：通过标准化问卷评估用户体质类型
- **知识库查询**：中药材、方剂、药膳等数据检索
- **季节养生**：根据节气提供个性化养生建议
- **社区交流**：用户分享健康经验与问答互动

## 🛠️ 技术栈

### 前端技术
| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18.x | UI框架 |
| Vite | 5.x | 构建工具 |
| TailwindCSS | 3.x | 样式框架 |
| React Router | 6.x | 路由管理 |
| Axios | 1.x | HTTP客户端 |
| Framer Motion | 10.x | 动画库 |

### 后端技术
| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 16+ | 运行环境 |
| Express | 5.x | Web框架 |
| MongoDB | 4.4+ | 数据库 |
| Mongoose | 9.x | ODM框架 |
| JWT | 9.x | 身份认证 |
| bcryptjs | 2.x | 密码加密 |

### 算法技术
- **知识图谱**：基于TransE算法构建中医药知识表示
- **嵌入向量**：症状-方剂相似度计算
- **规则引擎**：中医体质辨识与适配规则

## 📁 项目结构

```
Intelligent-Recommendation-System-for-Traditional-Chinese-Medicine-main/
├── 阶段1-需求分析/          # 需求调研与分析文档
├── 阶段2-系统设计/          # 架构设计、数据库设计、API设计
├── 阶段3-数据准备/          # 中医药数据收集与处理
├── 阶段4-后端开发/          # Node.js后端服务
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/         # 数据库配置
│   │   │   ├── controllers/    # 业务逻辑控制器
│   │   │   ├── middleware/     # 中间件（认证、错误处理）
│   │   │   ├── models/         # 数据模型
│   │   │   ├── routes/         # API路由
│   │   │   ├── algorithms/     # 推荐算法
│   │   │   ├── knowledge-graph/# 知识图谱模块
│   │   │   └── utils/          # 工具函数
│   │   └── package.json
├── 阶段5-前端开发/          # React前端应用
│   ├── frontend/
│   │   ├── src/
│   │   │   ├── components/     # 可复用组件
│   │   │   ├── pages/          # 页面组件
│   │   │   ├── contexts/       # 状态管理
│   │   │   ├── services/       # API服务
│   │   │   └── assets/         # 静态资源
│   │   └── package.json
├── 阶段6-系统集成与测试/     # 测试用例与集成文档
├── 阶段7-系统部署/          # 部署指南
├── 开题报告.md              # 项目开题报告
├── 项目实施方案.md           # 完整开发计划
└── 项目任务清单.md           # 任务跟踪清单
```

## 🚀 快速开始

### 环境要求
- Node.js 16.x 或更高版本
- MongoDB 4.4 或更高版本
- npm 或 yarn 包管理器

### 后端配置

```bash
# 进入后端目录
cd 阶段4-后端开发/backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，设置数据库连接和JWT密钥

# 启动开发服务器
npm run dev

# 或在生产环境运行
npm start
```

### 前端配置

```bash
# 进入前端目录
cd 阶段5-前端开发/frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

### 环境变量配置

**后端 (.env)**
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/tcm_recommendation
JWT_SECRET=your_jwt_secret_key
NODE_ENV=development
```

**前端 (.env.development)**
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## 📚 API文档

### 认证模块
| 方法 | 路径 | 描述 |
|------|------|------|
| POST | /api/auth/register | 用户注册 |
| POST | /api/auth/login | 用户登录 |
| GET | /api/auth/profile | 获取用户信息 |

### 推荐模块
| 方法 | 路径 | 描述 |
|------|------|------|
| POST | /api/recommend | 生成方剂推荐 |
| GET | /api/recommend/history | 获取推荐历史 |

### 数据模块
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/herbs | 获取中药材列表 |
| GET | /api/prescriptions | 获取方剂列表 |
| GET | /api/recipes | 获取药膳食谱 |
| GET | /api/seasonal | 获取季节养生信息 |
| GET | /api/knowledge | 获取中医科普知识 |

### 社区模块
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/community | 获取帖子列表 |
| POST | /api/community | 发布帖子 |
| GET | /api/community/:id | 获取帖子详情 |

## 🎯 核心功能页面

| 页面 | 路径 | 功能描述 |
|------|------|----------|
| 首页 | / | 系统概览与快速入口 |
| 智能推荐 | /recommend | 症状录入与方剂推荐 |
| 算法演示 | /algorithm | 推荐算法展示 |
| 中药材 | /herbs | 中药材数据浏览 |
| 方剂 | /prescriptions | 方剂信息查询 |
| 药膳食疗 | /recipes | 食疗方案推荐 |
| 季节养生 | /seasonal | 节气养生建议 |
| 知识库 | /knowledge | 中医科普内容 |
| 社区 | /community | 用户交流问答 |
| 历史记录 | /history | 推荐历史查询 |
| 个人中心 | /profile | 用户信息管理 |

## 📊 数据库模型

### Users (用户)
```javascript
{
  username: String,
  email: String,
  password: String,      // 加密存储
  constitution: String,  // 体质类型
  createdAt: Date
}
```

### Herbs (中药材)
```javascript
{
  name: String,
  pinyin: String,
  properties: String,    // 性味
  meridians: [String],   // 归经
  functions: String,     // 功效
  indications: [String]  // 主治
}
```

### Prescriptions (方剂)
```javascript
{
  name: String,
  composition: [{ herb: ObjectId, dosage: String }],
  functions: String,
  indications: [String],
  source: String
}
```

### Recommendations (推荐记录)
```javascript
{
  userId: ObjectId,
  symptoms: [String],
  constitution: String,
  recommendations: [{ prescription: ObjectId, score: Number, reason: String }]
}
```

## 🔧 算法实现

### 推荐算法流程
1. **症状匹配**：计算用户症状与方剂主治的相似度
2. **体质适配**：根据体质类型筛选适合的方剂
3. **评分排序**：综合评分并返回Top-N推荐
4. **知识图谱增强**：利用TransE嵌入优化推荐质量

### 体质辨识
- 基于《中医体质分类与判定》标准
- 9种体质类型评估
- 个性化调理建议生成

## 📦 已安装的NPM包

### 前端依赖
- `react`, `react-dom` - React核心库
- `react-router-dom` - 路由管理
- `axios` - HTTP请求
- `tailwindcss` - 原子化CSS
- `framer-motion` - 动画效果
- `lucide-react` - 图标库
- `react-markdown` - Markdown渲染

### 后端依赖
- `express` - Web框架
- `mongoose` - MongoDB ODM
- `jsonwebtoken` - JWT认证
- `bcryptjs` - 密码加密
- `cors` - 跨域处理
- `dotenv` - 环境变量

## 🧪 测试

### 运行后端测试
```bash
cd 阶段4-后端开发/backend
npm test
```

### 前端代码检查
```bash
cd 阶段5-前端开发/frontend
npm run lint
```

## 📖 文档链接

| 文档 | 位置 | 描述 |
|------|------|------|
| 需求分析 | 阶段1-需求分析/ | 用户需求与功能规格 |
| 系统设计 | 阶段2-系统设计/ | 架构与数据库设计 |
| 开发指南 | 阶段4-后端开发/ | 后端开发文档 |
| 前端开发 | 阶段5-前端开发/ | 前端开发文档 |
| 测试用例 | 阶段6-系统集成与测试/ | 功能测试文档 |
| 部署指南 | 阶段7-系统部署/ | 部署步骤说明 |
| 实施方案 | 项目实施方案.md | 完整开发计划 |

## 🚀 部署

### 生产环境部署
1. 构建前端：`cd 阶段5-前端开发/frontend && npm run build`
2. 配置后端环境变量
3. 启动MongoDB数据库
4. 部署后端到服务器
5. 配置Nginx反向代理

### 推荐的云服务
- **前端**：Vercel、Netlify
- **后端**：Heroku、Railway、阿里云
- **数据库**：MongoDB Atlas

详细部署步骤请参考 [阶段7-系统部署/7.1-系统部署完整指南.md](./阶段7-系统部署/7.1-系统部署完整指南.md)

## 📈 项目进度

- [x] 需求分析完成
- [x] 系统设计完成
- [x] 数据准备完成
- [x] 后端开发完成
- [x] 前端开发完成
- [ ] 系统集成与测试
- [ ] 系统部署
- [ ] 论文撰写

## 👤 作者

**徐楚添** - 计算机科学与技术专业毕业设计

## 📚 参考资料

- [React官方文档](https://react.dev/)
- [Node.js官方文档](https://nodejs.org/)
- [MongoDB官方文档](https://www.mongodb.com/docs/)
- [Express官方文档](https://expressjs.com/)
- [中医体质分类与判定](http://www.zytj.org/)

## 📄 许可证

本项目仅用于学习和研究目的。

---

**最后更新**：2026年1月
