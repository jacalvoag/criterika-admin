import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@fontsource-variable/plus-jakarta-sans';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/shell.css';

const container = document.getElementById('root');
if (!container) throw new Error('No se encontró el contenedor raíz.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
