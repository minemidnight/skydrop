import { Card } from '@skydrop/ui';

export function DropzoneDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-10 bg-gray-200 rounded-md w-3/4 mb-2" />
      <div className="h-6 bg-gray-200 rounded-md w-1/2 mb-8" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <Card className="p-6">
            <div className="h-6 bg-gray-200 rounded-md w-1/4 mb-4" />
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded-md w-full" />
              <div className="h-4 bg-gray-200 rounded-md w-full" />
              <div className="h-4 bg-gray-200 rounded-md w-3/4" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="h-6 bg-gray-200 rounded-md w-1/3 mb-4" />
            <div className="h-48 bg-gray-200 rounded-md w-full" />
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <div className="h-6 bg-gray-200 rounded-md w-1/2 mb-4" />
            <div className="space-y-3">
              <div className="h-5 bg-gray-200 rounded-md w-full" />
              <div className="h-5 bg-gray-200 rounded-md w-full" />
              <div className="h-5 bg-gray-200 rounded-md w-2/3" />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
