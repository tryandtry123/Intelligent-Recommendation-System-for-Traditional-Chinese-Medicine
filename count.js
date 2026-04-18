const fs = require('fs');
const path = require('path');

const excludeDirs = ['node_modules', 'venv', '.venv', '.git', 'dist', 'build', 'coverage', '.next'];
// exclude json and md to get actual code lines
const includeExts = ['.js', '.jsx', '.ts', '.tsx', '.py', '.vue', '.html', '.css'];

let totalLines = 0;
let backendLines = 0;
let frontendLines = 0;
let fileLines = [];

function walkSync(dir) {
    let files = [];
    try {
        const list = fs.readdirSync(dir);
        list.forEach(file => {
            const filePath = path.join(dir, file);
            if (excludeDirs.includes(file)) return;
            try {
                const stat = fs.statSync(filePath);
                if (stat && stat.isDirectory()) {
                    files = files.concat(walkSync(filePath));
                } else {
                    const ext = path.extname(file);
                    if (includeExts.includes(ext) && file !== 'package-lock.json' && file !== 'yarn.lock') {
                        files.push(filePath);
                    }
                }
            } catch (e) {}
        });
    } catch(e) {}
    return files;
}

const allFiles = walkSync('.');

allFiles.forEach(file => {
    try {
        const content = fs.readFileSync(file, 'utf-8');
        const lines = content.split('\n').length;
        totalLines += lines;
        if (file.includes('backend')) {
            backendLines += lines;
        } else if (file.includes('frontend')) {
            frontendLines += lines;
        }
        fileLines.push({file, lines});
    } catch(e) {}
});

fileLines.sort((a, b) => b.lines - a.lines);
console.log('Total pure code files counted: ' + allFiles.length);
console.log('Total pure lines of code: ' + totalLines);
console.log('Backend pure lines: ' + backendLines);
console.log('Frontend pure lines: ' + frontendLines);
