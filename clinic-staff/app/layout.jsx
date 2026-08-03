import './globals.css';
import Providers from '../components/Providers';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import RouteProgress from '../components/RouteProgress';
import ButtonGlow from '../components/ButtonGlow';

export const metadata = {
  title: 'Opscare — Staff Portal',
  description: 'Doctor, nurse, receptionist, and admin portal for Opscare clinic staff.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,500;0,600;0,700;0,800;1,700&family=Manrope:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>
          <RouteProgress />
          <ButtonGlow />
          <Navbar />
          <main>
            <PageTransition>{children}</PageTransition>
          </main>
        </Providers>
      </body>
    </html>
  );
}
