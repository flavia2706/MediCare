#!/usr/bin/env node
/**
 * verify.ts - Dataset Integrity Verification Script
 *
 * Recomputes SHA-256 hashes of evaluation/data/cases.test.json and cases.dev.json
 * after normalizing line endings to LF, and verifies them against the documented
 * checksums in evaluation/README.md.
 *
 * Usage:
 *   npx tsx evaluation/verify.ts
 *   npm run eval:verify
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const EXPECTED_HASHES = {
  test: '2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f',
  dev: '47b50926b89427cf8cea1d039cae0eef369d8db193b6ea1497e05a4d3dcbf9bc',
};

/**
 * Normalizes line endings to LF (\n) to ensure hash stability across operating systems.
 */
export function computeNormalizedSha256(content: string): string {
  const normalized = content.replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(normalized, 'utf-8').digest('hex');
}

export function verifyDatasetIntegrity(): { success: boolean; errors: string[] } {
  const errors: string[] = [];

  const testPath = path.resolve(__dirname, 'data', 'cases.test.json');
  const devPath = path.resolve(__dirname, 'data', 'cases.dev.json');

  if (!fs.existsSync(testPath)) {
    errors.push(`Missing test split file at: ${testPath}`);
  } else {
    const content = fs.readFileSync(testPath, 'utf-8');
    const computed = computeNormalizedSha256(content);
    if (computed !== EXPECTED_HASHES.test) {
      errors.push(
        `Test split SHA-256 mismatch!\n  Expected: ${EXPECTED_HASHES.test}\n  Computed: ${computed}\n  File: ${testPath}`
      );
    } else {
      console.log(`✔ cases.test.json SHA-256 verified: ${computed}`);
    }
  }

  if (!fs.existsSync(devPath)) {
    errors.push(`Missing dev split file at: ${devPath}`);
  } else {
    const content = fs.readFileSync(devPath, 'utf-8');
    const computed = computeNormalizedSha256(content);
    if (computed !== EXPECTED_HASHES.dev) {
      errors.push(
        `Dev split SHA-256 mismatch!\n  Expected: ${EXPECTED_HASHES.dev}\n  Computed: ${computed}\n  File: ${devPath}`
      );
    } else {
      console.log(`✔ cases.dev.json SHA-256 verified: ${computed}`);
    }
  }

  // Also check that evaluation/README.md documents these exact hashes
  const readmePath = path.resolve(__dirname, 'README.md');
  if (fs.existsSync(readmePath)) {
    const readmeContent = fs.readFileSync(readmePath, 'utf-8');
    if (!readmeContent.includes(EXPECTED_HASHES.test)) {
      errors.push(`evaluation/README.md does not document the expected test SHA-256: ${EXPECTED_HASHES.test}`);
    }
    if (!readmeContent.includes(EXPECTED_HASHES.dev)) {
      errors.push(`evaluation/README.md does not document the expected dev SHA-256: ${EXPECTED_HASHES.dev}`);
    }
  }

  return {
    success: errors.length === 0,
    errors,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log('--- Verifying Dataset Integrity ---');
  const result = verifyDatasetIntegrity();
  if (!result.success) {
    console.error('\n❌ Dataset Integrity Check FAILED:');
    result.errors.forEach((err) => console.error(`  - ${err}`));
    process.exit(1);
  } else {
    console.log('\n✔ Dataset integrity verified successfully. Both test and dev splits match expected cryptographic checksums.');
  }
}
