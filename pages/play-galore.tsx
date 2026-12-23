import type { NextPage } from 'next';
import { EmbedPage } from '../components/embed-page';

const PlayGalore: NextPage = () => (
  <EmbedPage name="Galore" description="Horde survival game" src="/galore/index.html" />
);

export default PlayGalore;
