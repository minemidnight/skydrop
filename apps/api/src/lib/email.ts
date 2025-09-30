import { logger } from '@skydrop/shared';
import { SubmissionStatus } from '@skydrop/types';
import { Resend } from 'resend';

import { serverConfig } from '../config';

let resendClient: Resend | null = null;

const getResendClient = () => {
  if (!serverConfig.email.resendApiKey) {
    return null;
  }

  resendClient ??= new Resend(serverConfig.email.resendApiKey);

  return resendClient;
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

interface SendEmailOptions {
  to: string[];
  subject: string;
  html: string;
  text: string;
  logContext: Record<string, unknown>;
  successMessage: string;
  failureMessage: string;
}

const sendTransactionalEmail = async (
  options: SendEmailOptions
): Promise<boolean> => {
  const client = getResendClient();
  const fromAddress = serverConfig.email.from;

  if (!client || !fromAddress) {
    logger.warn(
      {
        ...options.logContext,
        hasApiKey: Boolean(serverConfig.email.resendApiKey),
        hasFromAddress: Boolean(fromAddress),
      },
      'Resend is not fully configured; skipped sending transactional email.'
    );
    return false;
  }

  try {
    const result = await client.emails.send({
      from: fromAddress,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    logger.info(options.logContext, options.successMessage);
    return true;
  } catch (error) {
    logger.error(
      { ...options.logContext, error },
      options.failureMessage
    );
    throw error;
  }
};

export interface MagicLinkEmailPayload {
  email: string;
  token: string;
  verificationUrl: string;
  expiresAt: Date;
}

export async function sendMagicLinkEmail(
  payload: MagicLinkEmailPayload
): Promise<void> {
  const minutesUntilExpiry = Math.max(
    1,
    Math.round((payload.expiresAt.getTime() - Date.now()) / (60 * 1000))
  );

  const emailSent = await sendTransactionalEmail({
    to: [payload.email],
    subject: 'Your SkyDrop sign-in link',
    html: `<!doctype html>
<html>
  <body>
    <p>Hi there,</p>
    <p>Use the secure link below to sign in to SkyDrop:</p>
    <p><a href="${payload.verificationUrl}">Sign in to SkyDrop</a></p>
    <p>This link expires in ${minutesUntilExpiry} minute${
        minutesUntilExpiry === 1 ? '' : 's'
      }.</p>
    <p>If you did not request this link you can safely ignore this email.</p>
  </body>
</html>`,
    text: `Use this link to sign in to SkyDrop: ${
      payload.verificationUrl
    }\n\nThe link expires in ${minutesUntilExpiry} minute${
      minutesUntilExpiry === 1 ? '' : 's'
    }.\n\nIf you did not request this link you can ignore this message.`,
    logContext: { email: payload.email },
    successMessage: 'Magic link email sent successfully via Resend.',
    failureMessage: 'Failed to send magic link email via Resend.',
  });

  if (!emailSent && serverConfig.env !== 'production') {
    logger.info(
      {
        email: payload.email,
        verificationUrl: payload.verificationUrl,
      },
      'Magic link available for development use.'
    );
  }
}

export interface SubmissionReceiptEmailPayload {
  submissionId: string;
  dropzoneName: string;
  submitterEmail: string;
  submitterName?: string | null;
  message?: string | null;
}

export async function sendSubmissionReceiptEmail(
  payload: SubmissionReceiptEmailPayload
): Promise<void> {
  const nameSegment = payload.submitterName
    ? ` ${escapeHtml(payload.submitterName)}`
    : '';
  const dropzoneName = escapeHtml(payload.dropzoneName);
  const htmlMessage = payload.message
    ? `<p><strong>Your note:</strong> ${escapeHtml(payload.message)}</p>`
    : '';
  const textMessage = payload.message
    ? `\nYour note: ${payload.message}`
    : '';

  await sendTransactionalEmail({
    to: [payload.submitterEmail],
    subject: 'We received your SkyDrop submission',
    html: `<!doctype html>
<html>
  <body>
    <p>Hi${nameSegment || ''},</p>
    <p>Thanks for submitting <strong>${dropzoneName}</strong> to SkyDrop.</p>
    <p>Our moderation team will review the details and follow up shortly.</p>
    <p><strong>Submission ID:</strong> ${escapeHtml(payload.submissionId)}</p>
    ${htmlMessage}
    <p>Blue skies,<br />The SkyDrop Team</p>
  </body>
</html>`,
    text: `Hi${nameSegment},\n\nThanks for submitting ${
      payload.dropzoneName
    } to SkyDrop. Our moderation team will review the details and follow up shortly.\n\nSubmission ID: ${
      payload.submissionId
    }${textMessage}\n\nBlue skies,\nThe SkyDrop Team`,
    logContext: {
      submissionId: payload.submissionId,
      email: payload.submitterEmail,
    },
    successMessage: 'Submission receipt email sent successfully.',
    failureMessage: 'Failed to send submission receipt email.',
  });
}

export interface SubmissionAdminAlertEmailPayload {
  submissionId: string;
  dropzoneName: string;
  submitterEmail: string;
  recipients: string[];
  submitterName?: string | null;
  message?: string | null;
  country?: string;
  region?: string | null;
  city?: string | null;
}

export async function sendSubmissionAdminAlertEmail(
  payload: SubmissionAdminAlertEmailPayload
): Promise<void> {
  const recipients = Array.from(
    new Set(
      payload.recipients
        .map(recipient => recipient.trim())
        .filter(recipient => recipient.length > 0)
    )
  );

  if (recipients.length === 0) {
    logger.warn(
      {
        submissionId: payload.submissionId,
      },
      'No admin recipients configured for submission alert email.'
    );
    return;
  }

  const submitterLabel = payload.submitterName
    ? `${escapeHtml(payload.submitterName)} &lt;${escapeHtml(payload.submitterEmail)}&gt;`
    : escapeHtml(payload.submitterEmail);

  const locationParts = [payload.city, payload.region, payload.country]
    .filter(Boolean)
    .join(', ');

  const htmlLocation = locationParts
    ? `<p><strong>Location:</strong> ${escapeHtml(locationParts)}</p>`
    : '';
  const htmlMessage = payload.message
    ? `<p><strong>Submitter note:</strong> ${escapeHtml(payload.message)}</p>`
    : '';

  const textLines = [
    `Submission ID: ${payload.submissionId}`,
    `Dropzone: ${payload.dropzoneName}`,
    `Submitter: ${payload.submitterName ? `${payload.submitterName} <${payload.submitterEmail}>` : payload.submitterEmail}`,
  ];

  if (locationParts) {
    textLines.push(`Location: ${locationParts}`);
  }

  if (payload.message) {
    textLines.push(`Submitter note: ${payload.message}`);
  }

  await sendTransactionalEmail({
    to: recipients,
    subject: `New dropzone submission: ${payload.dropzoneName}`,
    html: `<!doctype html>
<html>
  <body>
    <p>A new dropzone submission requires review.</p>
    <p><strong>Submission ID:</strong> ${escapeHtml(payload.submissionId)}</p>
    <p><strong>Dropzone:</strong> ${escapeHtml(payload.dropzoneName)}</p>
    <p><strong>Submitter:</strong> ${submitterLabel}</p>
    ${htmlLocation}
    ${htmlMessage}
    <p>Please sign in to the admin dashboard to review.</p>
  </body>
</html>`,
    text: `A new dropzone submission requires review.\n${textLines.join('\n')}\nPlease sign in to the admin dashboard to review.`,
    logContext: {
      submissionId: payload.submissionId,
      recipients,
    },
    successMessage: 'Submission admin alert email sent successfully.',
    failureMessage: 'Failed to send submission admin alert email.',
  });
}

export interface SubmissionStatusEmailPayload {
  submissionId: string;
  dropzoneName: string;
  submitterEmail: string;
  status: SubmissionStatus;
  decisionNote?: string | null;
}

export async function sendSubmissionStatusEmail(
  payload: SubmissionStatusEmailPayload
): Promise<void> {
  const subjectByStatus: Record<SubmissionStatus, string> = {
    [SubmissionStatus.PENDING]: `Your SkyDrop submission is pending review`,
    [SubmissionStatus.APPROVED]: `Your SkyDrop submission was approved`,
    [SubmissionStatus.REJECTED]: `Update on your SkyDrop submission`,
  };

  const statusMessageByStatus: Record<SubmissionStatus, string> = {
    [SubmissionStatus.PENDING]:
      'Our team is still reviewing your submission. You will receive an update shortly.',
    [SubmissionStatus.APPROVED]:
      'Great news! Your submission has been approved and will be published shortly.',
    [SubmissionStatus.REJECTED]:
      'We were unable to approve your submission. Please see the note below for more details.',
  };

  const decisionNoteHtml = payload.decisionNote
    ? `<p><strong>Reviewer note:</strong> ${escapeHtml(payload.decisionNote)}</p>`
    : '';
  const decisionNoteText = payload.decisionNote
    ? `\nReviewer note: ${payload.decisionNote}`
    : '';

  await sendTransactionalEmail({
    to: [payload.submitterEmail],
    subject: subjectByStatus[payload.status],
    html: `<!doctype html>
<html>
  <body>
    <p>Hi there,</p>
    <p>Status update for <strong>${escapeHtml(
      payload.dropzoneName
    )}</strong>:</p>
    <p>${escapeHtml(statusMessageByStatus[payload.status])}</p>
    ${decisionNoteHtml}
    <p>Submission ID: ${escapeHtml(payload.submissionId)}</p>
    <p>Blue skies,<br />The SkyDrop Team</p>
  </body>
</html>`,
    text: `Hi there,\n\nStatus update for ${payload.dropzoneName}: ${
      statusMessageByStatus[payload.status]
    }.\nSubmission ID: ${payload.submissionId}${decisionNoteText}\n\nBlue skies,\nThe SkyDrop Team`,
    logContext: {
      submissionId: payload.submissionId,
      email: payload.submitterEmail,
      status: payload.status,
    },
    successMessage: 'Submission status email sent successfully.',
    failureMessage: 'Failed to send submission status email.',
  });
}
