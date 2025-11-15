/**
 * Safe cleanup utilities to prevent test isolation issues
 */

import { prisma } from '@skydrop/db';

/**
 * Safely delete a record, ignoring "not found" errors
 */
export async function safeDelete<T>(
  deleteOperation: () => Promise<T>
): Promise<void> {
  try {
    await deleteOperation();
  } catch (error) {
    // Ignore "record not found" errors - record was already deleted or doesn't exist
    // This is fine in test cleanup
  }
}

/**
 * Safely delete many records, ignoring errors
 */
export async function safeDeleteMany<T>(
  deleteOperation: () => Promise<T>
): Promise<void> {
  try {
    await deleteOperation();
  } catch (error) {
    // Ignore any deletion errors in cleanup
  }
}

/**
 * Clean up test user and all related data
 */
export async function cleanupTestUser(userId: string | undefined) {
  if (!userId) return;

  try {
    // Delete related records first
    await safeDeleteMany(() => prisma.review.deleteMany({ where: { userId } }));
    await safeDeleteMany(() => prisma.savedDropzone.deleteMany({ where: { userId } }));
    await safeDeleteMany(() => prisma.session.deleteMany({ where: { userId } }));
    await safeDeleteMany(() => prisma.magicLinkToken.deleteMany({ where: { userId } }));
    await safeDeleteMany(() => prisma.auditLog.deleteMany({ where: { userId } }));
    await safeDeleteMany(() => prisma.payment.deleteMany({ where: { userId } }));
    await safeDeleteMany(() => prisma.subscription.deleteMany({ where: { userId } }));

    // Finally delete the user
    await safeDelete(() => prisma.user.delete({ where: { id: userId } }));
  } catch (error) {
    // Ignore any cleanup errors
  }
}

/**
 * Clean up test dropzone and all related data
 */
export async function cleanupTestDropzone(dropzoneId: string | undefined) {
  if (!dropzoneId) return;

  try {
    // Delete related records first
    await safeDeleteMany(() => prisma.weatherData.deleteMany({ where: { dropzoneId } }));
    await safeDeleteMany(() => prisma.review.deleteMany({ where: { dropzoneId } }));
    await safeDeleteMany(() => prisma.savedDropzone.deleteMany({ where: { dropzoneId } }));
    await safeDeleteMany(() => prisma.dropzoneSubmission.deleteMany({ where: { dropzoneId } }));

    // Finally delete the dropzone
    await safeDelete(() => prisma.dropzone.delete({ where: { id: dropzoneId } }));
  } catch (error) {
    // Ignore any cleanup errors
  }
}
