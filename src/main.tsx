import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {themes, defaultThemeSlug} from '../astryx-themes';
import ThemeShowcase from './pages/theme-showcase';
import BacklogReview from './pages/backlog-review';

// The backlog review prototype is the default page; #showcase shows the theme.
const Page =
  window.location.hash === '#showcase' ? ThemeShowcase : BacklogReview;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]}>
      <Page />
    </Theme>
  </StrictMode>,
);
