import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://myhanson.com',
  redirects: {
    '/card-preview/apps/': '/apps/',
    '/card-preview/apps/[slug]': '/apps/[slug]',
    '/notes/': '/blog/',
    '/notes/corelocation-course-heading/': '/blog/corelocation-course-heading/',
  },
  devToolbar: {
    enabled: false,
  },
});
