import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Order Smart Emergency ID Card (₹299) | FlashXHealth Store',
  description:
    'Order your FlashXHealth Contactless Emergency Health Card for ₹299 or Family 4-Pack for ₹899. NTAG213 NFC chip + laser-etched QR code. Pan-India delivery with live tracking.',
  openGraph: {
    title: 'Order Smart Emergency ID Card (₹299) | FlashXHealth Store',
    description:
      'Order your FlashXHealth Contactless Emergency Health Card for ₹299. NTAG213 NFC chip + laser-etched QR code. Pan-India delivery with live tracking.',
    url: 'https://flashxhealth.com/store',
  },
  alternates: {
    canonical: 'https://flashxhealth.com/store',
  },
};

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
