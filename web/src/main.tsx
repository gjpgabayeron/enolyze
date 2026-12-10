import '@fontsource/cal-sans/400.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/nunito-sans/latin-700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { HomePage } from './components/HomePage';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('index.html is missing <div id="root">');
}

// One static build, two entry views. Query routing keeps deep links working on
// the same-origin StaticFiles mount without a server-side SPA fallback.
const view = new URLSearchParams(window.location.search).get('view');
const page = view === 'simulator' ? <App /> : <HomePage />;

createRoot(rootElement).render(<StrictMode>{page}</StrictMode>);
