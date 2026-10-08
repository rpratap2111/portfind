// Renders pages to HTML at build time (see prerender.mjs), so their text is
// in the HTML itself for search engines and link previews.
import { StrictMode } from 'react';
import { renderToString, renderToStaticMarkup } from 'react-dom/server';
import App from './App.jsx';
import { GuidePage, GuidesIndex, guideScript } from './guides/GuidePage.jsx';

export { guides, UPDATED } from './guides/guides.js';
export { guideScript };

export function render() {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// Guide pages aren't hydrated, so they're rendered without React's markers.
export function renderGuide(slug) {
  return renderToStaticMarkup(<GuidePage slug={slug} />);
}

export function renderGuidesIndex() {
  return renderToStaticMarkup(<GuidesIndex />);
}
