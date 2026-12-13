import '@fontsource/cal-sans/400.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { HomePage } from './components/HomePage';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('index.html is missing <div id="root">');
}

// One static build, two pages. The simulator owns /simulator; every other path
// is the landing page. The query-string route predates it, so old links are
// rewritten in place instead of rendering a second view.
const SIMULATOR_PATH = '/simulator';
const { pathname, search, hash } = window.location;
const onSimulatorPath = pathname === SIMULATOR_PATH || pathname.startsWith(`${SIMULATOR_PATH}/`);
const legacyView = new URLSearchParams(search).get('view') === 'simulator';

if (legacyView && !onSimulatorPath) {
  window.history.replaceState(null, '', `${SIMULATOR_PATH}${hash}`);
}

const isSimulator = onSimulatorPath || legacyView;
if (isSimulator) document.title = 'Enolyzer — Wine Chemistry What-If Simulator';

// Both routes share one HTML document, so point the canonical and share URL at
// the route that is actually open instead of leaving every page as the landing
// page. The origin stays whatever the document was served from.
const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
const pageUrl = new URL(canonical?.href ?? window.location.origin);
pageUrl.pathname = isSimulator ? SIMULATOR_PATH : '/';
if (canonical) canonical.href = pageUrl.toString();
if (ogUrl) ogUrl.content = pageUrl.toString();

createRoot(rootElement).render(<StrictMode>{isSimulator ? <App /> : <HomePage />}</StrictMode>);
