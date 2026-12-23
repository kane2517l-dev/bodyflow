import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Precache only production builds over a secure origin. Waiting updates activate
// after existing tabs close so an older tab never loses its matching chunks.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
    // The application remains usable online if installation is blocked.
  });
}
