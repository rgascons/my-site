import { useEffect, useRef } from 'react';
import Head from 'next/head';
import styles from '../styles/Index.module.css';
import { Header } from './header';

interface EmbedPageProps {
  name: string;
  description: string;
  src: string;
}

export const EmbedPage = ({ name, description, src }: EmbedPageProps) => {
  const frame = useRef<HTMLIFrameElement>(null);

  // Lets the app receive key presses without a click first. The load event can
  // fire before React attaches onLoad, so focus on mount as well.
  const focusFrame = () => frame.current?.focus();
  useEffect(focusFrame, []);

  return (
    <div className={styles.embedPage}>
      <Head>
        <title>{`${name} - Ricard Gascons`}</title>
        <meta name="description" content={description} />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <Header compact />
      <iframe
        ref={frame}
        src={src}
        title={name}
        className={styles.embedFrame}
        onLoad={focusFrame}
      />
    </div>
  );
};
