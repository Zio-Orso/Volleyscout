import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import App from './App.tsx';
import './index.css';
import {requestPersistentStorage} from './utils/storage';

registerSW({
  immediate: true,
});

// Chiede ad Android di non cancellare i dati dell'app quando libera spazio.
void requestPersistentStorage();

createRoot(document.getElementById('root')!).render(<App />);
