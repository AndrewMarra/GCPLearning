/**
 * build-deploy.mjs - assembles a self-contained deploy artifact in ./.deploy
 * WHY: our service depends on @gcp-learning/shared (not on npm), but we only
 * import TYPES from it (erased at compile). So we ship the compiled JS plus a 
 * trimmed package.json listing only real runtime dependencies. Run: npm run build:deploy
 */

import {rmSync, mkdirSync, cpSync, writeFileSync, readFileSync} from "node:fs";
import {execSync} from "node:child_process";

console.log('1/3 Compiling TypeScript (npm run build)...');
rmSync('dist', {recursive: true, force: true});
execSync('npm run build', {stdio: 'inherit'});

console.log('2/3 Assembling .deploy folder...');
rmSync('.deploy', {recursive: true, force: true});
mkdirSync('.deploy', {recursive: true});
cpSync('dist', '.deploy', {recursive: true});

const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
const deployPkg = {
    name: 'orders-api',
    version: pkg.version,
    main: 'index.js',
    // All real runtime deps EXCEPT the workspace-only @gcp-learning/shared
    // (type-only, erased at compile). New deps in package.json flow through here.
    dependencies: Object.fromEntries(
        Object.entries(pkg.dependencies).filter(([name]) => name !== '@gcp-learning/shared')
    )
}


writeFileSync('.deploy/package.json', JSON.stringify(deployPkg, null, 2) + '\n');
console.log('3/3 Done. Deploy artifact ready at services/orders-api/.deploy.');