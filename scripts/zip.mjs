// Make a zip of a folder (for uploading to Poki):  node scripts/zip.mjs poki-dist letterworld-poki.zip
import { execFileSync } from 'node:child_process';
import { rmSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const [dir, out] = process.argv.slice(2);
const target = resolve(out);
if (existsSync(target)) rmSync(target);
try { execFileSync('zip', ['-qr', target, '.'], { cwd: dir, stdio: 'inherit' }); }
catch { execFileSync('python3', ['-c', 'import shutil,sys;shutil.make_archive(sys.argv[1][:-4],"zip",sys.argv[2])', target, resolve(dir)], { stdio: 'inherit' }); }
console.log('made', out);
