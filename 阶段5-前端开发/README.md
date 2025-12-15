# 阶段5：前端开发 - 工作清单

## 📋 任务概览

**阶段时间**：第6-8周（14个工作日）  
**主要目标**：完成React前端应用开发，实现用户界面和交互功能

---

## ✅ 任务清单

### 第1周（第6周）：环境搭建与基础框架（5天）

#### 5.1 开发环境搭建（1天）
- [ ] 确认Node.js环境（与后端共用）
- [ ] 初始化React项目（create-react-app）
- [ ] 安装核心依赖
  - [ ] react-router-dom
  - [ ] axios
  - [ ] antd或material-ui
- [ ] 配置代理解决跨域
- [ ] 配置环境变量
- [ ] 验证前端服务可启动

#### 5.2 项目结构搭建（1天）
- [ ] 创建目录结构
  - [ ] components/
  - [ ] pages/
  - [ ] services/
  - [ ] context/
  - [ ] utils/
  - [ ] assets/
- [ ] 配置路由（React Router）
- [ ] 创建全局样式文件
- [ ] 配置ESLint和Prettier

#### 5.3 公共组件与布局（2天）
- [ ] 创建Layout组件（Header, Footer, Sidebar）
- [ ] 创建导航栏（Navbar）
- [ ] 创建Loading组件
- [ ] 创建通用Button、Card组件
- [ ] 实现响应式布局
- [ ] 测试布局在不同屏幕尺寸下的表现

#### 5.4 状态管理与API封装（1天）
- [ ] 创建AuthContext（用户认证状态）
- [ ] 封装Axios实例（services/api.js）
- [ ] 实现Token自动携带
- [ ] 实现请求/响应拦截器
- [ ] 创建API服务函数
  - [ ] authService.js
  - [ ] herbService.js
  - [ ] recommendService.js

---

### 第2周（第7周）：核心页面开发（5天）

#### 5.5 认证页面（1天）
- [ ] 登录页面（Login.jsx）
  - [ ] 表单设计（用户名/邮箱、密码）
  - [ ] 表单验证
  - [ ] 调用登录API
  - [ ] 保存Token
  - [ ] 登录成功跳转
- [ ] 注册页面（Register.jsx）
  - [ ] 表单设计
  - [ ] 密码确认
  - [ ] 调用注册API
  - [ ] 注册成功提示

#### 5.6 首页开发（1天）
- [ ] 首页布局设计（Home.jsx）
- [ ] 欢迎信息展示
- [ ] 快速入口卡片
  - [ ] 体质辨识入口
  - [ ] 智能推荐入口
  - [ ] 中药材查询入口
- [ ] 统计信息展示（可选）
- [ ] 首页动画效果

#### 5.7 体质辨识页面（1天）
- [ ] 体质问卷页面（Constitution.jsx）
- [ ] 9题问卷表单
  - [ ] 单选题组件
  - [ ] 进度指示器
  - [ ] 上一题/下一题按钮
- [ ] 计算体质类型
- [ ] 显示体质结果
  - [ ] 体质类型
  - [ ] 体质特征描述
  - [ ] 调理建议
- [ ] 保存体质到用户信息

#### 5.8 症状录入页面（1天）
- [ ] 症状选择页面（Symptoms.jsx）
- [ ] 症状分类展示
  - [ ] 全身症状
  - [ ] 消化系统
  - [ ] 呼吸系统
  - [ ] 其他症状
- [ ] 多选功能
- [ ] 搜索功能
- [ ] 已选症状展示
- [ ] 提交按钮（跳转到推荐页）

#### 5.9 推荐结果页面（1天）
- [ ] 推荐结果页面（Recommendations.jsx）
- [ ] 接收症状参数
- [ ] 调用推荐API
- [ ] 显示Loading状态
- [ ] 推荐方剂卡片
  - [ ] 方剂名称
  - [ ] 功效
  - [ ] 组成（药材列表）
  - [ ] 匹配度评分
  - [ ] 推荐理由
- [ ] 查看详情按钮
- [ ] 重新推荐按钮

---

### 第3周（第8周）：数据展示与优化（4天）

#### 5.10 中药材模块（1天）
- [ ] 中药材列表页面（HerbList.jsx）
  - [ ] 卡片/列表展示
  - [ ] 分页功能
  - [ ] 搜索框
  - [ ] 性味筛选
- [ ] 中药材详情页面（HerbDetail.jsx）
  - [ ] 完整信息展示
  - [ ] 图片展示
  - [ ] 返回按钮

#### 5.11 方剂模块（1天）
- [ ] 方剂列表页面（PrescriptionList.jsx）
  - [ ] 卡片展示
  - [ ] 分页
  - [ ] 搜索
- [ ] 方剂详情页面（PrescriptionDetail.jsx）
  - [ ] 方剂信息
  - [ ] 药材组成表格
  - [ ] 君臣佐使标注

#### 5.12 用户中心（0.5天）
- [ ] 个人中心页面（Profile.jsx）
  - [ ] 用户信息展示
  - [ ] 体质类型显示
  - [ ] 修改密码功能
- [ ] 推荐历史页面（History.jsx）
  - [ ] 历史记录列表
  - [ ] 查看历史详情

#### 5.13 UI/UX优化（1天）
- [ ] 中医药风格设计
  - [ ] 选择主题色（绿色/棕色系）
  - [ ] 统一组件样式
  - [ ] 添加中医药图标
