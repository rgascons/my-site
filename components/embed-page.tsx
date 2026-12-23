import Head from 'next/head';
import styles from '../styles/Index.module.css';
import { Header } from './header';

interface EmbedPageProps {
  name: string;
  description: string;
  src: string;
}

export const EmbedPage = ({ name, description, src }: EmbedPageProps) => {
  return (
    <div className={styles.embedPage}>
      <Head>
        <title>{`${name} - Ricard Gascons`}</title>
        <meta name="description" content={description} />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <Header compact />
      <iframe src={src} title={name} className={styles.embedFrame} />
    </div>
  );
};
