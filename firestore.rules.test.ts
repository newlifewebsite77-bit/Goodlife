import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules enforces default-deny safety net and rules_version 2', () => {
  assert.match(rulesContent, /rules_version = '2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules prevents unverified email admin spoofing and restricts admin access to single owner', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /isVerifiedUser\(\) && request\.auth\.token\.email == 'dinanath8899kumar@gmail\.com'/);
  assert.match(rulesContent, /function isAdmin\(\)\s*\{\s*return isBootstrappedAdmin\(\);\s*\}/);
});

test('firestore.rules enforces strict validation blueprints and anti-update-gap on appointments', () => {
  assert.match(rulesContent, /incoming\(\)\.status == 'Pending'/);
  assert.match(rulesContent, /incoming\(\)\.adminNotes == ''/);
  assert.match(rulesContent, /incoming\(\)\.priceAtBooking == existing\(\)\.priceAtBooking/);
  assert.match(rulesContent, /incoming\(\)\.status == 'Cancellation Requested'/);
  assert.match(rulesContent, /existing\(\)\.status in \['Pending', 'Confirmed'\]/);
});

test('firestore.rules isolates PII collections and forbids client-delegated list queries', () => {
  assert.doesNotMatch(rulesContent, /allow list:\s*if isSignedIn\(\);/);
  assert.match(rulesContent, /resource\.data\.userId == request\.auth\.uid/);
  assert.match(rulesContent, /resource\.data\.uid == request\.auth\.uid/);
});

test('firestore.rules locks activityLogs as immutable append-only audit trail', () => {
  assert.match(rulesContent, /match \/activityLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
});
