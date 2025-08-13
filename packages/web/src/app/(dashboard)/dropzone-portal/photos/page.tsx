'use client';

import { useState, useRef } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Upload,
  X,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle,
  Loader2,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';

interface Photo {
  url: string;
  index: number;
}

const MAX_PHOTOS = {
  BASIC: 5,
  FEATURED: 20,
  PREMIUM: 50,
};

export default function PhotosManagementPage() {
  const [photos, setPhotos] = useState<Photo[]>([
    { url: '/placeholder1.jpg', index: 0 },
    { url: '/placeholder2.jpg', index: 1 },
  ]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // This would come from the actual dropzone data
  const currentPlan = 'FEATURED' as keyof typeof MAX_PHOTOS;
  const maxPhotos = MAX_PHOTOS[currentPlan];

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = async (files: FileList) => {
    if (photos.length + files.length > maxPhotos) {
      toast.error(
        `You can only upload ${maxPhotos} photos with your ${currentPlan} plan`
      );
      return;
    }

    setUploading(true);
    const formData = new FormData();
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });
    formData.append('dropzoneId', 'dummy-dropzone-id'); // This would be the actual ID

    try {
      const response = await fetch('/api/upload/dropzone-photos', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        // Add new photos to state
        const newPhotos = data.urls.map((url: string, index: number) => ({
          url,
          index: photos.length + index,
        }));
        setPhotos([...photos, ...newPhotos]);
        toast.success(`Successfully uploaded ${data.uploadedCount} photos`);
      } else {
        toast.error(data.error || 'Failed to upload photos');
      }
    } catch (error) {
      toast.error('Failed to upload photos');
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async (photoToDelete: Photo) => {
    try {
      const response = await fetch(
        `/api/upload/dropzone-photos?dropzoneId=dummy-dropzone-id&photoUrl=${encodeURIComponent(photoToDelete.url)}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        setPhotos(photos.filter(photo => photo.url !== photoToDelete.url));
        toast.success('Photo deleted successfully');
      } else {
        toast.error('Failed to delete photo');
      }
    } catch (error) {
      toast.error('Failed to delete photo');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Photo Gallery</h1>
        <p className="text-gray-600">
          Showcase your dropzone with high-quality photos
        </p>
      </div>

      {/* Usage Info */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <ImageIcon className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">Photo Usage</p>
                <p className="text-sm text-gray-600">
                  {photos.length} of {maxPhotos} photos used
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={currentPlan === 'PREMIUM' ? 'default' : 'secondary'}
              >
                {currentPlan} Plan
              </Badge>
              {currentPlan !== 'PREMIUM' && (
                <Button variant="outline" size="sm" asChild>
                  <a href="/dropzone-portal/subscription">
                    Upgrade for more photos
                  </a>
                </Button>
              )}
            </div>
          </div>
          <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                photos.length / maxPhotos > 0.8 ? 'bg-amber-600' : 'bg-blue-600'
              }`}
              style={{ width: `${(photos.length / maxPhotos) * 100}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle>Upload Photos</CardTitle>
          <CardDescription>
            Drag and drop photos or click to browse
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={`
              relative border-2 border-dashed rounded-lg p-8 text-center transition-colors
              ${dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
              ${photos.length >= maxPhotos ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() =>
              photos.length < maxPhotos && fileInputRef.current?.click()
            }
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleChange}
              className="hidden"
              disabled={photos.length >= maxPhotos}
            />

            {uploading ? (
              <div className="flex flex-col items-center">
                <Loader2 className="h-12 w-12 text-blue-600 animate-spin mb-4" />
                <p className="text-gray-600">Uploading photos...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <Upload className="h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-600 mb-2">
                  Drop photos here or click to browse
                </p>
                <p className="text-sm text-gray-500">
                  Supports JPG, PNG, WebP up to 10MB each
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-start space-x-2">
            <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
            <div className="text-sm text-gray-600">
              <p className="font-medium">Photo tips:</p>
              <ul className="mt-1 space-y-1">
                <li>• Use high-quality, well-lit photos</li>
                <li>• Show aircraft, facilities, and landing areas</li>
                <li>• Include action shots of skydivers</li>
                <li>• Avoid heavily filtered or edited images</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Photo Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Current Photos</CardTitle>
          <CardDescription>
            Drag to reorder, click the X to delete
          </CardDescription>
        </CardHeader>
        <CardContent>
          {photos.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No photos uploaded yet</p>
              <Button
                className="mt-4"
                onClick={() => fileInputRef.current?.click()}
              >
                <Plus className="h-4 w-4 mr-2" />
                Upload Your First Photo
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {photos.map(photo => (
                <div key={photo.url} className="relative group">
                  <div className="aspect-w-16 aspect-h-12 bg-gray-100 rounded-lg overflow-hidden">
                    <img
                      src={photo.url}
                      alt={`Dropzone photo ${photo.index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    onClick={() => handleDeletePhoto(photo)}
                    className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Delete photo"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  {photo.index === 0 && (
                    <Badge className="absolute top-2 left-2" variant="default">
                      Main Photo
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Guidelines */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-blue-600 mr-3 mt-0.5" />
            <div>
              <h3 className="font-medium text-blue-900">Photo Guidelines</h3>
              <ul className="mt-2 text-sm text-blue-800 space-y-1">
                <li>• Photos must be relevant to your dropzone</li>
                <li>• No inappropriate or offensive content</li>
                <li>• You must own the rights to all uploaded photos</li>
                <li>• Photos may be reviewed before appearing publicly</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
