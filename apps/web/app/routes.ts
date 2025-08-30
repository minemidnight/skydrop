import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('health', 'routes/health.ts'),
  route('dropzone/:id', 'routes/dropzone.$id.tsx'),
  route('for-dropzones', 'routes/for-dropzones.tsx'),
  route('submit', 'routes/submit.tsx'),
  route('login', 'routes/login.tsx'),
  route('verify-email', 'routes/verify-email.tsx'),
  route('logout', 'routes/logout.tsx'),

  // SEO Landing Pages
  route('country/:country', 'routes/country.$country.tsx'),
  route('country/:country/:region', 'routes/country.$country.$region.tsx'),

  // Resource routes (actions only, no UI)
  route('action/toggle-saved', 'routes/action.toggle-saved.ts'),
  route('action/create-review', 'routes/action.create-review.ts'),

  // Protected Routes
  route('_protected', 'routes/_protected.tsx', [
    route('profile', 'routes/profile.tsx', [
      index('routes/profile.index.tsx'),
      route('saved', 'routes/profile.saved.tsx'),
      route('history', 'routes/profile.history.tsx'),
      route('settings', 'routes/profile.settings.tsx'),
    ]),
    // Corrected Admin routing structure
    route('admin', 'routes/admin.tsx', [
      index('routes/admin.index.tsx'),
      route('reviews', 'routes/admin.reviews.tsx'),
      route('submissions', 'routes/admin.submissions.tsx'),
    ]),
  ]),
] satisfies RouteConfig;
