import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { CSPostHogProvider } from './providers';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const siteUrl = 'https://flashxhealth.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'FlashXHealth | Smart NFC & QR Emergency Medical ID Card India',
    template: '%s | FlashXHealth',
  },
  description:
    'Instant contactless emergency health card for India. First responders access your blood group, lethal drug allergies, active prescriptions, and next-of-kin SOS numbers in under 2 seconds via NFC tap or camera QR scan. No app required.',
  keywords: [
    'FlashXHealth',
    'emergency health card',
    'smart medical ID',
    'NFC medical card',
    'blood group card India',
    'emergency ID card',
    'contactless health passport',
    'NTAG213 emergency tag',
    'paramedic trauma ID',
    'emergency SOS alert card',
    'medical alert card India',
    'digital emergency passport',
    'emergency card price 299',
  ],
  authors: [{ name: 'FlashXHealth Technologies', url: siteUrl }],
  creator: 'FlashXHealth Technologies',
  publisher: 'FlashXHealth Technologies',
  formatDetection: {
    telephone: true,
    date: false,
    address: true,
    email: true,
  },
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'FlashXHealth',
    title: 'FlashXHealth | Smart NFC & QR Emergency Medical ID Card India',
    description:
      'Contactless emergency medical identity card. First responders tap or scan to view blood group, lethal drug allergies, active prescriptions, and dial emergency contacts in 2 seconds. Zero app required.',
    images: [
      {
        url: '/logo.png',
        width: 512,
        height: 512,
        alt: 'FlashXHealth Smart Emergency Medical ID Card',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FlashXHealth | Smart NFC & QR Emergency Medical ID Card India',
    description:
      'Contactless emergency health card. Unlocks vital blood group, lethal drug allergies, and emergency next-of-kin contacts in 2 seconds without an app.',
    images: ['/logo.png'],
    creator: '@flashxhealth',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/logo.png', sizes: 'any' },
      { url: '/icon.png', type: 'image/png' },
      { url: '/favicon.ico' },
    ],
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#E52538',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Structured Data (JSON-LD) for SEO and AIO
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'FlashXHealth',
        url: siteUrl,
        logo: `${siteUrl}/logo.png`,
        description:
          'Contactless smart NFC & QR emergency medical identity card providing instant lifesaving profile access to first responders across India.',
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: '+91-112',
            contactType: 'emergency',
            areaServed: 'IN',
            availableLanguage: ['en', 'hi'],
          },
        ],
        sameAs: [siteUrl],
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: 'FlashXHealth',
        description: 'Smart NFC & QR Emergency Medical Identification System',
        publisher: { '@id': `${siteUrl}/#organization` },
        inLanguage: 'en-IN',
      },
      {
        '@type': 'Product',
        '@id': `${siteUrl}/#product`,
        name: 'FlashXHealth Smart NFC Emergency Health Card',
        image: `${siteUrl}/logo.png`,
        description:
          'Physical CR80 polycarbonate emergency smart ID card embedded with an NXP NTAG213 NFC chip and dynamic laser-etched camera QR code. Instantly displays blood group, lethal drug allergies, and dials next-of-kin contacts without requiring an app.',
        brand: {
          '@type': 'Brand',
          name: 'FlashXHealth',
        },
        offers: {
          '@type': 'Offer',
          url: `${siteUrl}/store`,
          priceCurrency: 'INR',
          price: '299',
          priceValidUntil: '2027-12-31',
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@id': `${siteUrl}/#organization` },
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${siteUrl}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is FlashXHealth and how does it work?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'FlashXHealth is an emergency medical identity card equipped with an NTAG213 NFC chip and a high-contrast QR code. In an emergency, first responders or bystanders tap their smartphone against the card or scan the QR code to instantly view your blood group, severe drug allergies, active medications, and dial your emergency contacts.',
            },
          },
          {
            '@type': 'Question',
            name: 'Do paramedics or first responders need to install an app?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'No. First responders do not need to install any app or create an account. The card utilizes standard NFC NDEF protocols and opens natively in Apple Safari or Google Chrome on any smartphone in under 2 seconds.',
            },
          },
          {
            '@type': 'Question',
            name: 'How much does the FlashXHealth emergency card cost?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'The Single Emergency Card costs a one-time fee of ₹299 with Pan-India delivery. The Family 4-Pack Safeguard costs ₹899 (saving ₹297). There are zero monthly or annual subscription fees.',
            },
          },
          {
            '@type': 'Question',
            name: 'Does the FlashXHealth card require batteries or charging?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'No. The card is 100% battery-free. It draws passive power through magnetic near-field induction from the scanning smartphone, lasting for years without maintenance.',
            },
          },
          {
            '@type': 'Question',
            name: 'How is patient medical privacy protected?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'FlashXHealth utilizes a dual-layer privacy architecture. Layer 1 displays critical emergency vitals (blood group, severe allergies, emergency contacts) for immediate lifesaving trauma action. Layer 2 keeps full medical records and confidential clinical files locked behind an optional 4-digit PIN set by the cardholder.',
            },
          },
          {
            '@type': 'Question',
            name: 'What happens if a rescuer phone does not have NFC?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Every FlashXHealth card features a laser-etched high-density QR code on the physical card. Responders can scan it using any standard phone camera app to access the identical emergency triage profile.',
            },
          },
        ],
      },
    ],
  };

  return (
    <html lang="en" className={`light scroll-smooth ${plusJakartaSans.variable} ${plusJakartaSans.className}`} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/logo.png" type="image/png" />
        <link rel="shortcut icon" href="/logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                document.documentElement.classList.remove('dark');
                document.documentElement.classList.add('light');
                localStorage.setItem('fxh_theme', 'light');
              } catch (e) {}
            `,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600;1,700;1,800&display=swap"
          rel="stylesheet"
        />
        {/* Structured Data (JSON-LD) for Search Engines & AIO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className={`${plusJakartaSans.className} bg-[#ffffff] text-slate-900 min-h-screen flex flex-col antialiased selection:bg-[#E52538] selection:text-white`} style={{ fontFamily: "var(--font-plus-jakarta), 'Plus Jakarta Sans', -apple-system, sans-serif" }}>
        <CSPostHogProvider>
          <Navbar />
          <main className="flex-1">
            {children}
          </main>
          <Footer />
        </CSPostHogProvider>
      </body>
    </html>
  );
}
