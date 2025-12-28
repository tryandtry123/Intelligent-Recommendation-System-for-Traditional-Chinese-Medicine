const mongoose = require('mongoose');

// 本地 MongoDB 连接字符串
const LOCAL_URI = 'mongodb://localhost:27017/tcm-recommendation-system';
// MongoDB Atlas 连接字符串
const ATLAS_URI = 'mongodb+srv://qq1249315711_db_user:TcmSystem2025@cluster0.my6ixpv.mongodb.net/tcm-recommendation-system?retryWrites=true&w=majority';

async function syncUsers() {
    let localConn = null;
    let atlasConn = null;

    try {
        // 连接本地数据库
        localConn = await mongoose.createConnection(LOCAL_URI).asPromise();
        console.log('Connected to local MongoDB');

        // 获取本地 users 集合的数据
        const localUsers = await localConn.db.collection('users').find({}).toArray();
        console.log(`Found ${localUsers.length} users in local database`);

        if (localUsers.length === 0) {
            console.log('No users found in local database to sync');
            if (localConn) await localConn.close();
            process.exit(0);
            return;
        }

        // 连接 Atlas 数据库
        atlasConn = await mongoose.createConnection(ATLAS_URI).asPromise();
        console.log('Connected to MongoDB Atlas');

        // 使用 upsert 模式同步用户（根据 email 合并）
        let syncedCount = 0;
        for (const user of localUsers) {
            try {
                await atlasConn.db.collection('users').updateOne(
                    { email: user.email },
                    { $set: user },
                    { upsert: true }
                );
                console.log(`Synced user: ${user.email}`);
                syncedCount++;
            } catch (err) {
                console.error(`Failed to sync user ${user.email}:`, err.message);
            }
        }

        console.log(`\n✅ Successfully synced ${syncedCount} users to MongoDB Atlas!`);

    } catch (error) {
        console.error('Error syncing users:', error.message);
    } finally {
        if (localConn) await localConn.close();
        if (atlasConn) await atlasConn.close();
        process.exit(0);
    }
}

syncUsers();
