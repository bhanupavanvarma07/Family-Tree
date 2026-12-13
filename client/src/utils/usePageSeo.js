import { useEffect } from 'react';

/**
 * Updates document title, meta description, and robots directives per route
 * so private trees, invite tokens, and auth pages stay noindex while the landing page is indexable.
 */
export function usePageSeo({
  title,
  description,
  robots = 'index, follow',
}) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }

    if (description) {
      let descEl = document.querySelector('meta[name="description"]');
      if (!descEl) {
        descEl = document.createElement('meta');
        descEl.setAttribute('name', 'description');
        document.head.appendChild(descEl);
      }
      descEl.setAttribute('content', description);
    }

    if (robots) {
      let robotsEl = document.querySelector('meta[name="robots"]');
      if (!robotsEl) {
        robotsEl = document.createElement('meta');
        robotsEl.setAttribute('name', 'robots');
        document.head.appendChild(robotsEl);
      }
      robotsEl.setAttribute('content', robots);
    }
  }, [title, description, robots]);
}
