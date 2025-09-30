import type { DropzonePreview } from '@skydrop/types';
import { Badge, Button, Card, cn } from '@skydrop/ui';
import { CheckCircle, Heart, MapPin } from 'lucide-react';
import { Link, useFetcher } from 'react-router-dom';

import { useAuth } from '~/lib/auth';

interface DropzoneCardProps {
  dropzone: DropzonePreview;
  isInitiallySaved: boolean;
}

export function DropzoneCard({
  dropzone,
  isInitiallySaved,
}: DropzoneCardProps) {
  const { user } = useAuth();
  const fetcher = useFetcher();

  const isSaved = fetcher.formData
    ? fetcher.formData.get('saved') === 'true'
    : isInitiallySaved;

  const locationLabel =
    [dropzone.city, dropzone.region, dropzone.country]
      .filter((part): part is string => Boolean(part))
      .join(', ') || dropzone.country;

  const description =
    dropzone.description ??
    'Explore this dropzone to learn more about its offerings.';

  return (
    <Card className="p-4 flex flex-col hover:shadow-lg transition-shadow duration-300">
      <div className="flex-grow">
        <div className="flex justify-between items-start mb-2">
          <Link
            to={`/dropzone/${dropzone.id}`}
            className="font-semibold text-gray-900 hover:text-blue-600 transition-colors text-lg"
          >
            {dropzone.name}
          </Link>
        </div>
        <div className="flex items-center text-gray-500 text-sm mb-3">
          <MapPin className="h-4 w-4 mr-1.5 flex-shrink-0" />
          <span>{locationLabel}</span>
        </div>

        <p className="text-gray-600 text-sm mb-4 line-clamp-2 h-10">
          {description}
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          {dropzone.hasAff && (
            <Badge variant="secondary">
              <CheckCircle className="h-3 w-3 mr-1.5 text-green-500" />
              AFF Program
            </Badge>
          )}
          {dropzone.isYearRound && (
            <Badge variant="secondary">
              <CheckCircle className="h-3 w-3 mr-1.5 text-green-500" />
              Open Year-Round
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-auto pt-3 border-t border-gray-100 flex justify-between items-center">
        <Button asChild variant="link" className="p-0 h-auto text-blue-600">
          <Link to={`/dropzone/${dropzone.id}`}>View Details</Link>
        </Button>

        {user && (
          <fetcher.Form method="post" action="/action/toggle-saved">
            <input type="hidden" name="dropzoneId" value={dropzone.id} />
            <input type="hidden" name="saved" value={String(!isSaved)} />
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              className={cn(
                'h-8 w-8 text-gray-400 hover:text-red-500',
                isSaved && 'text-red-500'
              )}
              aria-label={isSaved ? 'Unsave dropzone' : 'Save dropzone'}
            >
              <Heart className={cn('h-5 w-5', isSaved && 'fill-current')} />
            </Button>
          </fetcher.Form>
        )}
      </div>
    </Card>
  );
}
