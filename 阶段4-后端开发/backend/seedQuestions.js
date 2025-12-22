const mongoose = require('mongoose');
const Question = require('./src/models/Question');
require('dotenv').config();

const questions = [
    {
        id: 1,
        question: '您是否经常感到精力充沛，精神饱满？',
        constitutionType: '平和质',
        weight: 1.0,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 2,
        question: '您是否容易疲劳乏力，讲话声音低弱？',
        constitutionType: '气虚质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 3,
        question: '您的手脚是否经常冰凉，特别怕冷？',
        constitutionType: '阳虚质',
        weight: 1.3,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 4,
        question: '您是否经常感到手心、脚心发热？',
        constitutionType: '阴虚质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 5,
        question: '您是否感觉身体沉重，容易发胖？',
        constitutionType: '痰湿质',
        weight: 1.1,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 6,
        question: '您的面部是否容易出油，长痘痘？',
        constitutionType: '湿热质',
        weight: 1.0,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 7,
        question: '您的皮肤是否容易出现淤青或色斑？',
        constitutionType: '血瘀质',
        weight: 1.1,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 8,
        question: '您是否经常感到心情郁闷、情绪低落？',
        constitutionType: '气郁质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 9,
        question: '您是否对某些食物、药物或花粉过敏？',
        constitutionType: '特禀质',
        weight: 1.3,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 10,
        question: '您的消化功能是否良好，食欲正常？',
        constitutionType: '平和质',
        weight: 0.9,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 11,
        question: '您是否容易气短，稍微活动就气喘？',
        constitutionType: '气虚质',
        weight: 1.3,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 12,
        question: '您是否特别怕冷，冬天需要穿很多衣服？',
        constitutionType: '阳虚质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 13,
        question: '您是否经常口干舌燥，想喝水？',
        constitutionType: '阴虚质',
        weight: 1.3,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 14,
        question: '您是否经常感到胸闷，痰多？',
        constitutionType: '痰湿质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 15,
        question: '您是否容易口苦、口臭？',
        constitutionType: '湿热质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 16,
        question: '您是否有刺痛感，位置固定不移？',
        constitutionType: '血瘀质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 17,
        question: '您是否容易焦虑、紧张或烦躁？',
        constitutionType: '气郁质',
        weight: 1.1,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 18,
        question: '您是否有鼻炎、哮喘等过敏性疾病？',
        constitutionType: '特禀质',
        weight: 1.2,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 19,
        question: '您的睡眠质量是否良好，不易失眠？',
        constitutionType: '平和质',
        weight: 1.0,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 20,
        question: '您的大便是否经常不成形或腹泻？',
        constitutionType: '气虚质',
        weight: 1.0,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 21,
        question: '您夜间是否经常需要起夜小便？',
        constitutionType: '阳虚质',
        weight: 1.0,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 22,
        question: '您是否经常失眠，入睡困难？',
        constitutionType: '阴虚质',
        weight: 1.1,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 23,
        question: '您的舌苔是否经常厚腻？',
        constitutionType: '痰湿质',
        weight: 1.3,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 24,
        question: '您的小便是否颜色深黄、气味重？',
        constitutionType: '湿热质',
        weight: 1.3,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    },
    {
        id: 25,
        question: '您是否有明显的季节性不适（如春季或换季时）？',
        constitutionType: '特禀质',
        weight: 1.1,
        options: [
            { value: 1, label: '从从不/很少' },
            { value: 2, label: '有时' },
            { value: 3, label: '经常' },
            { value: 4, label: '总是/非常符合' }
        ]
    }
];

async function seedQuestions() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        await Question.deleteMany({});
        console.log('Cleared existing questions');

        await Question.insertMany(questions);
        console.log('Inserted questions successfully');

        process.exit(0);
    } catch (error) {
        console.error('Error seeding questions:', error);
        process.exit(1);
    }
}

seedQuestions();
