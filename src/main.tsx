import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {themes, defaultThemeSlug} from '../astryx-themes';
import ThemeShowcase from './pages/theme-showcase';
import BacklogReview from './pages/backlog-review';
import BacklogReviewV1 from './pages/backlog-review-v1';

// The backlog review prototype is the default page. #v1 shows the frozen
// version 1 for comparison; #showcase shows the theme.
const PAGES: Record<string, () => React.ReactNode> = {
  '#v1': BacklogReviewV1,
  '#showcase': ThemeShowcase,
};
const Page = PAGES[window.location.hash] ?? BacklogReview;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]}>
      <Page />
    </Theme>
  </StrictMode>,
);
