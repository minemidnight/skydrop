import { Card, CardContent, cn } from '@skydrop/ui';
import { User, Heart, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';

import { env } from '~/lib/env';

interface Profile {
  name: string | null;
  email: string;
}

function ProfileSidebar({ profile }: { profile: Profile }) {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center px-3 py-2 text-left rounded-md w-full',
      isActive
        ? 'bg-blue-50 text-blue-700 font-semibold'
        : 'text-gray-700 hover:bg-gray-50'
    );

  return (
    <Card>
      <CardContent className="p-6 text-center">
        <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="h-12 w-12 text-blue-600" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900">
          {profile.name ?? profile.email}
        </h2>
        <p className="text-gray-500 text-sm">{profile.email}</p>
      </CardContent>
      <nav className="p-4 space-y-1">
        <NavLink to="/profile" end className={navLinkClass}>
          <User className="h-4 w-4 mr-3" />
          Overview
        </NavLink>
        <NavLink to="/profile/saved" className={navLinkClass}>
          <Heart className="h-4 w-4 mr-3" />
          Saved Dropzones
        </NavLink>
        <NavLink to="/profile/settings" className={navLinkClass}>
          <Settings className="h-4 w-4 mr-3" />
          Settings
        </NavLink>
      </nav>
    </Card>
  );
}


export default function ProfileLayout() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUserProfile = async () => {
      setLoading(true);
      try {
        const apiUrl = env.VITE_API_URL;
        const response = await fetch(`${apiUrl}/api/profile/me`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to load profile');
        const data = await response.json();
        setProfile(data);
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setLoading(false);
      }
    };

    loadUserProfile();
  }, []);

  if (loading || !profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="text-center text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <ProfileSidebar profile={profile} />
        </div>
        <div className="lg:col-span-3">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
