import { Footer, Layout, Navbar } from 'nextra-theme-docs';
import { Banner, Head } from 'nextra/components';
import { getPageMap } from 'nextra/page-map';
import 'nextra-theme-docs/style.css';

export const metadata = {
  title: 'SkyDrop Documentation',
  description:
    'Comprehensive documentation for SkyDrop - the skydiving dropzone directory',
  keywords: ['skydiving', 'dropzones', 'documentation', 'kubernetes', 'nextjs'],
  authors: [{ name: 'SkyDrop Team' }],
  openGraph: {
    title: 'SkyDrop Documentation',
    description:
      'Comprehensive documentation for SkyDrop - the skydiving dropzone directory',
    type: 'website',
  },
};

const banner = (
  <Banner storageKey="skydrop-docs">
    🚀 Comprehensive documentation for SkyDrop infrastructure and development
  </Banner>
);

const navbar = (
  <Navbar
    logo={
      <span style={{ fontWeight: 'bold', fontSize: '1.2em' }}>🚀 SkyDrop</span>
    }
    projectLink="https://github.com/minemidnight/skydrop"
  />
);

const footer = (
  <Footer>
    <div>
      MIT {new Date().getFullYear()} © SkyDrop.
    </div>
  </Footer>
);

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <Head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="theme-color" content="#000000" />
      </Head>
      <body>
        <Layout
          banner={banner}
          navbar={navbar}
          pageMap={await getPageMap()}
          docsRepositoryBase="https://github.com/minemidnight/skydrop/tree/main/docs"
          footer={footer}
        >
          {children}
        </Layout>
      </body>
    </html>
  );
}
