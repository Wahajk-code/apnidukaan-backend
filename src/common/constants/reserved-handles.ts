export const RESERVED_STORE_HANDLES = new Set([
  'admin',
  'api',
  'www',
  'checkout',
  'login',
  'settings',
  'stores',
  'products',
]);

export const STORE_HANDLE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const STORE_HANDLE_MIN_LENGTH = 3;
export const STORE_HANDLE_MAX_LENGTH = 32;
export const STORE_HANDLE_CHANGE_COOLDOWN_DAYS = 30;

export function isValidHandleFormat(handle: string): boolean {
  return (
    handle.length >= STORE_HANDLE_MIN_LENGTH &&
    handle.length <= STORE_HANDLE_MAX_LENGTH &&
    STORE_HANDLE_PATTERN.test(handle)
  );
}
