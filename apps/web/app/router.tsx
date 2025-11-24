import { Toaster } from '@skydrop/ui';
import { Suspense } from 'react';
import { createBrowserRouter, createRoutesFromElements, Route, Outlet } from 'react-router-dom';

import { Header } from '~/components/Header';
import { TopLoader } from '~/components/TopLoader';
import { AuthProvider } from '~/lib/auth';

// Import all routes
import Home from '~/routes/home';
import DropzoneDetail from '~/routes/dropzone.$id';
import DropzonesByCountry from '~/routes/country.$country';
import DropzonesByRegion from '~/routes/country.$country.$region';
import ForDropzones from '~/routes/for-dropzones';
import Submit from '~/routes/submit';
import Login from '~/routes/login';
import AdminLayout from '~/routes/admin';
import AdminIndex from '~/routes/admin.index';
import AdminSubmissions from '~/routes/admin.submissions';
import AdminReviews from '~/routes/admin.reviews';
import ProtectedLayout from '~/routes/_protected';
import ProfileLayout from '~/routes/profile';
import ProfileIndex from '~/routes/profile.index';
import ProfileSaved from '~/routes/profile.saved';

function RootLayout() {
  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col">
        <TopLoader />
        <Suspense fallback={<Header locations={{}} />}>
          <Header locations={{}} />
        </Suspense>
        <main className="flex-grow">
          <Outlet />
        </main>
        <footer className="bg-gray-800 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
            <p className="text-base text-gray-400">
              &copy; {new Date().getFullYear()} SkyDrop. All rights reserved.
            </p>
          </div>
        </footer>
        <Toaster />
      </div>
    </AuthProvider>
  );
}

export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RootLayout />}>
      <Route path="/" element={<Home />} />
      <Route path="/dropzone/:id" element={<DropzoneDetail />} />
      <Route path="/country/:country" element={<DropzonesByCountry />} />
      <Route path="/country/:country/:region" element={<DropzonesByRegion />} />
      <Route path="/for-dropzones" element={<ForDropzones />} />
      <Route path="/submit" element={<Submit />} />
      <Route path="/login" element={<Login />} />

      {/* Protected routes */}
      <Route element={<ProtectedLayout />}>
        <Route path="/profile" element={<ProfileLayout />}>
          <Route index element={<ProfileIndex />} />
          <Route path="saved" element={<ProfileSaved />} />
        </Route>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminIndex />} />
          <Route path="submissions" element={<AdminSubmissions />} />
          <Route path="reviews" element={<AdminReviews />} />
        </Route>
      </Route>
    </Route>
  )
);
