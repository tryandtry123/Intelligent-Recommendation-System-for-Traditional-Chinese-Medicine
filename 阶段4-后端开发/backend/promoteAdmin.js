const mongoose = require('mongoose');
const User = require('./src/models/User');
require('dotenv').config();

const promoteToAdmin = async (username) => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tcm-recommendation-system');
        console.log('Connected to MongoDB');

        const user = await User.findOneAndUpdate(
            { username },
            {
                role: 'admin',
                password: '123456' // Reset password to a known value
            },
            { new: true }
        );

        if (!user) {
            console.log(`User ${username} not found`);
        } else {
            console.log(`User ${username} promoted to admin successfully`);
            console.log(user);
        }

        await mongoose.disconnect();
    } catch (error) {
        console.error('Error promoting user:', error);
    }
};

const username = process.argv[2];
if (!username) {
    console.log('Please provide a username: node promoteAdmin.js <username>');
    process.exit(1);
}

promoteToAdmin(username);
