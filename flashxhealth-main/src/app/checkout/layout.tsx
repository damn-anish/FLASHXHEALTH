import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Secure Checkout | FlashXHealth Emergency Card',
  description:
    'Complete your UPI payment and secure your FlashXHealth Emergency Medical ID Card. Instant verification and priority dispatch across India.',
  openGraph: {
    title: 'Secure Checkout | FlashXHealth Emergency Card',
    description:
      'Complete your UPI payment and secure your FlashXHealth Emergency Medical ID Card.',
    url: 'https://flashxhealth.com/checkout',
  },
  alternates: {
    canonical: 'https://flashxhealth.com/checkout',
  },
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
