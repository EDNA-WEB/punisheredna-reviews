import SourceTrail from '@/components/article/SourceTrail';
import { ownerId, rememberOwnerNetwork } from '@/lib/trackView';
import type { Metadata, Viewport } from 'next';
import { Oswald, Poppins, Inter, Newsreader, Libre_Franklin } from 'next/font/google';
import { cookies, headers } from 'next/headers';
import { detectTvMode } from '@/lib/tvMode';
import './globals.css';
import './premiera.css';
import './kf.css';
import './press.css';
import Providers from './providers';
import { TranslationProvider } from '@/components/TranslationProvider';
import { getDictionary, getUserLanguage } from '@/lib/i18n';
import SiteWallpaper from '@/components/SiteWallpaper';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import SiteChrome from '@/components/SiteChrome';
import {englishInterface} from '@/lib/englishInterface';
import EdHeader from '@/components/ed/EdHeader';
import EdFooter from '@/components/ed/EdFooter';
import Logo from '@/components/Logo';
import GuestSiteCount from '@/components/GuestSiteCount';
import GuestShell from '@/components/GuestShell';

import TvNavigation from '@/components/TvNavigation';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import TvModeToggle from '@/components/TvModeToggle';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isActiveMember } from '@/lib/membership';

import { safeJsonLd } from '@/lib/jsonLd';

// Stránky, kde neprihlásený vidí len samotný formulár (bez navigácie webu).
const GUEST_SHELL_PATHS = ['/sdilet'];
const display = Poppins({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-display',
  weight: ['600', '700', '800']
});
const edSerif = Newsreader({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-ed-serif',
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic']
});
const edSans = Libre_Franklin({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-ed-sans',
  weight: ['400', '500', '600', '700', '800']
});
const press = Oswald({ subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700'], variable: '--font-press' });
const body = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-body',
  weight: ['400', '500', '600', '700']
});

// Vynúti dynamické (server-side, nie statické) vykresľovanie pri každej HTTP požiadavke.
export const dynamic = 'force-dynamic';

import { siteUrl } from '@/lib/publicSite';

export async function generateViewport(): Promise<Viewport> {
  const isTv = await detectTvMode();
  // Mnohé Smart TV prehliadače nesprávne vyhodnotia "width=device-width" a
  // spustia namiesto desktopového rozloženia mobilné (malá "layout" šírka
  // napriek veľkej fyzickej obrazovke). Pri TV preto vynútime pevnú,
  // dostatočne širokú šírku pohľadu — web sa tak vždy vykreslí presne v
  // rovnakom (desktopovom) režime, aký pozná z počítača.
  return {
    themeColor: '#0F1013',
    width: isTv ? 1280 : 'device-width',
    initialScale: 1
  };
}

