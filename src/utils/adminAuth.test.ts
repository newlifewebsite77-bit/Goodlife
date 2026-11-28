import test from 'node:test';
import assert from 'node:assert/strict';
import { isAuthorizedAdminEmail } from './adminAuth';

test('isAuthorizedAdminEmail accepts only the authorized administrator email (case/whitespace insensitive)', () => {
  assert.equal(isAuthorizedAdminEmail('dinanath8899kumar@gmail.com'), true);
  assert.equal(isAuthorizedAdminEmail('  DINANATH8899KUMAR@GMAIL.COM  '), true);
});

test('isAuthorizedAdminEmail rejects all other emails and empty values', () => {
  assert.equal(isAuthorizedAdminEmail('other@gmail.com'), false);
  assert.equal(isAuthorizedAdminEmail('dinanath8899kumar@gmail.com.evil.test'), false);
  assert.equal(isAuthorizedAdminEmail('admin@goodscanimaging.com'), false);
  assert.equal(isAuthorizedAdminEmail(''), false);
  assert.equal(isAuthorizedAdminEmail(null), false);
  assert.equal(isAuthorizedAdminEmail(undefined), false);
});
