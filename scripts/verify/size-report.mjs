import { readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');

// Limits (in bytes)
const MAX_TOTAL_SIZE = 950 * 1024 * 1024; // 950 MB (under the 1 GB limit)
const MAX_FILE_SIZE = 90 * 1024 * 1024;   // 90 MB (under the 100 MB Git limit)

let totalSize = 0;
let fileCount = 0;
let largestFile = { path: '', size: 0 };
let limitExceeded = false;

function scanDirectory(dir) {
    const files = readdirSync(dir);
    
    for (const file of files) {
        const filepath = join(dir, file);
        const stats = statSync(filepath);

        if (stats.isDirectory()) {
            scanDirectory(filepath);
        } else {
            totalSize += stats.size;
            fileCount++;

            if (stats.size > largestFile.size) {
                largestFile = { path: filepath, size: stats.size };
            }

            if (stats.size > MAX_FILE_SIZE) {
                console.error(`❌ FATAL: File exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit: ${filepath}`);
                limitExceeded = true;
            }
        }
    }
}

console.log('🔍 Scanning dist/ directory...');
scanDirectory(distDir);

const totalMB = (totalSize / 1024 / 1024).toFixed(2);
const largestMB = (largestFile.size / 1024 / 1024).toFixed(2);

console.log(`\n📊 Size Report:`);
console.log(`Total Files:  ${fileCount}`);
console.log(`Total Size:   ${totalMB} MB`);
console.log(`Largest File: ${largestFile.path.replace(process.cwd(), '')} (${largestMB} MB)`);

if (totalSize > MAX_TOTAL_SIZE) {
    console.error(`\n❌ FATAL: Total site size (${totalMB} MB) exceeds the ${MAX_TOTAL_SIZE / 1024 / 1024} MB budget!`);
    limitExceeded = true;
}

if (limitExceeded) {
    process.exit(1); // Fails the GitHub Action
} else {
    console.log(`\n✅ Size check passed. Headroom: ${((MAX_TOTAL_SIZE - totalSize) / 1024 / 1024).toFixed(2)} MB`);
}