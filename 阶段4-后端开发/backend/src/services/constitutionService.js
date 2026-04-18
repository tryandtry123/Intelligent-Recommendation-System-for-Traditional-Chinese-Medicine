/**
 * =========================================================================
 *              中医体质辨识服务 (Constitution Assessment Service)
 * =========================================================================
 * 
 * 【模块职责】
 * 本模块实现了基于《中医体质分类与判定》国家标准的数字化方案。
 * 负责从问卷下发、答案解析、分数转化到最终体质判定的全流程逻辑。
 * 
 * 【核心算法】
 * 1. 【标准转换分】：
 *    转换分 = [(原始分 - 条目数) / (条目数 × 4)] × 100
 *    该公式将不同题目数量的量表缩放到 0-100 的标准值区间。
 * 2. 【多多维度判定模型】：
 *    - 平和质判定：需满足“平和质得分高”且“其他 8 种偏颇体质得分均低”。
 *    - 置信度计算：通过最高分与次高分的极差（Score Gap）动态计算判定准确率。
 */

const Question = require('../models/Question');
const User = require('../models/User');

class ConstitutionService {
    constructor() {
        /**
         * 九种体质类型及其对应标识
         * 涵盖从健康状态（平和）到各种病理倾向（气虚、阳虚等）
         */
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

        /**
         * 判定输出顺序，确保前端雷达图数据索引一致性
         */
        this.constitutionOrder = [
            '平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质',
            '湿热质', '血瘀质', '气郁质', '特禀质'
        ];
    }

    /**
     * 获取体质测评问卷
     * @returns {Promise<Array>} 包含题目文本及选项的数组
     */
    async getQuestionnaire() {
        const questions = await Question.find().sort({ id: 1 });

        if (!questions || questions.length === 0) return [];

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
     * 核心判定算法：评估问卷答案
     * 
     * 处理策略：
     * 1. 加权累加原始分。
     * 2. 执行标准转换分公式。
     * 3. 针对“平和质”执行反向抑制逻辑（偏颇体质高则平和质降低）。
     * 4. 计算判定置信度。
     * 
     * @param {Array} answers - [{questionId, answer}]
     * @param {String} userId - 用户ID（用于自动更新用户档案）
     */
    async evaluateQuestionnaire(answers, userId = null) {
        const questions = await Question.find();

        if (!answers || answers.length !== questions.length) {
            throw new Error(`问卷未完成 (已填: ${answers?.length || 0}/${questions.length})`);
        }

        // 1. 初始化统计容器
        const constitutionStats = {};
        this.constitutionOrder.forEach(c => {
            constitutionStats[c] = { rawScore: 0, questionCount: 0, totalWeight: 0 };
        });

        // 2. 遍历答案，执行加权求和
        answers.forEach(answer => {
            const question = questions.find(q => q.id === answer.questionId);
            if (!question) throw new Error(`无效题目ID: ${answer.questionId}`);

            const weight = question.weight || 1.0;
            const type = question.constitutionType;

            constitutionStats[type].rawScore += answer.answer * weight;
            constitutionStats[type].questionCount += 1;
            constitutionStats[type].totalWeight += weight;
        });

        // 3. 执行标准转换分计算 (0-100分制)
        const scores = {};
        this.constitutionOrder.forEach(c => {
            const stats = constitutionStats[c];
            if (stats.questionCount > 0) {
                const minPossible = stats.totalWeight * 1; 
                const maxPossible = stats.totalWeight * 5; 
                const range = maxPossible - minPossible;
                
                // 转换公式应用
                scores[c] = Math.round(((stats.rawScore - minPossible) / range) * 100);
            } else {
                scores[c] = 0;
            }
        });

        // 4. 平和质综合判定逻辑
        // 平和质不仅看自身得分，还需看其他“偏颇体质”是否足够低
        const otherScores = Object.entries(scores)
            .filter(([key]) => key !== '平和质')
            .map(([, value]) => value);

        const avgOtherScore = otherScores.reduce((a, b) => a + b, 0) / otherScores.length;
        const maxOtherScore = Math.max(...otherScores);

        if (scores['平和质'] >= 60 && avgOtherScore < 30 && maxOtherScore < 40) {
            // 典型平和质：加权提升
            scores['平和质'] = Math.min(100, scores['平和质'] + 20);
        } else if (avgOtherScore > 50 || maxOtherScore > 60) {
            // 存在明显病理体质：大幅扣除平和质分数
            scores['平和质'] = Math.max(0, scores['平和质'] - 30);
        }

        // 5. 确定主导体质类型
        let primaryConstitution = '';
        let maxScore = -1;

        Object.entries(scores).forEach(([constitution, score]) => {
            if (score > maxScore) {
                maxScore = score;
                primaryConstitution = constitution;
            }
        });

        // 6. 判定置信度计算 (基于分值梯度)
        const sortedScores = Object.values(scores).sort((a, b) => b - a);
        const scoreDiff = sortedScores[0] - sortedScores[1];
        
        let confidence;
        if (scoreDiff >= 30) confidence = Math.min(95, 70 + scoreDiff);
        else if (scoreDiff >= 15) confidence = 40 + scoreDiff * 2;
        else confidence = Math.max(10, scoreDiff * 3);

        // 7. 持久化至用户身份档案
        if (userId) {
            try {
                await User.findByIdAndUpdate(userId, { constitution: primaryConstitution });
            } catch (err) {
                console.error('[Constitution] 自动更新用户档案失败:', err);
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
     * 获取体质特征的医学描述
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
            '特禀质': '先天禀赋不足，易过敏，常见鼻炎、哮喘等过敏性疾病。'
        };

        return descriptions[constitution] || '暂无详细描述';
    }
}

module.exports = new ConstitutionService();
