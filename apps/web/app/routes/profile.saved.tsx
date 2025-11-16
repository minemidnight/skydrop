import { useEffect, useState } from 'react';

import { DropzoneCard } from '~/components/DropzoneCard';
import { env } from '~/lib/env';

export default function SavedDropzonesPage() {
  const [savedDropzones, setSavedDropzones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSavedDropzones = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${env.VITE_API_URL}/api/saved`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to load saved dropzones');
        const data = await response.json();
        setSavedDropzones(data);
      } catch (error) {
        console.error('Failed to load saved dropzones:', error);
      } finally {
        setLoading(false);
      }
    };

    loadSavedDropzones();
  }, []);

  if (loading) {
    return (
      <div>
        <h2 className="text-2xl font-bold mb-6">My Saved Dropzones</h2>
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">My Saved Dropzones</h2>
      {savedDropzones.length === 0 ? (
        <p className="text-gray-500">
          You haven't saved any dropzones yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedDropzones.map((dz: any) => (
            <DropzoneCard
              key={dz.id}
              dropzone={dz}
              isInitiallySaved={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}
