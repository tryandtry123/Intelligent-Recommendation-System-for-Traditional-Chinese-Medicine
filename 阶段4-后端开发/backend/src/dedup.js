const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'data', 'prescriptions.json');
const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

console.log(`原始方剂数量: ${data.length}`);

// 使用 Map 按名称去重，保留第一个出现的
const seen = new Map();
const unique = [];

for (const item of data) {
    if (!seen.has(item.name)) {
        seen.set(item.name, true);
        unique.push(item);
    } else {
        console.log(`移除重复: ${item.name}`);
    }
}

console.log(`去重后方剂数量: ${unique.length}`);

// 写回文件
fs.writeFileSync(filePath, JSON.stringify(unique, null, 4), 'utf-8');
console.log('已保存去重后的数据');
