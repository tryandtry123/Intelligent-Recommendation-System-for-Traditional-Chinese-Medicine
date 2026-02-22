require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const Doctor = require('./src/models/Doctor');

    // 查找 specialties 不是数组的医生
    const badDocs = await Doctor.find({
        specialties: { $not: { $type: 'array' } }
    }).lean();

    console.log('Bad doctors:', badDocs);

    // 查找 specialties 为空的医生
    const emptyDocs = await Doctor.find({
        specialties: { $size: 0 }
    }).lean();

    console.log('Doctors with empty specialties:', emptyDocs.map(d => d.name));

    process.exit(0);
}).catch(e => {
    console.error(e);
    process.exit(1);
});
