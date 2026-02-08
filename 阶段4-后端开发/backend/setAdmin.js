require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const User = require('./src/models/User');

    // 将邮箱为 qq1249315711@gmail.com 的用户设为管理员
    const result = await User.updateOne(
        { email: 'qq1249315711@gmail.com' },
        { role: 'admin' }
    );
    console.log('更新结果:', result);

    // 显示更新后的用户
    const user = await User.findOne({ email: 'qq1249315711@gmail.com' }).select('name email role');
    console.log('更新后用户:', user);

    process.exit(0);
}).catch(e => {
    console.error(e);
    process.exit(1);
});
