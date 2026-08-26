#!/usr/bin/env node
// Checks that frontend/src/locales/en/translation.json and ar/translation.json
// have exactly the same set of dotted leaf-key paths (e.g. "admin.roles.title").
// Exits non-zero and prints any key present in one file but missing from the other.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const EN_PATH = path.resolve(__dirname, '../src/locales/en/translation.json');
const AR_PATH = path.resolve(__dirname, '../src/locales/ar/translation.json');

function loadJson(filePath) {
  const raw = readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

function flatten(obj, prefix = '') {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flatten(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

function main() {
  const en = loadJson(EN_PATH);
  const ar = loadJson(AR_PATH);

  const enKeys = new Set(flatten(en));
  const arKeys = new Set(flatten(ar));

  const missingInAr = [...enKeys].filter((k) => !arKeys.has(k)).sort();
  const missingInEn = [...arKeys].filter((k) => !enKeys.has(k)).sort();

  if (missingInAr.length === 0 && missingInEn.length === 0) {
    console.log(
      `OK: en/ar translation files have matching leaf keys (${enKeys.size} keys each).`
    );
    process.exit(0);
  }

  if (missingInAr.length > 0) {
    console.error(
      `\nKeys present in en/translation.json but missing from ar/translation.json (${missingInAr.length}):`
    );
    for (const k of missingInAr) console.error(`  - ${k}`);
  }

  if (missingInEn.length > 0) {
    console.error(
      `\nKeys present in ar/translation.json but missing from en/translation.json (${missingInEn.length}):`
    );
    for (const k of missingInEn) console.error(`  - ${k}`);
  }

  console.error(
    `\nFAIL: ${missingInAr.length + missingInEn.length} key(s) mismatched between en and ar translation files.`
  );
  process.exit(1);
}

main();
