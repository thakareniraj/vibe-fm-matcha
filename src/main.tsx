import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Hide the splash once the page (and hero images) are ready, but never flash it for less than ~1s
const boot = document.getElementById('boot');
if (boot) {
  const minShow = new Promise((r) => setTimeout(r, 1100));
  const pageLoaded = new Promise<void>((r) =>
    document.readyState === 'complete' ? r() : window.addEventListener('load', () => r(), { once: true })
  );
  const hardCap = new Promise((r) => setTimeout(r, 5000));
  Promise.race([Promise.all([minShow, pageLoaded]), hardCap]).then(() => {
    boot.classList.add('done');
    setTimeout(() => boot.remove(), 700);
  });
}
