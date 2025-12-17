/**
 * 测试新舌诊API集成
 * 1. 模拟图片上传
 * 2. 测试图片URL生成
 * 3. 测试新API调用
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BACKEND_URL = 'http://localhost:5000';
const TEST_IMAGE = 'C:/Users/a/.gemini/antigravity/brain/2d34b7a7-731e-4fa6-9a6e-14fbaf1c7c82/c_users_a_desktop_intelligent_recommendation_system_for_traditional_chinese_medicine_main_intelligent_recommendation_system_for_traditional_chinese_medicine_main_4_backend_test_tongue_jpg_1765951551426.png';

async function testNewAPI() {
    console.log('==================================');
    console.log('   测试新舌诊API集成');
    console.log('==================================\n');

    try {
        // 检查测试图片是否存在
        if (!fs.existsSync(TEST_IMAGE)) {
            console.log('❌ 测试图片不存在:', TEST_IMAGE);
            return;
        }

        console.log('📤 步骤1: 上传图片到后端...\n');

        // 读取图片文件
        const imageBuffer = fs.readFileSync(TEST_IMAGE);
        console.log('图片信息:', {
            size: `${(imageBuffer.length / 1024).toFixed(2)} KB`,
            path: TEST_IMAGE
        });

        // 创建FormData并上传
        const formData = new FormData();
        formData.append('image', imageBuffer, {
            filename: 'test-tongue.jpg',
            contentType: 'image/jpeg'
        });

        const response = await axios.post(
            `${BACKEND_URL}/api/tongue-analysis/upload`,
            formData,
            {
                headers: {
                    ...formData.getHeaders()
                },
                timeout: 60000 // 60秒超时
            }
        );

        console.log('\n✅ 上传成功!\n');
        console.log('📥 后端响应:', JSON.stringify(response.data, null, 2));

        // 检查是否返回了体质诊断结果
        if (response.data.constitution) {
            console.log('\n🎉 新API集成成功!');
            console.log('检测到的体质:', response.data.constitution);
        } else if (response.data.questions && response.data.questions.length > 0) {
            console.log('\n📋 返回了问卷（旧API行为）');
            console.log('问题数量:', response.data.questions.length);
        }

    } catch (error) {
        console.log('\n❌ 测试失败!\n');

        if (error.response) {
            console.log('状态码:', error.response.status);
            console.log('错误数据:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.log('错误:', error.message);
        }
    }
}

// 运行测试
testNewAPI();