export const metadata: Metadata = {
  robots: { 'max-image-preview': 'large' },
  metadataBase: new URL(siteUrl),
  title: { default: 'KrálFilmu.cz — novinky ze světa filmu a seriálů', template: '%s | KrálFilmu.cz' },
  description: 'KrálFilmu.cz — novinky ze světa filmu a seriálů, box office, žebříčky a premiéry v kinech i na VOD, herci, tvůrci a diskuze.',
  manifest: '/manifest.json?v=purple3',
  icons: {
    icon: [
      { url: '/favicon.ico?v=purple3', sizes: '16x16 32x32 48x48' },
      { url: '/favicon.svg?v=purple3', type: 'image/svg+xml' },
      { url: '/icon-192.png?v=purple3', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png?v=purple3', sizes: '512x512', type: 'image/png' }
    ],
    apple: '/apple-touch-icon.png?v=purple3'
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'KrálFilmu'
  },
  alternates: {
    types: { 'application/rss+xml': [{ url: '/feed.xml', title: 'KrálFilmu.cz — Novinky (RSS)' }] }
  },
  openGraph: {
    siteName: 'KrálFilmu.cz',
    type: 'website',
    locale: 'cs_CZ',
    images: [{ url: '/og-image.png?v=purple3', width: 1200, height: 630, alt: 'KrálFilmu.cz' }]
  },
  twitter: { card: 'summary_large_image', images: ['/og-image.png?v=purple3'] }
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get('theme')?.value === 'dark' ? 'dark' : '';

  // Steam téma už nie je manuálne prepínateľná cez "?theme=steam" (to by
  // obchádzalo exkluzivitu) — je to teraz automaticky nová podoba TMAVÉHO
  // režimu pre Golden Ticket členov. Neplatiaci v tmavom režime vidia
  // pôvodnú, jednoduchú čiernu tému.
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.id === ownerId) await rememberOwnerNetwork().catch(()=>{});
  // Web je verejný: neprihlásený vidí celý web s navigáciou. Len prihlásenie,
  // registrácia, obnova hesla a zdieľaný článok majú samostatnú obálku (GuestShell).
  const currentPath = (await headers()).get('x-pathname') || '';
  const guestShell = !session && GUEST_SHELL_PATHS.some((p) => currentPath === p || currentPath.startsWith(p + '/'));
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  // Vypočítané NEZÁVISLE od aktuálneho theme cookie — potrebné aj v svetlom
  // režime, aby prepínacie tlačidlo na klientovi vedelo OKAMŽITE (bez čakania
  // na obnovenie zo servera), či má pri prepnutí na tmavý režim rovno pridať
  // aj Steam paletu, namiesto krátkeho bliknutia obyčajnej čiernej.
  const hasSteamEligibility = isAdmin || (await isActiveMember((session?.user as any)?.id));
  const isMember = theme === 'dark' && hasSteamEligibility;
  const themeVariant = isMember ? 'theme-steam' : '';

  const international = currentPath==='/en'||currentPath.startsWith('/en/');
  const country=(await headers()).get('x-vercel-ip-country')||'';
  const language = international?'en':await getUserLanguage();
  const dict = await getDictionary(language);

  const isTv = await detectTvMode();

  return (
    <html
      lang={language}
      className={`${theme} ${themeVariant} ${isTv ? 'tv-mode' : ''}`.trim()}
      data-steam-eligible={hasSteamEligibility ? 'true' : 'false'}
    >
      <head>
        {/* Next.js generuje z "appleWebApp" v metadata len starší, Apple-špecifický
            tag "apple-mobile-web-app-capable" — moderné prehliadače (aj Chrome)
            odporúčajú popri ňom aj tento novší, štandardizovaný ekvivalent. */}
        <meta name="mobile-web-app-capable" content="yes" />
        <script
          nonce={(await headers()).get('x-nonce') ?? undefined}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'KrálFilmu.cz',
              url: siteUrl,
              potentialAction: {
                '@type': 'SearchAction',
                target: `${siteUrl}/filmy?q={search_term_string}`,
                'query-input': 'required name=search_term_string'
              }
            })
          }}
        />
      </head>
      <body className={`kf-press ${press.variable} ${display.variable} ${body.variable} ${edSerif.variable} ${edSans.variable} font-body text-ink overflow-x-hidden`}>
        <ServiceWorkerRegister />
        <TvModeToggle />
        <TranslationProvider dict={international?{...dict,...englishInterface}:dict}>
          <Providers>
            {international?children:!guestShell ? (
              // V administrácii sa verejná obálka skryje (components/SiteChrome.tsx).
              <SiteChrome
                top={
                  <>
                    <TvNavigation />
                    <EdHeader />
                  </>
                }
                footer={<EdFooter foreign={/^[A-Z]{2}$/.test(country)&&!['CZ','SK','XX'].includes(country)}/> }
              >
                {children}
              </SiteChrome>
            ) : (
              // Neprihlásený na prihlásení / registrácii / obnove hesla: formulár v strede.
              // Na zdieľanom článku (/sdilet/…) len samotný článok (components/GuestShell.tsx).
              <GuestShell wallpaper={<SiteWallpaper />} count={<GuestSiteCount />}>
                {children}
              </GuestShell>
            )}
            <SourceTrail />
            <CookieConsentBanner en={international} />
          </Providers>
        </TranslationProvider>
      </body>
    </html>
  );
}
