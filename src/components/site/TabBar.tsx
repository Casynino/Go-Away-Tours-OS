import { getTranslations } from 'next-intl/server';
import { PHOTOS } from '@/lib/media';
import { getSettings, whatsappLink } from '@/lib/settings';
import { TabBarClient } from './TabBarClient';

/** Phone navigation: a fixed bottom bar below md, with a full-height "Menu" sheet for everything else. */
export async function TabBar() {
  const [settings, common] = await Promise.all([getSettings(), getTranslations('common')]);
  const { company, site } = settings;
  const photo = PHOTOS['giraffe-golden'];

  return (
    <TabBarClient
      enabledLocales={site.enabledLocales}
      contact={{
        phone: company.phone ? `tel:${company.phone.replace(/[^\d+]/g, '')}` : null,
        whatsapp: whatsappLink(settings, common('whatsapp.greeting', { name: company.name })),
        email: company.email ? `mailto:${company.email}` : null,
      }}
      photo={{ src: photo.src, alt: photo.alt }}
    />
  );
}
