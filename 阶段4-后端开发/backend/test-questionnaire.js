/**
 * 体质问卷API测试脚本
 */

const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testQuestionnaireAPI() {
    console.log('🧪 开始测试体质问卷API...\n');

    try {
        // 测试1: 获取问卷
        console.log('📋 测试1: 获取问卷题目');
        const questionnaireResponse = await axios.get(`${API_BASE}/constitution-questionnaire`);

        if (questionnaireResponse.data.success) {
            console.log('✅ 成功获取问卷');
            console.log(`   题目数量: ${questionnaireResponse.data.data.totalQuestions}`);
            console.log(`   第一题: ${questionnaireResponse.data.data.questions[0].question}`);
        } else {
            console.log('❌ 获取问卷失败');
            return;
        }

        console.log('\n---\n');

        // 测试2: 评估问卷 - 阳虚质倾向
        console.log('🔬 测试2: 评估问卷 (阳虚质倾向)');
        const yangDeficiencyAnswers = [
            { questionId: 1, answer: 2 },  // 精力充沛 - 有时
            { questionId: 2, answer: 2 },  // 疲劳乏力 - 有时
            { questionId: 3, answer: 4 },  // 手脚冰凉 - 总是
            { questionId: 4, answer: 1 },  // 手脚心发热 - 从不
            { questionId: 5, answer: 2 },  // 身体沉重 - 有时
            { questionId: 6, answer: 1 },  // 面部出油 - 从不
            { questionId: 7, answer: 1 },  // 淤青色斑 - 从不
            { questionId: 8, answer: 2 },  // 情绪低落 - 有时
            { questionId: 9, answer: 1 },  // 过敏 - 从不
            { questionId: 10, answer: 2 }, // 消化功能 - 有时
            { questionId: 11, answer: 3 }, // 气短 - 经常
            { questionId: 12, answer: 4 }, // 怕冷 - 总是
            { questionId: 13, answer: 1 }, // 口干舌燥 - 从不
            { questionId: 14, answer: 2 }, // 胸闷痰多 - 有时
            { questionId: 15, answer: 1 }, // 口苦口臭 - 从不
            { questionId: 16, answer: 1 }, // 刺痛感 - 从不
            { questionId: 17, answer: 2 }, // 焦虑紧张 - 有时
            { questionId: 18, answer: 1 }, // 过敏性疾病 - 从不
            { questionId: 19, answer: 2 }, // 睡眠质量 - 有时
            { questionId: 20, answer: 2 }, // 大便 - 有时
            { questionId: 21, answer: 4 }, // 起夜 - 总是
            { questionId: 22, answer: 2 }, // 失眠 - 有时
            { questionId: 23, answer: 1 }, // 舌苔厚腻 - 从不
            { questionId: 24, answer: 1 }, // 小便深黄 - 从不
            { questionId: 25, answer: 1 }  // 季节性不适 - 从不
        ];

        const yangResult = await axios.post(`${API_BASE}/constitution-questionnaire/evaluate`, {
            answers: yangDeficiencyAnswers
        });

        if (yangResult.data.success) {
            console.log('✅ 评估成功');
            console.log(`   主要体质: ${yangResult.data.data.primaryConstitution}`);
            console.log(`   置信度: ${yangResult.data.data.confidence}%`);
            if (yangResult.data.data.secondaryConstitution) {
                console.log(`   次要体质: ${yangResult.data.data.secondaryConstitution}`);
            }
            console.log(`   描述: ${yangResult.data.data.description}`);
        } else {
            console.log('❌ 评估失败');
        }

        console.log('\n---\n');

        // 测试3: 评估问卷 - 气虚质倾向
        console.log('🔬 测试3: 评估问卷 (气虚质倾向)');
        const qiDeficiencyAnswers = [
            { questionId: 1, answer: 1 },  // 精力充沛 - 从不
            { questionId: 2, answer: 4 },  // 疲劳乏力 - 总是
            { questionId: 3, answer: 2 },  // 手脚冰凉 - 有时
            { questionId: 4, answer: 2 },  // 手脚心发热 - 有时
            { questionId: 5, answer: 2 },  // 身体沉重 - 有时
            { questionId: 6, answer: 1 },  // 面部出油 - 从不
            { questionId: 7, answer: 2 },  // 淤青色斑 - 有时
            { questionId: 8, answer: 3 },  // 情绪低落 - 经常
            { questionId: 9, answer: 1 },  // 过敏 - 从不
            { questionId: 10, answer: 1 }, // 消化功能 - 从不
            { questionId: 11, answer: 4 }, // 气短 - 总是
            { questionId: 12, answer: 2 }, // 怕冷 - 有时
            { questionId: 13, answer: 2 }, // 口干舌燥 - 有时
            { questionId: 14, answer: 2 }, // 胸闷痰多 - 有时
            { questionId: 15, answer: 1 }, // 口苦口臭 - 从不
            { questionId: 16, answer: 1 }, // 刺痛感 - 从不
            { questionId: 17, answer: 3 }, // 焦虑紧张 - 经常
            { questionId: 18, answer: 1 }, // 过敏性疾病 - 从不
            { questionId: 19, answer: 1 }, // 睡眠质量 - 从不
            { questionId: 20, answer: 4 }, // 大便 - 总是
            { questionId: 21, answer: 2 }, // 起夜 - 有时
            { questionId: 22, answer: 3 }, // 失眠 - 经常
            { questionId: 23, answer: 1 }, // 舌苔厚腻 - 从不
            { questionId: 24, answer: 1 }, // 小便深黄 - 从不
            { questionId: 25, answer: 1 }  // 季节性不适 - 从不
        ];

        const qiResult = await axios.post(`${API_BASE}/constitution-questionnaire/evaluate`, {
            answers: qiDeficiencyAnswers
        });

        if (qiResult.data.success) {
            console.log('✅ 评估成功');
            console.log(`   主要体质: ${qiResult.data.data.primaryConstitution}`);
            console.log(`   置信度: ${qiResult.data.data.confidence}%`);
            if (qiResult.data.data.secondaryConstitution) {
                console.log(`   次要体质: ${qiResult.data.data.secondaryConstitution}`);
            }
        } else {
            console.log('❌ 评估失败');
        }

        console.log('\n---\n');

        // 测试4: 验证旧的舌诊端点已删除
        console.log('🗑️  测试4: 验证舌诊API已删除');
        try {
            await axios.post(`${API_BASE}/tongue-analysis/upload`);
            console.log('❌ 舌诊API仍然存在 (应该已删除)');
        } catch (error) {
            if (error.response && error.response.status === 404) {
                console.log('✅ 舌诊API已成功删除');
            } else {
                console.log('⚠️  意外错误:', error.message);
            }
        }

        console.log('\n✅ 所有测试完成！\n');

    } catch (error) {
        console.error('\n❌ 测试失败:', error.message);
        if (error.response) {
            console.error('响应数据:', error.response.data);
        }
    }
}

// 运行测试
testQuestionnaireAPI();
