
const COS = require('cos-nodejs-sdk-v5');

const cos = new COS({
    SecretId: 'AKIDlPvKZdVBfw0rWxCKEvOegV7WZWKxrmdK',
    SecretKey: 'Wv99xXw87xd9SegaUKza2JOGx2wcM2Ws'
});

const COS_BUCKET = 'tcm-avatars-1393194029';
const COS_REGION = 'ap-shanghai';

console.log('Testing COS connection...');

cos.getBucket({
    Bucket: COS_BUCKET,
    Region: COS_REGION,
    Prefix: 'test',
    MaxKeys: 1
}, function (err, data) {
    if (err) {
        console.error('❌ Connection failed:', err);
    } else {
        console.log('✅ Connection successful!');
        console.log('Bucket contents:', data);
    }
});
