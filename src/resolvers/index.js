import Resolver from '@forge/resolver';
import { kvs } from '@forge/kvs';

const resolver = new Resolver();

const PREFS_VERSION = 2;
const prefsKey = (accountId) => `user-pref:${accountId}`;

const DEFAULT_V2_PREFS = {
  theme: 'light',
  showAvatar: true,
  locale: 'vi',
  notifications: true,
  version: PREFS_VERSION,
};

const ALLOWED_THEMES = new Set(['light', 'dark']);
const ALLOWED_LOCALES = new Set(['vi', 'en']);

const isV1Prefs = (prefs) => !prefs.version || prefs.version < PREFS_VERSION;

const migrateToV2 = (prefs) => ({
  theme: ALLOWED_THEMES.has(prefs?.theme) ? prefs.theme : DEFAULT_V2_PREFS.theme,
  showAvatar:
    typeof prefs?.showAvatar === 'boolean' ? prefs.showAvatar : DEFAULT_V2_PREFS.showAvatar,
  locale: ALLOWED_LOCALES.has(prefs?.locale) ? prefs.locale : DEFAULT_V2_PREFS.locale,
  notifications:
    typeof prefs?.notifications === 'boolean'
      ? prefs.notifications
      : DEFAULT_V2_PREFS.notifications,
  version: PREFS_VERSION,
});

resolver.define('getUserPrefs', async ({ context }) => {
  const { accountId } = context;

  if (!accountId) {
    throw new Error('Không xác định được người dùng.');
  }

  const stored = await kvs.get(prefsKey(accountId));

  if (stored === undefined) {
    return { ...DEFAULT_V2_PREFS };
  }

  if (isV1Prefs(stored)) {
    return migrateToV2(stored);
  }

  return {
    theme: ALLOWED_THEMES.has(stored.theme) ? stored.theme : DEFAULT_V2_PREFS.theme,
    showAvatar:
      typeof stored.showAvatar === 'boolean' ? stored.showAvatar : DEFAULT_V2_PREFS.showAvatar,
    locale: ALLOWED_LOCALES.has(stored.locale) ? stored.locale : DEFAULT_V2_PREFS.locale,
    notifications:
      typeof stored.notifications === 'boolean'
        ? stored.notifications
        : DEFAULT_V2_PREFS.notifications,
    version: PREFS_VERSION,
  };
});

resolver.define('saveUserPrefs', async ({ payload, context }) => {
  const { accountId } = context;
  const { theme, showAvatar, locale, notifications } = payload || {};

  if (!accountId) {
    throw new Error('Không xác định được người dùng.');
  }

  if (!ALLOWED_THEMES.has(theme)) {
    throw new Error('Theme không hợp lệ.');
  }

  if (typeof showAvatar !== 'boolean') {
    throw new Error('Giá trị showAvatar không hợp lệ.');
  }

  if (!ALLOWED_LOCALES.has(locale)) {
    throw new Error('Locale không hợp lệ.');
  }

  if (typeof notifications !== 'boolean') {
    throw new Error('Giá trị notifications không hợp lệ.');
  }

  const value = {
    theme,
    showAvatar,
    locale,
    notifications,
    version: PREFS_VERSION,
  };

  await kvs.set(prefsKey(accountId), value);
  return { success: true, prefs: value };
});

resolver.define('seedV1UserPrefs', async ({ context }) => {
  const { accountId } = context;

  if (!accountId) {
    throw new Error('Không xác định được người dùng.');
  }

  const v1Data = { theme: 'dark', showAvatar: true };
  await kvs.set(prefsKey(accountId), v1Data);

  return { success: true, seeded: v1Data };
});

resolver.define('deleteUserPrefs', async ({ context }) => {
  const { accountId } = context;

  if (!accountId) {
    throw new Error('Không xác định được người dùng.');
  }

  await kvs.delete(prefsKey(accountId));
  return { success: true };
});

export const handler = resolver.getDefinitions();
