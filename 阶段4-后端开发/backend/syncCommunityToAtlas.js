/**
 * 社区帖子同步脚本
 * 将本地 MongoDB 中的社区帖子同步到 MongoDB Atlas
 */

const mongoose = require('mongoose');

// 本地 MongoDB 连接字符串
const LOCAL_MONGODB_URI = 'mongodb://localhost:27017/tcm-recommendation-system';

// MongoDB Atlas 连接字符串
const ATLAS_MONGODB_URI = 'mongodb+srv://qq1249315711_db_user:TcmSystem2025@cluster0.my6ixpv.mongodb.net/tcm-recommendation-system?retryWrites=true&w=majority';

// 定义 Schema（需要与主项目一致）
const replySchema = new mongoose.Schema({
    content: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isAccepted: { type: Boolean, default: false }
}, { timestamps: true });

const postSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tags: [{ type: String, trim: true }],
    views: { type: Number, default: 0 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    replies: [replySchema],
    acceptedReply: { type: mongoose.Schema.Types.ObjectId, default: null }
}, { timestamps: true });

const userSchema = new mongoose.Schema({
    username: String,
    email: String,
    password: String,
    role: String,
    constitution: String,
    profile: {
        gender: String,
        age: Number,
        avatar: String
    },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Prescription' }]
}, { timestamps: true });

async function syncCommunityData() {
    let localConn, atlasConn;

    try {
        // 1. 连接本地数据库
        console.log('正在连接本地数据库...');
        localConn = await mongoose.createConnection(LOCAL_MONGODB_URI);
        console.log('✓ 本地数据库连接成功');

        // 2. 连接 Atlas 数据库
        console.log('正在连接 MongoDB Atlas...');
        atlasConn = await mongoose.createConnection(ATLAS_MONGODB_URI);
        console.log('✓ MongoDB Atlas 连接成功');

        // 3. 创建模型
        const LocalPost = localConn.model('Post', postSchema);
        const LocalUser = localConn.model('User', userSchema);
        const AtlasPost = atlasConn.model('Post', postSchema);
        const AtlasUser = atlasConn.model('User', userSchema);

        // 4. 获取本地帖子
        console.log('\n正在获取本地帖子...');
        const localPosts = await LocalPost.find({}).lean();
        console.log(`找到 ${localPosts.length} 条本地帖子`);

        if (localPosts.length === 0) {
            console.log('本地没有帖子需要同步');
            return;
        }

        // 5. 获取相关用户并同步
        console.log('\n正在同步相关用户...');
        const localUsers = await LocalUser.find({}).lean();

        // 创建用户映射（本地ID -> Atlas ID）
        const userIdMap = {};

        for (const localUser of localUsers) {
            // 检查 Atlas 中是否已存在该用户（通过 email 判断）
            let atlasUser = await AtlasUser.findOne({ email: localUser.email });

            if (!atlasUser) {
                // 创建新用户（不包含 _id，让 Atlas 自动生成）
                const { _id, ...userDataWithoutId } = localUser;
                atlasUser = await AtlasUser.create(userDataWithoutId);
                console.log(`  已同步用户: ${localUser.username}`);
            } else {
                console.log(`  用户已存在: ${localUser.username}`);
            }

            userIdMap[localUser._id.toString()] = atlasUser._id;
        }

        // 6. 同步帖子
        console.log('\n正在同步帖子...');
        let syncedCount = 0;

        for (const post of localPosts) {
            // 检查帖子是否已存在（通过标题和内容判断）
            const existingPost = await AtlasPost.findOne({
                title: post.title,
                content: post.content
            });

            if (existingPost) {
                console.log(`  跳过已存在的帖子: ${post.title.substring(0, 20)}...`);
                continue;
            }

            // 映射作者 ID
            const authorId = userIdMap[post.author.toString()];
            if (!authorId) {
                console.log(`  跳过帖子（找不到作者）: ${post.title.substring(0, 20)}...`);
                continue;
            }

            // 映射回复中的作者 ID
            const mappedReplies = post.replies.map(reply => {
                const replyAuthorId = userIdMap[reply.author.toString()];
                if (!replyAuthorId) return null;

                return {
                    ...reply,
                    _id: new mongoose.Types.ObjectId(),
                    author: replyAuthorId,
                    likes: reply.likes.map(likeId => userIdMap[likeId.toString()]).filter(Boolean)
                };
            }).filter(Boolean);

            // 创建帖子
            const newPost = {
                title: post.title,
                content: post.content,
                author: authorId,
                tags: post.tags,
                views: post.views,
                likes: post.likes.map(likeId => userIdMap[likeId.toString()]).filter(Boolean),
                replies: mappedReplies,
                createdAt: post.createdAt,
                updatedAt: post.updatedAt
            };

            await AtlasPost.create(newPost);
            syncedCount++;
            console.log(`  ✓ 已同步帖子: ${post.title.substring(0, 30)}...`);
        }

        console.log(`\n✅ 同步完成！共同步 ${syncedCount} 条帖子。`);

    } catch (error) {
        console.error('同步失败:', error.message);
    } finally {
        if (localConn) await localConn.close();
        if (atlasConn) await atlasConn.close();
        process.exit(0);
    }
}

syncCommunityData();
