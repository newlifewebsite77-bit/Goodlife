import { BOOTSTRAPPED_ADMIN_EMAIL } from '../config/businessConfig';

export const ADMIN_ACCESS_DENIED_MESSAGE =
  'Access denied. Only the authorized administrator account is permitted to sign in to the Admin Console.';

export function isAuthorizedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
}
