const Question = require('../models/Question');
const User = require('../models/User');

class ConstitutionService {
    constructor() {
        // 九种体质类型及其对应标识
        this.constitutions = {
            '平和质': 'balanced',
            '气虚质': 'qi_deficiency',
            '阳虚质': 'yang_deficiency',
            '阴虚质': 'yin_deficiency',
            '痰湿质': 'phlegm_dampness',
            '湿热质': 'damp_heat',
            '血瘀质': 'blood_stasis',
            '气郁质': 'qi_stagnation',
            '特禀质': 'special_constitution'
        };

        // 定义固定的体质顺序，用于雷达图数据一致性
        this.constitutionOrder = [
            '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
            '湿热质', '血瘀质', '气郁质', '特禀质'
        ];
    }

    /**
     * 获取问卷题目（从数据库获取）
     * @returns {Promise<Array>} 问卷题目列表
     */
    async getQuestionnaire() {
        const questions = await Question.find().sort({ id: 1 });

        // 如果数据库没数据，回退到空数组（实际应先运行 seed）
        if (!questions || questions.length === 0) {
            return [];
        }

        return questions.map(q => ({
            id: q.id,
            question: q.question,
            options: q.options && q.options.length > 0 ? q.options : [
                { value: 1, label: '从不/很少' },
                { value: 2, label: '有时' },
                { value: 3, label: '经常' },
                { value: 4, label: '总是/非常符合' }
            ]
        }));
    }

    /**
     * 评估问卷答案，计算体质类型并持久化
     * 采用标准转换分公式：转换分 = [(原始分 - 条目数) / (条目数 × 4)] × 100
     * 
     * @param {Array} answers - 答案数组
     * @param {String} userId - 可选的用户ID，用于持久化结果
     * @returns {Promise<Object>} 评估结果
     */
    async evaluateQuestionnaire(answers, userId = null) {
        const questions = await Question.find();

        // 验证答案数量
        if (!answers || answers.length !== questions.length) {
            throw new Error(`请完成所有问题 (提交: ${answers?.length || 0}, 需求: ${questions.length})`);
        }

        // 按体质类型分组统计
        const constitutionStats = {};
        this.constitutionOrder.forEach(c => {
            constitutionStats[c] = { rawScore: 0, questionCount: 0, totalWeight: 0 };
        });

        // 计算各体质原始加权得分
        answers.forEach(answer => {
            const question = questions.find(q => q.id === answer.questionId);
            if (!question) {
                throw new Error(`无效的问题ID: ${answer.questionId}`);
            }

            // 验证答案值（5级量表：1-5）
            if (answer.answer < 1 || answer.answer > 5) {
                throw new Error(`问题 ${answer.questionId} 的答案必须在 1-5 之间`);
            }

            const constitutionType = question.constitutionType;
            const weight = question.weight || 1.0;

            constitutionStats[constitutionType].rawScore += answer.answer * weight;
            constitutionStats[constitutionType].questionCount += 1;
            constitutionStats[constitutionType].totalWeight += weight;
        });

        // 计算标准转换分（0-100分制）
        // 公式：转换分 = [(原始分 - 条目数) / (条目数 × 4)] × 100
        const scores = {};
        this.constitutionOrder.forEach(c => {
            const stats = constitutionStats[c];
            if (stats.questionCount > 0) {
                // 使用加权计算：考虑权重的转换分
                const minPossible = stats.totalWeight * 1;  // 最低可能分（全选1）
                const maxPossible = stats.totalWeight * 5;  // 最高可能分（全选5）
                const range = maxPossible - minPossible;

                // 标准化到0-100
                scores[c] = Math.round(((stats.rawScore - minPossible) / range) * 100);
            } else {
                scores[c] = 0;
            }
        });

        // 平和质特殊处理：正向计分（分数越高越好）
        // 其他偏颇体质：反向关系（偏颇体质分越低，平和质倾向越高）
        const otherScores = Object.entries(scores)
            .filter(([key]) => key !== '平和质')
            .map(([, value]) => value);

        const avgOtherScore = otherScores.reduce((a, b) => a + b, 0) / otherScores.length;
        const maxOtherScore = Math.max(...otherScores);

        // 综合判定平和质：自身得分高 + 其他体质得分低
        if (scores['平和质'] >= 60 && avgOtherScore < 30 && maxOtherScore < 40) {
            scores['平和质'] = Math.min(100, scores['平和质'] + 20);
        } else if (avgOtherScore > 50 || maxOtherScore > 60) {
            // 如果有明显偏颇体质，降低平和质分数
            scores['平和质'] = Math.max(0, scores['平和质'] - 30);
        }

        // 找出得分最高的体质
        let primaryConstitution = '';
        let maxScore = -1;

        Object.entries(scores).forEach(([constitution, score]) => {
            if (score > maxScore) {
                maxScore = score;
                primaryConstitution = constitution;
            }
        });

        // 计算置信度：基于最高分与次高分的差距
        const sortedScores = Object.values(scores).sort((a, b) => b - a);
        const scoreDiff = sortedScores[0] - sortedScores[1];

        // 置信度计算：差距越大越确信
        let confidence;
        if (scoreDiff >= 30) {
            confidence = Math.min(95, 70 + scoreDiff);
        } else if (scoreDiff >= 15) {
            confidence = 40 + scoreDiff * 2;
        } else {
            confidence = Math.max(10, scoreDiff * 3);
        }

        // 结果持久化
        if (userId) {
            try {
                await User.findByIdAndUpdate(userId, {
                    constitution: primaryConstitution
                });
                console.log(`用户 ${userId} 的体质已更新为: ${primaryConstitution}`);
            } catch (err) {
                console.error('更新用户体质失败:', err);
            }
        }

        return {
            primaryConstitution,
            confidence: Math.round(confidence),
            scores: Object.entries(scores)
                .map(([constitution, score]) => ({
                    constitution,
                    score: Math.round(score)
                }))
                .sort((a, b) => b.score - a.score),
            radarData: this.constitutionOrder.map(c => Math.round(scores[c])),
            radarIndicator: this.constitutionOrder.map(c => ({ name: c, max: 100 })),
            description: this.getConstitutionDescription(primaryConstitution)
        };
    }

    /**
     * 获取体质描述
     */
    getConstitutionDescription(constitution) {
        const descriptions = {
            '平和质': '体质平和，阴阳气血调和，形体适中，面色红润，精力充沛，适应能力强。',
            '气虚质': '气力不足，容易疲乏，稍有劳作即感气短，抵抗力较弱，易患感冒。',
            '阳虚质': '阳气不足，畏寒怕冷，手脚冰凉，喜欢温热饮食，精神不振。',
            '阴虚质': '阴液亏少，口干舌燥，手足心热，容易失眠，性情急躁。',
            '痰湿质': '体形肥胖，腹部肥满松软，面部皮肤油脂较多，多汗且黏，胸闷，痰多。',
            '湿热质': '面部和鼻尖总是油光发亮，易生痤疮，口苦口干，性情急躁易怒。',
            '血瘀质': '面色晦暗，容易出现瘀斑，口唇暗淡或紫，易健忘，性情急躁。',
            '气郁质': '情绪低落，容易紧张焦虑，多愁善感，胸胁胀满，易失眠健忘。',
            '特禀质': '先天禀赋不足，易过敏，对外界适应能力较差，常见鼻炎、哮喘等过敏性疾病。'
        };

        return descriptions[constitution] || '未知体质类型';
    }
}

module.exports = new ConstitutionService();
