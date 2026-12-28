import { createFormatter, createTranslator, NextIntlClientProvider } from 'next-intl';
import messages from '../../messages/en.json';

// For tests of server pages: next-intl/server's functions on the real messages, and the provider their
// client and shared components read from.
export const intlServer = {
  getTranslations: async (namespace?: string) => createTranslator({ locale: 'en', messages, namespace: namespace as never, timeZone: 'UTC' }),
  getFormatter: async () => createFormatter({ locale: 'en', timeZone: 'UTC' }),
  getLocale: async () => 'en',
};

export function WithIntl({ children }: { children: React.ReactNode }) {
  return <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">{children}</NextIntlClientProvider>;
}
