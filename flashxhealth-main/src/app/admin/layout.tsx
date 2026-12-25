import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin Verification Studio | FlashXHealth',
  description: 'Internal payment verification and physical card print studio.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
