import type { Prisma } from '@skydrop/db';
import { AuditAction, SubmissionStatus } from '@skydrop/types';

export interface RecordSubmissionTransitionInput {
  tx: Prisma.TransactionClient;
  submissionId: string;
  previousStatus: SubmissionStatus | null;
  nextStatus: SubmissionStatus;
  actorId?: string | null;
  actorEmail?: string | null;
  metadata?: SubmissionTransitionMetadata;
  auditAction?: AuditAction;
  auditDetails?: SubmissionTransitionMetadata;
}

type SubmissionTransitionMetadata = Record<string, unknown>;

const toJsonValue = (
  value?: SubmissionTransitionMetadata
): Prisma.InputJsonValue | undefined => {
  if (!value) {
    return undefined;
  }

  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
};

export async function recordSubmissionStatusTransition({
  tx,
  submissionId,
  previousStatus,
  nextStatus,
  actorId,
  actorEmail,
  metadata,
  auditAction,
  auditDetails,
}: RecordSubmissionTransitionInput): Promise<void> {
  const serializedMetadata = toJsonValue(metadata);
  const serializedDetails = toJsonValue({
    previousStatus,
    nextStatus,
    ...(auditDetails ?? {}),
  });
  const serializedAuditDetails = toJsonValue(auditDetails);

  await tx.dropzoneSubmissionEvent.create({
    data: {
      submissionId,
      previousStatus,
      nextStatus,
      actorId: actorId ?? null,
      actorEmail: actorEmail ?? null,
      ...(serializedMetadata !== undefined
        ? { metadata: serializedMetadata }
        : {}),
    },
  });

  const baseAuditLog: Prisma.AuditLogCreateArgs['data'] = {
    action: AuditAction.SUBMISSION_STATUS_CHANGED,
    userId: actorId ?? null,
    resourceType: 'DropzoneSubmission',
    resourceId: submissionId,
  };

  if (serializedDetails !== undefined) {
    baseAuditLog.details = serializedDetails;
  }

  if (serializedMetadata !== undefined) {
    baseAuditLog.metadata = serializedMetadata;
  }

  await tx.auditLog.create({ data: baseAuditLog });

  if (auditAction && auditAction !== AuditAction.SUBMISSION_STATUS_CHANGED) {
    const additionalAuditLog: Prisma.AuditLogCreateArgs['data'] = {
      action: auditAction,
      userId: actorId ?? null,
      resourceType: 'DropzoneSubmission',
      resourceId: submissionId,
    };

    if (serializedAuditDetails !== undefined) {
      additionalAuditLog.details = serializedAuditDetails;
    }

    if (serializedMetadata !== undefined) {
      additionalAuditLog.metadata = serializedMetadata;
    }

    await tx.auditLog.create({ data: additionalAuditLog });
  }
}
