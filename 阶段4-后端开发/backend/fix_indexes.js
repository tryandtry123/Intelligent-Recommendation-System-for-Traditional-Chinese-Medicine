const mongoose = require('mongoose');
require('dotenv').config();

async function fixIndexes() {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/tcm-system';
        console.log('Connecting to:', mongoUri);
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');

        const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));

        console.log('Current indexes:');
        const indexes = await User.collection.indexes();
        console.log(JSON.stringify(indexes, null, 2));

        // Drop email_1 index if it exists and is not sparse
        const emailIndex = indexes.find(idx => idx.name === 'email_1');
        if (emailIndex) {
            console.log('Dropping email_1 index...');
            await User.collection.dropIndex('email_1');
            console.log('Dropped email_1 index');
        }

        // Recreate email index as sparse and unique
        console.log('Creating sparse unique index for email...');
        await User.collection.createIndex({ email: 1 }, { unique: true, sparse: true });
        console.log('Created sparse unique index for email');

        // Also ensure phone index is sparse and unique
        const phoneIndex = indexes.find(idx => idx.name === 'phone_1');
        if (phoneIndex) {
            await User.collection.dropIndex('phone_1');
        }
        console.log('Creating sparse unique index for phone...');
        await User.collection.createIndex({ phone: 1 }, { unique: true, sparse: true });
        console.log('Created sparse unique index for phone');

        console.log('Index fix complete!');
        process.exit(0);
    } catch (error) {
        console.error('Error fixing indexes:', error);
        process.exit(1);
    }
}

fixIndexes();
