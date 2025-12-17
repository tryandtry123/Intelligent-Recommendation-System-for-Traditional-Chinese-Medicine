/**
 * 体质自测问卷服务
 * 基于中医九种体质分型理论设计问卷和评分算法
 */

class ConstitutionService {
    constructor() {
        // 九种体质类型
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

        // 问卷题目 - 每个问题关联到特定体质类型
        // 答案选项：1-从不/很少，2-有时，3-经常，4-总是/非常
        this.questions = [
            {
                id: 1,
                question: '您是否经常感到精力充沛，精神饱满？',
                constitutionType: '平和质',
                weight: 1.0
            },
            {
                id: 2,
                question: '您是否容易疲劳乏力，讲话声音低弱？',
                constitutionType: '气虚质',
                weight: 1.2
            },
            {
                id: 3,
                question: '您的手脚是否经常冰凉，特别怕冷？',
                constitutionType: '阳虚质',
                weight: 1.3
            },
            {
                id: 4,
                question: '您是否经常感到手心、脚心发热？',
                constitutionType: '阴虚质',
                weight: 1.2
            },
            {
                id: 5,
                question: '您是否感觉身体沉重，容易发胖？',
                constitutionType: '痰湿质',
                weight: 1.1
            },
            {
                id: 6,
                question: '您的面部是否容易出油，长痘痘？',
                constitutionType: '湿热质',
                weight: 1.0
            },
            {
                id: 7,
                question: '您的皮肤是否容易出现淤青或色斑？',
                constitutionType: '血瘀质',
                weight: 1.1
            },
            {
                id: 8,
                question: '您是否经常感到心情郁闷、情绪低落？',
                constitutionType: '气郁质',
                weight: 1.2
            },
            {
                id: 9,
                question: '您是否对某些食物、药物或花粉过敏？',
                constitutionType: '特禀质',
                weight: 1.3
            },
            {
                id: 10,
                question: '您的消化功能是否良好，食欲正常？',
                constitutionType: '平和质',
                weight: 0.9
            },
            {
                id: 11,
                question: '您是否容易气短，稍微活动就气喘？',
                constitutionType: '气虚质',
                weight: 1.3
            },
            {
                id: 12,
                question: '您是否特别怕冷，冬天需要穿很多衣服？',
                constitutionType: '阳虚质',
                weight: 1.2
            },
            {
                id: 13,
                question: '您是否经常口干舌燥，想喝水？',
                constitutionType: '阴虚质',
                weight: 1.3
            },
            {
                id: 14,
                question: '您是否经常感到胸闷，痰多？',
                constitutionType: '痰湿质',
                weight: 1.2
            },
            {
                id: 15,
                question: '您是否容易口苦、口臭？',
                constitutionType: '湿热质',
                weight: 1.2
            },
            {
                id: 16,
                question: '您是否有刺痛感，位置固定不移？',
                constitutionType: '血瘀质',
                weight: 1.2
            },
            {
                id: 17,
                question: '您是否容易焦虑、紧张或烦躁？',
                constitutionType: '气郁质',
                weight: 1.1
            },
            {
                id: 18,
                question: '您是否有鼻炎、哮喘等过敏性疾病？',
                constitutionType: '特禀质',
                weight: 1.2
            },
            {
                id: 19,
                question: '您的睡眠质量是否良好，不易失眠？',
                constitutionType: '平和质',
                weight: 1.0
            },
            {
                id: 20,
                question: '您的大便是否经常不成形或腹泻？',
                constitutionType: '气虚质',
                weight: 1.0
            },
            {
                id: 21,
                question: '您夜间是否经常需要起夜小便？',
                constitutionType: '阳虚质',
                weight: 1.0
            },
            {
                id: 22,
                question: '您是否经常失眠，入睡困难？',
                constitutionType: '阴虚质',
                weight: 1.1
            },
            {
                id: 23,
                question: '您的舌苔是否经常厚腻？',
                constitutionType: '痰湿质',
                weight: 1.3
            },
            {
                id: 24,
                question: '您的小便是否颜色深黄、气味重？',
                constitutionType: '湿热质',
                weight: 1.3
            },
            {
                id: 25,
                question: '您是否有明显的季节性不适（如春季或换季时）？',
                constitutionType: '特禀质',
                weight: 1.1
            }
        ];
    }

