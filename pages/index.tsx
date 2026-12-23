import { useState } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import styles from '../styles/Index.module.css';
import translations from './translations.json';
import { Header, type Language } from '../components/header';

interface Project {
  name: string;
  description: string;
  repo: string;
  demo?: { href: string; label: string };
}

const projects: Project[] = [
  {
    name: 'Rauxa',
    description: 'Generates Catalan grammar tasks for testing and training LLMs. Written in Python.',
    repo: 'https://github.com/rgascons/rauxa',
  },
  {
    name: 'Causeway',
    description: 'Isometric horde roguelite set across four ruined maps. Written in TypeScript and drawn on a plain canvas.',
    repo: 'https://github.com/rgascons/causeway',
    demo: { href: '/play-causeway', label: 'Play' },
  },
  {
    name: 'Galore',
    description: 'Horde survival game with some roguelite elements. Based on Phaser, with a thin React layer on top.',
    repo: 'https://github.com/rgascons/galore',
    demo: { href: '/play-galore', label: 'Play' },
  },
  {
    name: 'Pisos Barcelona',
    description: 'Barcelona apartment price tracker. Built with React, Recharts, and the Penotariado API.',
    repo: 'https://github.com/rgascons/query-pisos',
    demo: { href: '/view-pisos', label: 'View' },
  },
  {
    name: 'Symphony',
    description: 'Simple music player app written in React, Tailwind, and tRPC.',
    repo: 'https://github.com/rgascons/symphony',
  },
  {
    name: 'Cmm',
    description: 'Cmm is a C++ interpreter that can be embedded in the browser.',
    repo: 'https://github.com/jutge-org/cmm',
  },
];

const Home: NextPage = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [translation, setTranslation] = useState<typeof translations['en']>(translations[language]);
    
  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setTranslation(translations[lang]);
  };

  return (
    <div className={styles.container}>
      <Head>
        <title>Ricard Gascons</title>
        <meta name="description" content="Personal portfolio" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <Header handleLanguageChange={handleLanguageChange} language={language} />
        <section>
          <h2 className={styles.subtitle}>{translation.about}</h2>
          <ul className={styles.list}>
            <li>{translation.location}</li>
            <li>{translation.hobbies}</li>
          </ul>
        </section>
        <section>
          <h2 className={styles.subtitle}>{translation.work}</h2>
          <ul className={styles.list}>
            <li>{translation.role}</li>
            <li>{translation.experience}</li>
            <li>{translation.systems}</li>
          </ul>
        </section>
        <section>
          <h2 className={styles.subtitle}>{translation.projects}</h2>
          <ul className={styles.projects}>
            {projects.map(({ name, description, repo, demo }) => (
              <li key={name} className={styles.project}>
                <h3 className={styles.projectName}>
                  <a href={repo}>{name}</a>
                </h3>
                <p className={styles.projectDescription}>{description}</p>
                {demo && (
                  <Link href={demo.href}>
                    <a className={styles.demoLink} aria-label={`${demo.label} ${name}`}>
                      {demo.label}
                    </a>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
};

export default Home;
