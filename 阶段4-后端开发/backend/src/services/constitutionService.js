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

        // 初始化各体质得分
        const scores = {};
        this.constitutionOrder.forEach(c => {
            scores[c] = 0;
        });

        // 计算加权得分
        answers.forEach(answer => {
            const question = questions.find(q => q.id === answer.questionId);
            if (!question) {
                throw new Error(`无效的问题ID: ${answer.questionId}`);
            }

            // 验证答案值
            if (answer.answer < 1 || answer.answer > 4) {
                throw new Error(`问题 ${answer.questionId} 的答案必须在 1-4 之间`);
            }

            const constitutionType = question.constitutionType;
            const weight = question.weight || 1.0;

            // 加权计算：答案值 × 权重
            scores[constitutionType] += answer.answer * weight;
        });

        // 对于平和质，采用特殊计算方式
        const otherConstitutionScores = Object.entries(scores)
            .filter(([key]) => key !== '平和质')
            .map(([, value]) => value);

        const avgOtherScore = otherConstitutionScores.reduce((a, b) => a + b, 0) / otherConstitutionScores.length;
        const maxOtherScore = Math.max(...otherConstitutionScores);

        // 判定逻辑：其他偏颇体质得分较低时，平和质加权
        if (avgOtherScore < 6 && maxOtherScore < 8) {
            scores['平和质'] *= 2.0;
        }

        // 找出得分最高的体质
        let primaryConstitution = '';
        let maxScore = 0;

        Object.entries(scores).forEach(([constitution, score]) => {
            if (score > maxScore) {
                maxScore = score;
                primaryConstitution = constitution;
            }
        });

        // 计算置信度
        const sortedValues = Object.values(scores).sort((a, b) => b - a);
        const confidence = Math.min(
            100,
            Math.round((sortedValues[0] - sortedValues[1]) / (sortedValues[0] || 1) * 100)
        );

        // 结果持久化：如果提供了 userId，则更新用户模型
        if (userId) {
            try {
                await User.findByIdAndUpdate(userId, {
                    constitution: primaryConstitution
                });
                console.log(`用户 ${userId} 的体质已更新为: ${primaryConstitution}`);
            } catch (err) {
                console.error('更新用户体质失败:', err);
                // 持久化失败不影响结果返回
            }
        }

        return {
            primaryConstitution,
            confidence,
            scores: Object.entries(scores)
                .map(([constitution, score]) => ({
                    constitution,
                    score: Math.round(score)
                }))
                .sort((a, b) => b.score - a.score),
            // 为前端 ECharts 雷达图提供固定顺序的数据
            radarData: this.constitutionOrder.map(c => Math.round(scores[c])),
            radarIndicator: this.constitutionOrder.map(c => ({ name: c, max: 40 })), // 假设最高分约40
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
