#!/usr/bin/env node
/**
 * Bump native + web app version, and prepare Supabase latest_version update SQL.
 *
 * Usage:
 *   npm run release:version                 # bump patch (1.9.1 -> 1.9.2)
 *   npm run release:version -- 1.10.0       # set exact version
 *   npm run release:version -- 1.10.0 --force-min
 *        also sets min_version = new version (force update)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const args = process.argv.slice(2).filter((a) => a !== '--');
const forceMin = args.includes('--force-min');
const versionArg = args.find((a) => !a.startsWith('--'));

function parseSemver(v) {
  const m = String(v).trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) throw new Error(`Invalid version "${v}". Use x.y.z`);
  return { major: +m[1], minor: +m[2], patch: +m[3], raw: `${m[1]}.${m[2]}.${m[3]}` };
}

function bumpPatch(v) {
  const s = parseSemver(v);
  return `${s.major}.${s.minor}.${s.patch + 1}`;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeText(file, text) {
  fs.writeFileSync(file, text);
  console.log(`updated ${path.relative(root, file)}`);
}

const pkgPath = path.join(root, 'package.json');
const pkg = readJson(pkgPath);
const nextVersion = versionArg
  ? parseSemver(versionArg).raw
  : bumpPatch(pkg.version || '0.0.0');

pkg.version = nextVersion;
writeText(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

// Android
const gradlePath = path.join(root, 'android/app/build.gradle');
let gradle = fs.readFileSync(gradlePath, 'utf8');
const codeMatch = gradle.match(/versionCode\s+(\d+)/);
const nextCode = codeMatch ? Number(codeMatch[1]) + 1 : 1;
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${nextCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${nextVersion}"`);
writeText(gradlePath, gradle);

// iOS pbxproj files
const iosProjects = [
  'ios/App/App.xcodeproj/project.pbxproj',
  'ios/App/aragon campus ltd.xcodeproj/project.pbxproj',
];

for (const rel of iosProjects) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  let pbx = fs.readFileSync(full, 'utf8');
  const buildMatch = pbx.match(/CURRENT_PROJECT_VERSION = (\d+);/);
  const nextBuild = buildMatch ? Number(buildMatch[1]) + 1 : 1;
  pbx = pbx
    .replace(/CURRENT_PROJECT_VERSION = \d+;/g, `CURRENT_PROJECT_VERSION = ${nextBuild};`)
    .replace(/MARKETING_VERSION = "[^"]+";/g, `MARKETING_VERSION = "${nextVersion}";`);
  writeText(full, pbx);
}

// Fallback version used on web / if native info missing
const utilPath = path.join(root, 'src/utils/appVersion.js');
if (fs.existsSync(utilPath)) {
  let util = fs.readFileSync(utilPath, 'utf8');
  util = util.replace(
    /const FALLBACK_VERSION = '[^']+';/,
    `const FALLBACK_VERSION = '${nextVersion}';`,
  );
  writeText(utilPath, util);
}

// Supabase SQL to run after the store build is live
const sqlPath = path.join(root, 'supabase/app_version_config_set_latest.sql');
const minLine = forceMin
  ? `  min_version = '${nextVersion}',\n`
  : '';
const sql = `-- Run in Supabase SQL Editor AFTER the new build is live in the stores.
UPDATE public.app_version_config
SET
  latest_version = '${nextVersion}',
${minLine}  updated_at = now()
WHERE id = 1;
`;
writeText(sqlPath, sql);

console.log('');
console.log(`version -> ${nextVersion}`);
console.log(`android versionCode -> ${nextCode}`);
console.log('');
console.log('Next:');
console.log('  1) npm run cap:sync');
console.log('  2) upload iOS + Android builds to the stores');
console.log('  3) after live: run supabase/app_version_config_set_latest.sql');
if (forceMin) {
  console.log('  (force update enabled: min_version also set to this version)');
}
