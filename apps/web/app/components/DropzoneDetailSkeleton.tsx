import { Card, CardContent, CardHeader } from '@skydrop/ui';

export function DropzoneDetailSkeleton() {
  return (
    <div className="animate-pulse">
      {/* Header Skeleton */}
      <div className="h-10 bg-gray-200 rounded-md w-3/4 mb-2" />
      <div className="h-6 bg-gray-200 rounded-md w-1/2 mb-8" />

      {/* Key Stats Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="h-28 bg-gray-200 rounded-lg" />
        <div className="h-28 bg-gray-200 rounded-lg" />
        <div className="h-28 bg-gray-200 rounded-lg" />
        <div className="h-28 bg-gray-200 rounded-lg" />
      </div>

      {/* Main Content Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <div className="h-6 bg-gray-200 rounded-md w-1/4 mb-4" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded-md w-full" />
                <div className="h-4 bg-gray-200 rounded-md w-full" />
                <div className="h-4 bg-gray-200 rounded-md w-3/4" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="h-6 bg-gray-200 rounded-md w-1/3 mb-4" />
            </CardHeader>
            <CardContent>
              <div className="h-96 bg-gray-200 rounded-md w-full" />
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-1 space-y-8">
          <Card>
            <CardHeader>
              <div className="h-6 bg-gray-200 rounded-md w-1/2 mb-4" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="h-5 bg-gray-200 rounded-md w-full" />
                <div className="h-5 bg-gray-200 rounded-md w-full" />
                <div className="h-5 bg-gray-200 rounded-md w-2/3" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="h-6 bg-gray-200 rounded-md w-1/2 mb-4" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="h-10 bg-gray-200 rounded-md w-full" />
                <div className="h-10 bg-gray-200 rounded-md w-full" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
