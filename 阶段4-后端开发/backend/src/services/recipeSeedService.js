/**
 * 药膳数据幂等初始化服务
 *
 * 当 MongoDB 中尚无 recipes 集合数据时，自动从 src/data/recipes.json 导入一次，
 * 确保系统在不手动执行 seed 脚本的情况下也能直接提供数据库级查询能力。
 */
const fs = require('fs');
const path = require('path');
const Recipe = require('../models/Recipe');

let seedPromise = null;

const ensureRecipesSeeded = async () => {
    const count = await Recipe.estimatedDocumentCount();
    if (count > 0) {
        return;
    }

    if (!seedPromise) {
        seedPromise = (async () => {
            try {
                const recheck = await Recipe.estimatedDocumentCount();
                if (recheck > 0) return;

                const recipesPath = path.join(__dirname, '../data/recipes.json');
                const raw = fs.readFileSync(recipesPath, 'utf8');
                const recipesData = JSON.parse(raw);

                if (Array.isArray(recipesData) && recipesData.length > 0) {
                    await Recipe.insertMany(recipesData, { ordered: false }).catch((err) => {
                        // 忽略并发/重复键冲突（code 11000）
                        if (err.code !== 11000) {
                            throw err;
                        }
                    });
                    console.log(`[Recipe] 已自动初始化 ${recipesData.length} 道药膳数据到 MongoDB`);
                }
            } finally {
                seedPromise = null;
            }
        })();
    }

    await seedPromise;
};

module.exports = { ensureRecipesSeeded };
