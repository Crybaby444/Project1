'use client';

import { LOCALES, NameSchema, UsernameSchema, type Locale, type PublicUser } from '@yoyo/shared';
import { useLocale, useTranslations } from 'next-intl';
import { z } from 'zod';
import { FormError } from '@/components/auth/FormError';
import { RetryAfterNotice } from '@/components/auth/RetryAfterNotice';
import { ThemeSelect } from '@/components/theme/ThemeSelect';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { INPUT_CLASS, TEXTAREA_CLASS } from '@/components/ui/inputs';
import { useToast } from '@/components/ui/Toast';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useApiForm } from '@/lib/forms/use-api-form';
import { unwrap } from '@/lib/session/api-error';
import { useApiClient, useSession } from '@/lib/session/SessionProvider';
import { SettingsSection } from './SettingsSection';
import { ConsentTicks, UsernameStatus } from '@/components/auth/IdentityFields';

const ABOUT_MAX = 500;

/** The editable profile (the API turns an empty city or about into "none"). */
const ProfileFormSchema = z.object({
  name: NameSchema,
  username: UsernameSchema,
  /** The two ticks, asked once from accounts that have not given them (Google sign-ups, older accounts). */
  adult: z.boolean(),
  dataConsent: z.boolean(),
  city: z.string().trim().max(60),
  about: z.string().trim().max(ABOUT_MAX),
  locale: z.enum(LOCALES),
});

/** Settings → Profile: name, city, about, language (PATCH /me), and the theme. */
export function ProfileForm({ user }: { user: PublicUser }) {
  const t = useTranslations('settings.profile');
  const tAuth = useTranslations('auth');
  const tLanguage = useTranslations('language');
  const pageLocale = useLocale();
  const client = useApiClient();
  const { setUser } = useSession();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();

  const { form, submit, formError, retryInSeconds, busy, disabled, fieldError } = useApiForm(
    ProfileFormSchema,
    {
      defaultValues: {
        name: user.name,
        username: user.username ?? '',
        adult: false,
        dataConsent: false,
        city: user.city ?? '',
        about: user.about ?? '',
        locale: user.locale,
      },
      onSubmit: async (values) => {
        const languageChanged = values.locale !== form.formState.defaultValues?.locale;
        const { adult, dataConsent, username, ...rest } = values;
        const body = {
          ...rest,
          ...(username !== (user.username ?? '') ? { username } : {}),
          ...(adult && !user.adultConfirmed ? { adult: true as const } : {}),
          ...(dataConsent && !user.dataConsent ? { dataConsent: true as const } : {}),
        };
        const { user: saved } = await unwrap(client.PATCH('/api/v1/me', { body }));
        setUser(saved);
        form.reset({
          name: saved.name,
          username: saved.username ?? '',
          adult: false,
          dataConsent: false,
          city: saved.city ?? '',
          about: saved.about ?? '',
          locale: saved.locale,
        });
        // A newly chosen language is the confirmation itself: the page comes back in it. Saving other
        // fields never moves the page, even when the account language differs from this page's.
        if (languageChanged && saved.locale !== pageLocale)
          router.replace(pathname, { locale: saved.locale as Locale });
        else toast.show(t('saved'));
      },
    },
  );
  const aboutLength = (form.watch('about') ?? '').length;

  return (
    <div className="stack-sheets">
      <SettingsSection title={t('title')}>
        <form noValidate onSubmit={submit} className="grid gap-5 @3xl:grid-cols-2 @3xl:gap-x-6">
          <div className="empty:hidden @3xl:col-span-2">
            <FormError message={formError} />
            <RetryAfterNotice seconds={retryInSeconds} />
          </div>
          <Field label={t('name')} error={fieldError('name')}>
            <input
              type="text"
              autoComplete="name"
              maxLength={60}
              className={INPUT_CLASS}
              {...form.register('name')}
            />
          </Field>
          <div className="flex flex-col gap-1.5">
            <Field
              label={tAuth('fields.username')}
              hint={tAuth('register.usernameHint')}
              error={fieldError('username')}
            >
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={21}
                className={INPUT_CLASS}
                {...form.register('username')}
              />
            </Field>
            <UsernameStatus username={form.watch('username') ?? ''} current={user.username} />
          </div>
          {user.adultConfirmed && user.dataConsent ? null : (
            <div className="@3xl:col-span-2">
              <ConsentTicks
                show={{ adult: !user.adultConfirmed, dataConsent: !user.dataConsent }}
                adult={{ input: form.register('adult'), error: fieldError('adult') }}
                dataConsent={{ input: form.register('dataConsent'), error: fieldError('dataConsent') }}
              />
            </div>
          )}
          <Field label={t('city')} hint={t('cityHint')} error={fieldError('city')}>
            <input
              type="text"
              autoComplete="address-level2"
              maxLength={60}
              className={INPUT_CLASS}
              {...form.register('city')}
            />
          </Field>
          <Field label={t('language')} hint={t('languageHint')} error={fieldError('locale')}>
            <Select
              name="locale"
              value={form.watch('locale')}
              onChange={(next) => form.setValue('locale', next as Locale, { shouldDirty: true })}
              options={LOCALES.map((locale) => ({ value: locale, label: tLanguage(locale), lang: locale }))}
            />
          </Field>
          <div className="flex flex-col gap-1 @3xl:col-span-2">
            <Field label={t('about')} hint={t('aboutHint')} error={fieldError('about')}>
              <textarea
                rows={4}
                maxLength={ABOUT_MAX}
                className={TEXTAREA_CLASS}
                {...form.register('about')}
              />
            </Field>
            <p className="self-end text-sm tabular-nums">
              {aboutLength} / {ABOUT_MAX}
            </p>
          </div>
          <Button
            type="submit"
            size="lg"
            loading={busy}
            disabled={disabled}
            className="justify-self-start @3xl:col-span-2"
          >
            {t('save')}
          </Button>
        </form>
      </SettingsSection>
      <SettingsSection title={t('appearance')}>
        <ThemeSelect />
      </SettingsSection>
    </div>
  );
}
