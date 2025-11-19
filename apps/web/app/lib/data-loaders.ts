import {
  dropzonePreviewSchema,
  dropzoneSchema,
  type DropzonePreview,
} from '@skydrop/types';
import { z } from 'zod';

import { getSession } from '~/lib/auth';
import { env } from '~/lib/env';

const MARKER_FETCH_LIMIT = 1000;
const DEFAULT_LIST_LIMIT = 20;
const CACHE_TTL_MS = 30_000;

const dropzoneCollectionResponseSchema = z.object({
  data: z.array(z.unknown()),
  meta: z
    .object({
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
      hasMore: z.boolean(),
    })
    .optional(),
});

const dropzoneMarkerSchema = dropzoneSchema.pick({
  id: true,
  name: true,
  latitude: true,
  longitude: true,
});

type DropzoneMarker = z.infer<typeof dropzoneMarkerSchema>;

interface DropzoneCollectionBaseResult {
  previews: DropzonePreview[];
  markers: DropzoneMarker[];
  total: number;
  error: DropzoneCollectionError | null;
}

interface CacheEntry {
  promise: Promise<DropzoneCollectionBaseResult>;
  expiresAt: number;
}

export interface DropzoneCollectionError {
  status: number;
  message: string;
}

export interface DropzoneCollectionResult {
  dropzones: DropzonePreview[];
  markers: DropzoneMarker[];
  meta: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  error: DropzoneCollectionError | null;
}

const dropzoneCollectionCache = new Map<string, CacheEntry>();

function createCacheKey(params: URLSearchParams): string {
  const sorted = new URLSearchParams();
  const entries = Array.from(params.entries()).sort((a, b) => {
    if (a[0] === b[0]) {
      return a[1].localeCompare(b[1]);
    }
    return a[0].localeCompare(b[0]);
  });

  for (const [key, value] of entries) {
    sorted.append(key, value);
  }

  return sorted.toString();
}

function parseLimit(rawLimit: string | null): number {
  if (!rawLimit) return DEFAULT_LIST_LIMIT;
  const parsed = Number.parseInt(rawLimit, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_LIST_LIMIT;
  }
  return Math.min(parsed, MARKER_FETCH_LIMIT);
}

function parseOffset(rawOffset: string | null): number {
  if (!rawOffset) return 0;
  const parsed = Number.parseInt(rawOffset, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

function buildRequestParams(params: URLSearchParams): URLSearchParams {
  const requestParams = new URLSearchParams();

  params.forEach((value, key) => {
    if (key === 'view') {
      return;
    }
    requestParams.append(key, value);
  });

  requestParams.set('limit', String(MARKER_FETCH_LIMIT));
  requestParams.set('offset', '0');

  return requestParams;
}

async function fetchDropzoneCollection(
  requestParams: URLSearchParams
): Promise<DropzoneCollectionBaseResult> {
  const apiUrl = env.VITE_API_URL;
  const url = `${apiUrl}/api/dropzones?${requestParams.toString()}`;

  try {
    const response = await fetch(url);
    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        payload && typeof (payload as { error?: unknown }).error === 'string'
          ? ((payload as { error: string }).error ?? 'Failed to fetch dropzones')
          : 'Failed to fetch dropzones';

      return {
        previews: [],
        markers: [],
        total: 0,
        error: { status: response.status, message },
      };
    }

    const parsed = dropzoneCollectionResponseSchema.safeParse(payload);

    if (!parsed.success) {
      return {
        previews: [],
        markers: [],
        total: 0,
        error: {
          status: 500,
          message: 'Invalid dropzone data received',
        },
      };
    }

    const { data, meta } = parsed.data;

    const previews: DropzonePreview[] = [];
    const markers: DropzoneMarker[] = [];

    for (const entry of data) {
      const parsedDropzone = dropzoneSchema.safeParse(entry);

      if (!parsedDropzone.success) {
        continue;
      }

      const dropzone = parsedDropzone.data;

      previews.push(dropzonePreviewSchema.parse(dropzone));
      markers.push(dropzoneMarkerSchema.parse(dropzone));
    }

    // If data was returned but all entries were invalid, treat as error
    if (data.length > 0 && previews.length === 0) {
      return {
        previews: [],
        markers: [],
        total: 0,
        error: {
          status: 500,
          message: 'Invalid dropzone data received',
        },
      };
    }

    return {
      previews,
      markers,
      total: meta?.total ?? previews.length,
      error: null,
    };
  } catch (error) {
    return {
      previews: [],
      markers: [],
      total: 0,
      error: {
        status: 0,
        message:
          error instanceof Error
            ? error.message
            : 'Unknown error fetching dropzones',
      },
    };
  }
}

export async function loadDropzoneCollection(
  params: URLSearchParams
): Promise<DropzoneCollectionResult> {
  const baseParams = new URLSearchParams(params);
  const listLimit = parseLimit(baseParams.get('limit'));
  const listOffset = parseOffset(baseParams.get('offset'));
  const requestParams = buildRequestParams(baseParams);
  const cacheKey = createCacheKey(requestParams);

  const now = Date.now();
  const cached = dropzoneCollectionCache.get(cacheKey);

  let basePromise: Promise<DropzoneCollectionBaseResult>;
  if (cached && cached.expiresAt > now) {
    basePromise = cached.promise;
  } else {
    basePromise = fetchDropzoneCollection(requestParams);
    dropzoneCollectionCache.set(cacheKey, {
      promise: basePromise,
      expiresAt: now + CACHE_TTL_MS,
    });
  }

  const baseResult = await basePromise;

  if (baseResult.error) {
    return {
      dropzones: [],
      markers: [],
      meta: {
        total: 0,
        limit: listLimit,
        offset: listOffset,
        hasMore: false,
      },
      error: baseResult.error,
    };
  }

  const dropzones = baseResult.previews.slice(
    listOffset,
    listOffset + listLimit
  );

  const total = baseResult.total;

  return {
    dropzones,
    markers: [...baseResult.markers],
    meta: {
      total,
      limit: listLimit,
      offset: listOffset,
      hasMore: listOffset + listLimit < total,
    },
    error: null,
  };
}

export function clearDropzoneCollectionCache() {
  dropzoneCollectionCache.clear();
}

export async function loadSavedDropzoneIds(request: Request) {
  try {
    const session = await getSession(request);
    const user = session?.user ?? null;
    if (!user) return [];

    const apiUrl = env.VITE_API_URL;
    const response = await fetch(`${apiUrl}/api/saved`, {
      headers: { Cookie: request.headers.get('Cookie') ?? '' },
    });
    if (!response.ok) return [];
    const savedDropzones = (await response.json()) as { id: string }[];
    return savedDropzones.map(dz => dz.id);
  } catch (error) {
    // If getSession fails or returns undefined, just return empty array
    return [];
  }
}
