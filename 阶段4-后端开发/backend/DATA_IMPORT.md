# 数据导入指南

## 📋 数据概览

已准备好的种子数据：
- **中药材**: 22种（覆盖补益、解表、清热、理气、其他类）
- **方剂**: 14首（覆盖补益、解表、清热、祛湿、理气类）

## 🗂️ 数据文件

- `src/data/herbs.json` - 22种中药材的完整数据
- `src/data/prescriptions.json` - 14首方剂的完整数据
- `src/seed.js` - 数据导入脚本

## 🚀 导入步骤

### 1. 确保MongoDB正在运行

**Windows用户：**
```bash
net start MongoDB
```

**检查MongoDB状态：**
```bash
mongosh
# 或使用 MongoDB Compass 可视化工具
```

### 2. 检查环境变量

确保 `.env` 文件中的MongoDB连接地址正确：
```
MONGODB_URI=mongodb://localhost:27017/tcm-recommendation-system
```

### 3. 运行数据导入

```bash
cd backend
npm run seed
```

**预期输出：**
```
MongoDB Connected
Clearing existing data...
Existing data cleared
Importing herbs...
✓ 22 herbs imported successfully
Linking prescriptions with herbs...
Importing prescriptions...
✓ 14 prescriptions imported successfully

✅ Data import completed successfully!
Total herbs: 22
Total prescriptions: 14
```

## 🔄 其他命令

### 清空所有数据
```bash
npm run seed:destroy
```

### 重新导入数据
```bash
npm run seed:destroy && npm run seed
```

## ✅ 验证数据

### 方式1：使用MongoDB Compass
1. 连接到 `mongodb://localhost:27017`
2. 选择数据库 `tcm-recommendation-system`
3. 查看集合 `herbs` 和 `prescriptions`

### 方式2：使用mongosh命令行
```bash
mongosh
use tcm-recommendation-system
db.herbs.countDocuments()     # 应该显示 22
db.prescriptions.countDocuments()  # 应该显示 14

# 查看某个中药材
db.herbs.findOne({name: "人参"})

# 查看某个方剂
db.prescriptions.findOne({name: "四君子汤"})
```

### 方式3：启动服务器后通过API查询（后续实现）
```bash
npm run dev
```

## 📊 数据特点

### 中药材数据包含：
- 基础信息（名称、拼音、别名）
- 中医属性（性味、归经）
- 功效与主治
- 用法用量与禁忌

### 方剂数据包含：
- 基础信息（名称、拼音、分类）
- 组成（包含中药材引用、用量、君臣佐使）
- 功效与主治症状列表
- 适用体质
- 出处、用法、注意事项

## 🔧 故障排除

### 问题1：MongoDB连接失败
- 确保MongoDB服务正在运行
- 检查 `.env` 中的连接字符串是否正确
- 检查MongoDB默认端口27017是否被占用

### 问题2：数据导入失败
- 确保JSON文件格式正确
- 检查模型定义是否匹配数据结构
- 查看错误日志获取详细信息

### 问题3：herb引用为null
- 这是正常的，因为某些方剂中的药材（如"生姜"、"大枣"）不在herb集合中
- 这不影响系统功能，只是herb字段为null，herbName仍然保存了药材名称

## 📝 注意事项

- 运行 `npm run seed` 会先清空现有数据，然后导入新数据
- 方剂的composition数组中会自动建立与herb的引用关系
- 如果herb集合中找不到对应的药材，herb字段会为null，但herbName仍会保存
- 建议在开发环境测试数据导入，确认无误后再用于生产环境

---

**创建时间**: 2025-11-29  
**数据版本**: v1.0
