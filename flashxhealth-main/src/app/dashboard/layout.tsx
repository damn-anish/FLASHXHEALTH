import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'User Health Vault | FlashXHealth',
  description:
    'Securely manage your FlashXHealth emergency profile vitals, emergency contacts, medications, and medical records.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
