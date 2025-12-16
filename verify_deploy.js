const https = require('https');

function get(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', reject);
    });
}

async function check() {
    try {
        const html = await get('https://intelligent-recommendation-system-f-livid.vercel.app/');
        const match = html.match(/src="\/assets\/index-([a-zA-Z0-9]+).js"/);
        if (!match) {
            console.log('Could not find JS bundle in HTML');
            return;
        }
        // Extract the path from the match
        const jsPath = match[0].split('"')[1];
        const jsUrl = `https://intelligent-recommendation-system-f-livid.vercel.app${jsPath}`;
        console.log('Checking JS:', jsUrl);
        const js = await get(jsUrl);
        if (js.includes('Current API URL')) {
            console.log('SUCCESS: Fix found in deployed code!');
        } else {
            console.log('FAILURE: Fix NOT found in deployed code.');
        }
    } catch (e) {
        console.error(e);
    }
}

check();
