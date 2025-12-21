import type {Metadata} from 'next';

export const metadata: Metadata = {
  title: 'Login - TaxControl ECSA',
  description: 'Inicia sesión o regístrate en TaxControl ECSA.',
};

export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