    /**
     * 获取问卷题目
     * @returns {Array} 问卷题目列表
     */
    getQuestionnaire() {
        return this.questions.map(q => ({
            id: q.id,
            question: q.question,
            options: [
                { value: 1, label: '从不/很少' },
                { value: 2, label: '有时' },
                { value: 3, label: '经常' },
                { value: 4, label: '总是/非常符合' }
            ]
        }));
    }

    /**
     * 评估问卷答案，计算体质类型
     * @param {Array} answers - 答案数组，格式：[{questionId: 1, answer: 3}, ...]
     * @returns {Object} 评估结果
     */
    evaluateQuestionnaire(answers) {
        // 验证答案数量
        if (!answers || answers.length !== this.questions.length) {
            throw new Error('请完成所有问题');
        }

        // 初始化各体质得分
        const scores = {};
        Object.keys(this.constitutions).forEach(constitution => {
            scores[constitution] = 0;
        });

        // 计算加权得分
        answers.forEach(answer => {
            const question = this.questions.find(q => q.id === answer.questionId);
            if (!question) {
                throw new Error(`无效的问题ID: ${answer.questionId}`);
            }

            // 验证答案值
            if (answer.answer < 1 || answer.answer > 4) {
                throw new Error(`问题 ${answer.questionId} 的答案必须在 1-4 之间`);
            }

            const constitutionType = question.constitutionType;
            const weight = question.weight;

            // 加权计算：答案值 × 权重
            scores[constitutionType] += answer.answer * weight;
        });

        // 对于平和质，采用特殊计算方式
        // 平和质的判定：其他体质得分都很低，说明没有明显偏颇
        const otherConstitutionScores = Object.entries(scores)
            .filter(([key]) => key !== '平和质')
            .map(([, value]) => value);

        const avgOtherScore = otherConstitutionScores.reduce((a, b) => a + b, 0) / otherConstitutionScores.length;
        const maxOtherScore = Math.max(...otherConstitutionScores);

        // 只有在其他体质得分都很低时，才认为是平和质
        // 条件1: 其他体质平均分 < 6 (每题平均2分以下)
        // 条件2: 其他体质最高分 < 8 (最高的体质也不明显)
        if (avgOtherScore < 6 && maxOtherScore < 8) {
            scores['平和质'] *= 2.0;  // 给予更大的加成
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

        // 计算置信度（基于得分差异）
        const sortedScores = Object.values(scores).sort((a, b) => b - a);
        const confidence = Math.min(
            100,
            Math.round((sortedScores[0] - sortedScores[1]) / sortedScores[0] * 100)
        );

        // 找出次要体质（得分第二高的）
        let secondaryConstitution = '';
        let secondMaxScore = 0;

        Object.entries(scores).forEach(([constitution, score]) => {
            if (constitution !== primaryConstitution && score > secondMaxScore) {
                secondMaxScore = score;
                secondaryConstitution = constitution;
            }
        });

        return {
            primaryConstitution,
            confidence,
            secondaryConstitution: secondMaxScore > maxScore * 0.7 ? secondaryConstitution : null,
            scores: Object.entries(scores)
                .map(([constitution, score]) => ({
                    constitution,
                    score: Math.round(score)
                }))
                .sort((a, b) => b.score - a.score),
            description: this.getConstitutionDescription(primaryConstitution)
        };
    }

    /**
     * 获取体质描述
     * @param {String} constitution - 体质类型
     * @returns {String} 体质描述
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
