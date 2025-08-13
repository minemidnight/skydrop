# Task: Integrate Vercel Blob Storage

## Objective
Connect the existing Vercel Blob storage to the application's image handling system for dropzone logos, user avatars, and review photos.

## Current State
- **Assets**: Vercel Blob storage is provisioned but not integrated
- **Code**: Existing `ImageProcessor` class in `src/lib/image-optimization.ts`
- **Need**: Dropzone logos, user avatars, review photos, marketing assets

## Scope
- Integrate Vercel Blob with existing `ImageProcessor`
- Create upload API routes for different image types
- Add image management to admin panel
- Ensure easy migration path to other blob providers (S3, R2) later

## Deliverables
1. **Blob service wrapper**: Abstraction layer over Vercel Blob
2. **Upload API routes**: `/api/upload/dropzone-logo`, `/api/upload/avatar`
3. **Admin interface**: Image upload/management in admin panel
4. **Image optimization**: Connect blob storage to existing optimization pipeline
5. **Migration strategy**: Document how to switch providers later

## Acceptance Criteria
- [ ] Dropzone operators can upload logos via admin panel
- [ ] Images are automatically optimized (WebP, AVIF, multiple sizes)
- [ ] Blob URLs are properly integrated with existing image components
- [ ] Upload progress indicators work
- [ ] Image deletion/replacement works
- [ ] Proper error handling for upload failures
- [ ] Images are served with proper caching headers

## Technical Implementation
```typescript
// New blob service abstraction
interface BlobService {
  upload(file: File, path: string): Promise<string>
  delete(url: string): Promise<void>
  getUrl(path: string): string
}

// API routes
POST /api/upload/dropzone-logo
POST /api/upload/avatar
POST /api/upload/review-photo
DELETE /api/upload/[...path]
```

## File Structure
```
src/lib/
├── blob/
│   ├── vercel-blob.ts     # Vercel Blob implementation
│   ├── types.ts           # Blob service interface
│   └── index.ts           # Export unified interface
src/app/api/upload/
├── dropzone-logo/route.ts
├── avatar/route.ts
└── review-photo/route.ts
```

## Migration Strategy
- Abstract blob operations behind interface
- Environment variable controls which provider to use
- Easy swap: `BLOB_PROVIDER=vercel|s3|r2`

## Estimated Effort
**4-6 hours** - Integration with existing systems

## Dependencies
- Vercel Blob storage already provisioned
- Existing `ImageProcessor` class

## Success Metrics
- Images upload successfully to Vercel Blob
- Optimized images are generated and served
- Admin panel has working image management
- No vendor lock-in (easy to migrate providers)