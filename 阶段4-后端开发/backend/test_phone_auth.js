const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function testAuth() {
    const testPhone = '138' + Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
    const testUser = {
        username: 'testuser_' + Math.floor(Math.random() * 1000),
        phone: testPhone,
        password: 'password123'
    };

    console.log('Testing with user:', testUser);

    try {
        // 1. Test Registration
        console.log('\n1. Testing Registration...');
        const regRes = await axios.post(`${API_URL}/auth/register`, testUser);
        console.log('Registration Success:', regRes.data.success);
        console.log('User Phone:', regRes.data.user.phone);

        // 2. Test Login
        console.log('\n2. Testing Login...');
        const loginRes = await axios.post(`${API_URL}/auth/login`, {
            phone: testUser.phone,
            password: testUser.password
        });
        console.log('Login Success:', loginRes.data.success);
        console.log('Token received:', !!loginRes.data.token);

        // 3. Test Profile Update
        console.log('\n3. Testing Profile Update...');
        const token = loginRes.data.token;
        const updateRes = await axios.put(`${API_URL}/auth/profile`, {
            username: testUser.username + '_updated'
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('Update Success:', updateRes.data.success);
        console.log('Updated Username:', updateRes.data.user.username);
        console.log('Phone in response:', updateRes.data.user.phone);

        console.log('\nAll API tests passed!');
    } catch (error) {
        console.error('Test failed:');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
        } else {
            console.error(error.message);
        }
        process.exit(1);
    }
}

testAuth();
