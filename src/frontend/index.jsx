import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Button,
  Checkbox,
  Form,
  FormFooter,
  FormSection,
  Heading,
  Label,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const THEME_OPTIONS = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

const LOCALE_OPTIONS = [
  { label: 'Tiếng Việt', value: 'vi' },
  { label: 'English', value: 'en' },
];

const DEFAULT_PREFS = {
  theme: 'light',
  showAvatar: true,
  locale: 'vi',
  notifications: true,
  version: 2,
};

const App = () => {
  const context = useProductContext();
  const accountId = context?.accountId;

  const [theme, setTheme] = useState(DEFAULT_PREFS.theme);
  const [showAvatar, setShowAvatar] = useState(DEFAULT_PREFS.showAvatar);
  const [locale, setLocale] = useState(DEFAULT_PREFS.locale);
  const [notifications, setNotifications] = useState(DEFAULT_PREFS.notifications);
  const [version, setVersion] = useState(DEFAULT_PREFS.version);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [resetting, setResetting] = useState(false);

  const applyPrefs = (prefs) => {
    setTheme(prefs?.theme ?? DEFAULT_PREFS.theme);
    setShowAvatar(
      typeof prefs?.showAvatar === 'boolean' ? prefs.showAvatar : DEFAULT_PREFS.showAvatar,
    );
    setLocale(prefs?.locale ?? DEFAULT_PREFS.locale);
    setNotifications(
      typeof prefs?.notifications === 'boolean'
        ? prefs.notifications
        : DEFAULT_PREFS.notifications,
    );
    setVersion(prefs?.version ?? DEFAULT_PREFS.version);
  };

  const load = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const prefs = await invoke('getUserPrefs');
      applyPrefs(prefs);
    } catch (e) {
      setError(e?.message ?? 'Không tải được cài đặt.');
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    if (accountId) load();
  }, [accountId, load]);

  const handleSave = async () => {
    setError(null);
    setInfo(null);
    setSaving(true);
    try {
      const { prefs } = await invoke('saveUserPrefs', {
        theme,
        showAvatar,
        locale,
        notifications,
      });
      applyPrefs(prefs);
      setInfo('Đã lưu v2. Data cũ (theme, showAvatar) được giữ nguyên.');
    } catch (e) {
      setError(e?.message ?? 'Không lưu được.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedV1 = async () => {
    setError(null);
    setInfo(null);
    setSeeding(true);
    try {
      await invoke('seedV1UserPrefs');
      const prefs = await invoke('getUserPrefs');
      applyPrefs(prefs);
      setInfo(
        'Đã seed v1 { theme: dark, showAvatar: true }. getUserPrefs trả về v2 với locale/notifications mặc định.',
      );
    } catch (e) {
      setError(e?.message ?? 'Không seed được v1 data.');
    } finally {
      setSeeding(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setError(null);
    setInfo(null);
    try {
      await invoke('deleteUserPrefs');
      applyPrefs(DEFAULT_PREFS);
      setInfo('Đã xóa prefs trong storage.');
    } catch (e) {
      setError(e?.message ?? 'Không reset được.');
    } finally {
      setResetting(false);
    }
  };

  if (!context || !accountId) {
    return <Spinner size="medium" label="Đang tải ngữ cảnh..." />;
  }

  if (loading) {
    return <Spinner size="medium" label="Đang tải cài đặt..." />;
  }

  const themeValue = THEME_OPTIONS.find((o) => o.value === theme) ?? THEME_OPTIONS[0];
  const localeValue = LOCALE_OPTIONS.find((o) => o.value === locale) ?? LOCALE_OPTIONS[0];

  return (
    <Stack space="space.200">
      <Heading as="h3">User Preferences (v1 → v2 migration)</Heading>
      <Text size="small" color="color.text.subtle">
        {`Key: user-pref:${accountId} | version hiện tại: ${version}`}
      </Text>

      {error ? (
        <SectionMessage appearance="error" title="Lỗi">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}

      {info ? (
        <SectionMessage appearance="information" title="Kết quả test">
          <Text>{info}</Text>
        </SectionMessage>
      ) : null}

      <Form onSubmit={handleSave}>
        <Stack space="space.200">
          <FormSection>
            <Stack space="space.150">
              <Stack space="space.050">
                <Label labelFor="prefs-theme">Theme</Label>
                <Select
                  id="prefs-theme"
                  name="theme"
                  options={THEME_OPTIONS}
                  value={themeValue}
                  onChange={(opt) => setTheme(opt?.value ?? DEFAULT_PREFS.theme)}
                />
              </Stack>

              <Checkbox
                label="Hiển thị avatar (showAvatar)"
                value="showAvatar"
                isChecked={showAvatar}
                onChange={({ isChecked }) => setShowAvatar(isChecked)}
              />

              <Stack space="space.050">
                <Label labelFor="prefs-locale">Locale</Label>
                <Select
                  id="prefs-locale"
                  name="locale"
                  options={LOCALE_OPTIONS}
                  value={localeValue}
                  onChange={(opt) => setLocale(opt?.value ?? DEFAULT_PREFS.locale)}
                />
              </Stack>

              <Checkbox
                label="Bật thông báo (notifications)"
                value="notifications"
                isChecked={notifications}
                onChange={({ isChecked }) => setNotifications(isChecked)}
              />
            </Stack>
          </FormSection>

          <FormFooter>
            <Stack space="space.100">
              <Button
                type="submit"
                appearance="primary"
                isDisabled={saving || seeding || resetting}
                isLoading={saving}
              >
                Lưu v2 (saveUserPrefs)
              </Button>
              <Button
                type="button"
                appearance="default"
                onClick={handleSeedV1}
                isDisabled={saving || seeding || resetting}
                isLoading={seeding}
              >
                Test: Seed v1 data
              </Button>
              <Button
                type="button"
                appearance="subtle"
                onClick={handleReset}
                isDisabled={saving || seeding || resetting}
                isLoading={resetting}
              >
                Xóa prefs
              </Button>
            </Stack>
          </FormFooter>
        </Stack>
      </Form>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