- [ ] 交互动画
  - [ ] 页面过渡动画
  - [ ] 按钮hover效果
  - [ ] 加载动画
- [ ] 响应式优化
  - [ ] 适配不同屏幕尺寸
  - [ ] 移动端优化

#### 5.14 测试与调试（0.5天）
- [ ] 功能测试
  - [ ] 所有页面路由正常
  - [ ] 表单提交正常
  - [ ] API调用成功
- [ ] 浏览器兼容性测试
  - [ ] Chrome
  - [ ] Firefox
  - [ ] Edge
- [ ] 移动端测试
- [ ] 修复发现的Bug

---

## 📁 项目目录结构

```
frontend/
├── public/
│   ├── index.html
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.jsx
│   │   │   ├── Card.jsx
│   │   │   └── Loading.jsx
│   │   ├── layout/
│   │   │   ├── Header.jsx
│   │   │   ├── Footer.jsx
│   │   │   └── Layout.jsx
│   │   └── features/
│   │       ├── HerbCard.jsx
│   │       ├── PrescriptionCard.jsx
│   │       └── RecommendationCard.jsx
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Constitution.jsx
│   │   ├── Symptoms.jsx
│   │   ├── Recommendations.jsx
│   │   ├── HerbList.jsx
│   │   ├── HerbDetail.jsx
│   │   ├── PrescriptionList.jsx
│   │   ├── PrescriptionDetail.jsx
│   │   ├── Profile.jsx
│   │   └── History.jsx
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── herbService.js
│   │   ├── prescriptionService.js
│   │   └── recommendService.js
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── hooks/
│   │   ├── useAuth.js
│   │   └── useFetch.js
│   ├── utils/
│   │   ├── validators.js
│   │   └── constants.js
│   ├── assets/
│   │   ├── images/
│   │   └── styles/
│   │       └── global.css
│   ├── App.jsx
│   ├── App.css
│   └── index.js
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 📊 开发进度跟踪

| 模块 | 页面数 | 已完成 | 完成率 |
|-----|--------|--------|--------|
| 环境搭建 | - | 0% | 0% |
| 公共组件 | 5 | 0/5 | 0% |
| 认证页面 | 2 | 0/2 | 0% |
| 核心功能 | 4 | 0/4 | 0% |
| 数据展示 | 4 | 0/4 | 0% |
| 用户中心 | 2 | 0/2 | 0% |
| **总计** | **17** | **0/17** | **0%** |

---

## 🎯 里程碑检查点

### 第6周末检查
- [ ] 开发环境搭建完成
- [ ] 项目结构创建完成
- [ ] 公共组件和布局完成
- [ ] AuthContext实现完成
- [ ] API封装完成

### 第7周末检查
- [ ] 登录注册功能可用
- [ ] 首页完成
- [ ] 体质辨识流程完整
- [ ] 症状录入功能完成
- [ ] 推荐结果展示完成

### 第8周末检查
- [ ] 所有页面开发完成
- [ ] UI/UX优化完成
- [ ] 浏览器兼容性测试通过
- [ ] 移动端适配完成
- [ ] 所有功能测试通过

---

## 💡 开发要点

### React最佳实践
- 使用函数组件和Hooks
- 遵循组件单一职责原则
- 合理拆分组件
- 使用PropTypes进行类型检查
- 避免不必要的重渲染

### 状态管理
- 使用Context API管理全局状态
- 本地状态使用useState
- 副作用使用useEffect
- 自定义Hooks复用逻辑

### 性能优化
- 使用React.memo优化组件
- 使用useMemo和useCallback
- 路由懒加载
- 图片懒加载
- 代码分割

### UI/UX设计
- 中医药风格色调（绿色、棕色）
- 简洁直观的操作流程
- 友好的错误提示
- 流畅的页面过渡动画
- 响应式设计

---

## 🛠️ 推荐工具与资源

### UI组件库
- **Ant Design** - 企业级UI设计（推荐）
- **Material-UI** - Google Material Design
- **Chakra UI** - 简洁现代的组件库

### 图标库
- **Ant Design Icons**
- **Font Awesome**
- **Material Icons**

### CSS解决方案
- **CSS Modules** - 样式模块化
- **Styled Components** - CSS-in-JS方案
- **Tailwind CSS** - 工具类优先的CSS框架（可选）

### 开发工具
- **React Developer Tools** - Chrome扩展
- **Redux DevTools** - 状态调试（如果使用Redux）

---

## 📚 参考代码示例

### App.jsx路由配置
```jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import PrivateRoute from './components/PrivateRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="constitution" element={
              <PrivateRoute><Constitution /></PrivateRoute>
            } />
            // ... 其他路由
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}
```

### AuthContext示例
```jsx
import { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // 验证token并获取用户信息
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
```

---

## ⚠️ 注意事项

1. **环境变量**：API地址等配置使用环境变量
2. **Token管理**：安全存储和自动携带Token
3. **错误处理**：统一的错误提示机制
4. **加载状态**：所有异步操作显示Loading
5. **表单验证**：前端验证提升用户体验
6. **代码规范**：遵循ESLint规则
7. **Git提交**：定期提交代码

---

**最后更新**：2025年11月22日  
**负责人**：徐楚添  
**目标**：完成功能完整、用户体验优秀的前端应用
