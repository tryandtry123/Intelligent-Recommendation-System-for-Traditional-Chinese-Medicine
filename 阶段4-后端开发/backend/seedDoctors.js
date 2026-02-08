// 添加示例中医师数据
const mongoose = require('mongoose');
require('dotenv').config();

const Doctor = require('./src/models/Doctor');

const sampleDoctors = [
    {
        name: '张志远',
        title: '主任医师',
        hospital: '北京中医药大学附属医院',
        department: '中医内科',
        specialties: ['脾胃病', '肝胆病', '糖尿病', '高血压'],
        experience: 30,
        avatar: 'https://ui-avatars.com/api/?name=张志远&background=0D8ABC&color=fff&size=128',
        introduction: '从事中医临床工作30余年，擅长运用中医药治疗消化系统疾病、内分泌疾病等，尤其在脾胃病调理方面有丰富经验。曾发表学术论文50余篇，主持多项国家级科研课题。',
        consultationFee: 0,
        rating: 4.9,
        consultationCount: 1256,
        isOnline: true
    },
    {
        name: '李慧敏',
        title: '副主任医师',
        hospital: '上海中医药大学附属龙华医院',
        department: '中医妇科',
        specialties: ['月经不调', '不孕症', '更年期综合征', '产后调理'],
        experience: 18,
        avatar: 'https://ui-avatars.com/api/?name=李慧敏&background=E91E63&color=fff&size=128',
        introduction: '专注于中医妇科临床研究18年，擅长运用中药调理女性生理健康，在月经不调、不孕不育等方面积累了丰富的临床经验。倡导"调经种子"的诊疗理念。',
        consultationFee: 0,
        rating: 4.8,
        consultationCount: 892,
        isOnline: true
    },
    {
        name: '王德康',
        title: '主任医师',
        hospital: '广州中医药大学第一附属医院',
        department: '中医骨伤科',
        specialties: ['颈椎病', '腰椎间盘突出', '关节炎', '跌打损伤'],
        experience: 25,
        avatar: 'https://ui-avatars.com/api/?name=王德康&background=4CAF50&color=fff&size=128',
        introduction: '中医骨伤科专家，擅长运用传统正骨手法结合中药内服外敷治疗各类骨伤疾病。在颈腰椎疾病的保守治疗方面有独特见解，深受患者信赖。',
        consultationFee: 0,
        rating: 4.7,
        consultationCount: 678,
        isOnline: false
    },
    {
        name: '陈芳华',
        title: '副主任医师',
        hospital: '成都中医药大学附属医院',
        department: '中医皮肤科',
        specialties: ['湿疹', '荨麻疹', '痤疮', '银屑病'],
        experience: 15,
        avatar: 'https://ui-avatars.com/api/?name=陈芳华&background=9C27B0&color=fff&size=128',
        introduction: '中医皮肤科专家，擅长运用中医辨证论治治疗各类皮肤疾病。注重内调外治相结合，在顽固性皮肤病治疗方面取得显著疗效。',
        consultationFee: 0,
        rating: 4.8,
        consultationCount: 534,
        isOnline: true
    },
    {
        name: '刘明远',
        title: '主治医师',
        hospital: '南京中医药大学附属医院',
        department: '中医养生科',
        specialties: ['体质调理', '亚健康调理', '失眠', '疲劳综合征'],
        experience: 10,
        avatar: 'https://ui-avatars.com/api/?name=刘明远&background=FF9800&color=fff&size=128',
        introduction: '青年中医专家，专注于中医养生与体质调理。善于运用传统中医理论结合现代生活方式，为亚健康人群提供个性化调理方案。',
        consultationFee: 0,
        rating: 4.9,
        consultationCount: 423,
        isOnline: true
    }
];

async function seedDoctors() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('数据库连接成功');

        // 清空现有数据
        await Doctor.deleteMany({});
        console.log('已清空旧的医生数据');

        // 插入新数据
        await Doctor.insertMany(sampleDoctors);
        console.log(`成功添加 ${sampleDoctors.length} 位示例中医师`);

        mongoose.connection.close();
        console.log('数据库连接已关闭');
    } catch (error) {
        console.error('添加医生数据失败:', error);
        process.exit(1);
    }
}

seedDoctors();
