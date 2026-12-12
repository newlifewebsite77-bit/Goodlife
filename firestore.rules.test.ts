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

test('firestore.rules forbids unrestricted public read/write wildcards', () => {
  assert.doesNotMatch(rulesContent, /allow read, write:\s*if true;/);
  assert.doesNotMatch(rulesContent, /allow write:\s*if true;/);
  assert.doesNotMatch(rulesContent, /allow list:\s*if isSignedIn\(\);/);
});

test('firestore.rules prevents unverified email admin spoofing and enforces claims + /admins registry RBAC', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /function isCustomClaimAdmin\(\)/);
  assert.match(rulesContent, /request\.auth\.token\.admin == true/);
  assert.match(rulesContent, /function isAdminRegistryMember\(\)/);
  assert.match(rulesContent, /exists\(\/databases\/\$\(database\)\/documents\/admins\/\$\(request\.auth\.uid\)\)/);
  assert.match(rulesContent, /isVerifiedUser\(\) && request\.auth\.token\.email == 'dinanath8899kumar@gmail\.com'/);
  assert.match(
    rulesContent,
    /function isAdmin\(\)\s*\{\s*return isCustomClaimAdmin\(\) \|\| isAdminRegistryMember\(\) \|\| isBootstrappedAdmin\(\);\s*\}/
  );
});

test('firestore.rules restricts public service reads to published (active == true) services only', () => {
  assert.match(
    rulesContent,
    /match \/services\/\{serviceId\}[\s\S]*allow get:\s*if isValidId\(serviceId\) && \(existing\(\)\.active == true \|\| isAdmin\(\)\);/
  );
  assert.match(
    rulesContent,
    /match \/services\/\{serviceId\}[\s\S]*allow list:\s*if isAdmin\(\) \|\| resource\.data\.active == true;/
  );
});

test('firestore.rules restricts public businessSettings reads to main config doc and validates socialLinks', () => {
  assert.match(
    rulesContent,
    /match \/businessSettings\/\{settingId\}[\s\S]*allow get:\s*if settingId == 'main' \|\| \(isAdmin\(\) && isValidId\(settingId\)\);/
  );
  assert.match(
    rulesContent,
    /match \/businessSettings\/\{settingId\}[\s\S]*allow list:\s*if false;/
  );
  assert.match(rulesContent, /function isValidSocialLinks\(links\)/);
});

test('firestore.rules enforces strict validation blueprints and anti-update-gap on appointments', () => {
  assert.match(rulesContent, /appointmentId == incoming\(\)\.bookingId\.lower\(\)/);
  assert.match(rulesContent, /incoming\(\)\.status == 'Pending'/);
  assert.match(rulesContent, /incoming\(\)\.adminNotes == ''/);
  assert.match(rulesContent, /\(!isVerifiedUser\(\) && incoming\(\)\.userId == ''\)/);
  assert.match(rulesContent, /incoming\(\)\.priceAtBooking == existing\(\)\.priceAtBooking/);
  assert.match(rulesContent, /incoming\(\)\.status == 'Cancellation Requested'/);
  assert.match(rulesContent, /existing\(\)\.status in \['Pending', 'Confirmed'\]/);
});

test('firestore.rules isolates PII collections to verified owner or verified admin', () => {
  assert.match(rulesContent, /resource\.data\.userId == request\.auth\.uid/);
  assert.match(rulesContent, /resource\.data\.uid == request\.auth\.uid/);
});

test('firestore.rules locks activityLogs as immutable append-only audit trail', () => {
  assert.match(rulesContent, /match \/activityLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
});
