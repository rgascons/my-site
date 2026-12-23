import type { NextPage } from 'next';
import { EmbedPage } from '../components/embed-page';

const Pisos: NextPage = () => (
  <EmbedPage
    name="Pisos Barcelona"
    description="Barcelona apartment price tracker"
    src="/pisos/index.html"
  />
);

export default Pisos;
