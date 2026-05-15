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
  Textfield,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const LANG_OPTIONS = [
  { label: 'Tiếng Việt', value: 'vi' },
  { label: 'English', value: 'en' },
];

const DEFAULT_SETTINGS = {
  language: 'vi',
  showAvatar: true,
  itemsPerPage: 25,
};

const mergeSettings = (raw) => {
  const n = Number(raw?.itemsPerPage);
  return {
    language: LANG_OPTIONS.some((o) => o.value === raw?.language)
      ? raw.language
      : DEFAULT_SETTINGS.language,
    showAvatar:
      typeof raw?.showAvatar === 'boolean' ? raw.showAvatar : DEFAULT_SETTINGS.showAvatar,
    itemsPerPage:
      Number.isInteger(n) && n >= 1 && n <= 100 ? n : DEFAULT_SETTINGS.itemsPerPage,
  };
};

const App = () => {
  const context = useProductContext();
  const accountId = context?.accountId;

  const [language, setLanguage] = useState(DEFAULT_SETTINGS.language);
  const [showAvatar, setShowAvatar] = useState(DEFAULT_SETTINGS.showAvatar);
  const [itemsPerPage, setItemsPerPage] = useState(String(DEFAULT_SETTINGS.itemsPerPage));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savedAt, setSavedAt] = useState(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await invoke('getUserSettings', { accountId });
      const merged = mergeSettings(result?.settings);
      setLanguage(merged.language);
      setShowAvatar(merged.showAvatar);
      setItemsPerPage(String(merged.itemsPerPage));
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
    if (!accountId) return;
    const n = parseInt(String(itemsPerPage).trim(), 10);
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      setError('Số items/trang phải là số nguyên từ 1 đến 100.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const { savedAt: at } = await invoke('saveUserSettings', {
        accountId,
        language,
        showAvatar,
        itemsPerPage: n,
      });
      setSavedAt(at);
      await load();
    } catch (e) {
      setError(e?.message ?? 'Không lưu được.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!accountId) return;
    setResetting(true);
    setError(null);
    try {
      await invoke('deleteUserSettings', { accountId });
      setLanguage(DEFAULT_SETTINGS.language);
      setShowAvatar(DEFAULT_SETTINGS.showAvatar);
      setItemsPerPage(String(DEFAULT_SETTINGS.itemsPerPage));
      setSavedAt(null);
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

  const langValue = LANG_OPTIONS.find((o) => o.value === language) ?? LANG_OPTIONS[0];

  return (
    <Stack space="space.200">
      <Heading as="h3">Cài đặt Cá nhân</Heading>
      <Text size="small" color="color.text.subtle">
        {`Mỗi người dùng một bản ghi KVS; key hiện tại: user-settings:${accountId}`}
      </Text>

      {error ? (
        <SectionMessage appearance="error" title="Lỗi">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}

      {savedAt ? (
        <SectionMessage appearance="success" title="Đã lưu">
          <Text>
            Đã lưu lúc{' '}
            {new Date(savedAt).toLocaleString('vi-VN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </Text>
        </SectionMessage>
      ) : null}

      <Form onSubmit={handleSave}>
        <Stack space="space.200">
          <FormSection>
            <Stack space="space.150">
              <Stack space="space.050">
                <Label labelFor="user-settings-language">Ngôn ngữ ưa thích</Label>
                <Select
                  id="user-settings-language"
                  name="language"
                  options={LANG_OPTIONS}
                  value={langValue}
                  onChange={(opt) => setLanguage(opt?.value ?? DEFAULT_SETTINGS.language)}
                />
              </Stack>

              <Checkbox
                label="Hiển thị avatar"
                value="showAvatar"
                isChecked={showAvatar}
                onChange={({ isChecked }) => setShowAvatar(isChecked)}
              />

              <Stack space="space.050">
                <Label labelFor="user-settings-items">Số items/trang</Label>
                <Textfield
                  id="user-settings-items"
                  name="itemsPerPage"
                  type="number"
                  min={1}
                  max={100}
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(String(e.target.value ?? ''))}
                />
              </Stack>
            </Stack>
          </FormSection>

          <FormFooter>
            <Stack space="space.100">
              <Button
                type="submit"
                appearance="primary"
                isDisabled={saving || resetting}
                isLoading={saving}
              >
                Lưu
              </Button>
              <Button
                type="button"
                appearance="subtle"
                onClick={handleReset}
                isDisabled={saving || resetting}
                isLoading={resetting}
              >
                Reset về mặc định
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
