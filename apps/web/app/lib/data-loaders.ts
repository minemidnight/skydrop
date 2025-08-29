import { getSession } from '~/lib/auth';
import { env } from '~/lib/env';

interface Dropzone {
  id: string;
  name: string;
  description: string;
  country: string;
  region: string;
  city: string | null;
  hasAff: boolean;
  isYearRound: boolean;
  latitude: number;
  longitude: number;
}

export async function loadDropzones(params: URLSearchParams) {
  const apiUrl = env.VITE_API_URL;
  const response = await fetch(`${apiUrl}/api/dropzones?${params.toString()}`);
  if (!response.ok) {
    throw new Response('Failed to fetch dropzones', {
      status: response.status,
    });
  }
  const data = await response.json();
  return (data.data as Dropzone[]) ?? [];
}

export async function loadMarkers(params: URLSearchParams) {
  const apiUrl = env.VITE_API_URL;
  // Ensure we get all markers for the map view on landing pages
  params.set('limit', '1000');
  const response = await fetch(`${apiUrl}/api/dropzones?${params.toString()}`);
  if (!response.ok) {
    return [];
  }
  const data = await response.json();
  return (
    (data.data as Dropzone[] | undefined)
      ?.filter(dz => dz && dz.id)
      .map(dz => ({
        id: dz.id,
        name: dz.name,
        latitude: dz.latitude,
        longitude: dz.longitude,
      })) ?? []
  );
}

export async function loadSavedDropzoneIds(request: Request) {
  const { user } = await getSession(request);
  if (!user) return [];

  const apiUrl = env.VITE_API_URL;
  const response = await fetch(`${apiUrl}/api/saved`, {
    headers: { Cookie: request.headers.get('Cookie') ?? '' },
  });
  if (!response.ok) return [];
  const savedDropzones = (await response.json()) as { id: string }[];
  return savedDropzones.map(dz => dz.id);
}