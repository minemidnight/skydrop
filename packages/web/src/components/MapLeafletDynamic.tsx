'use client';

import React from 'react';
import dynamic from 'next/dynamic';

// Dynamic import with no SSR to avoid window/document issues
const MapLeaflet = dynamic(() => import('./MapLeaflet'), {
  ssr: false,
  loading: () => (
    <div className="h-[480px] w-full overflow-hidden rounded-md border bg-gray-100 flex items-center justify-center">
      <div className="text-gray-600">Loading map...</div>
    </div>
  ),
});

export default MapLeaflet;
