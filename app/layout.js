import './globals.css';
import Tabs from './components/Tabs.js';

export const metadata = {
  title: 'Coupon du jour',
  description: 'Coupon de paris football de 2 sélections par jour, basé sur un modèle statistique et la comparaison des cotes.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Coupon du jour', statusBarStyle: 'default' },
};
export const viewport = { themeColor: '#00a862', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@500;700&display=swap" />
      </head>
      <body>
        {children}
        <Tabs />
      </body>
    </html>
  );
}
