import Resolver from '@forge/resolver';
import { kvs } from '@forge/kvs';

const resolver = new Resolver();

const settingsKey = (accountId) => `user-settings:${accountId}`;

const ALLOWED_LANG = new Set(['vi', 'en']);

resolver.define('getUserSettings', async ({ payload }) => {
  const { accountId } = payload || {};

  if (!accountId) {
    throw new Error('Thiếu accountId.');
  }

  const key = settingsKey(accountId);
  const data = await kvs.get(key);

  if (data === undefined) {
    return { exists: false, settings: null };
  }

  return { exists: true, settings: data };
});

resolver.define('saveUserSettings', async ({ payload }) => {
  const { accountId, language, showAvatar, itemsPerPage } = payload || {};

  if (!accountId) {
    throw new Error('Thiếu accountId.');
  }

  if (!ALLOWED_LANG.has(language)) {
    throw new Error('Ngôn ngữ không hợp lệ.');
  }

  if (typeof showAvatar !== 'boolean') {
    throw new Error('Giá trị hiển thị avatar không hợp lệ.');
  }

  const n = Number(itemsPerPage);
  if (!Number.isInteger(n) || n < 1 || n > 100) {
    throw new Error('Số items/trang phải là số nguyên từ 1 đến 100.');
  }

  const key = settingsKey(accountId);
  const savedAt = new Date().toISOString();
  const value = {
    language,
    showAvatar,
    itemsPerPage: n,
    savedAt,
  };

  await kvs.set(key, value);
  return { success: true, savedAt };
});

resolver.define('deleteUserSettings', async ({ payload }) => {
  const { accountId } = payload || {};

  if (!accountId) {
    throw new Error('Thiếu accountId.');
  }

  await kvs.delete(settingsKey(accountId));
  return { success: true };
});

export const handler = resolver.getDefinitions();
