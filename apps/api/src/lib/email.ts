import { logger } from '@skydrop/shared';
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

export interface MagicLinkEmailPayload {
  email: string;
  token: string;
  verificationUrl: string;
  expiresAt: Date;
}

export async function sendMagicLinkEmail(
  payload: MagicLinkEmailPayload
): Promise<void> {
  const client = getResendClient();
  const fromAddress = serverConfig.email.from;

  if (!client || !fromAddress) {
    logger.warn(
      {
        email: payload.email,
        hasApiKey: Boolean(serverConfig.email.resendApiKey),
        hasFromAddress: Boolean(fromAddress),
      },
      'Resend is not fully configured; skipped sending magic link email.'
    );

    if (serverConfig.env !== 'production') {
      logger.info(
        {
          email: payload.email,
          verificationUrl: payload.verificationUrl,
        },
        'Magic link available for development use.'
      );
    }

    return;
  }

  const minutesUntilExpiry = Math.max(
    1,
    Math.round((payload.expiresAt.getTime() - Date.now()) / (60 * 1000))
  );

  try {
    const result = await client.emails.send({
      from: fromAddress,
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
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    logger.info(
      { email: payload.email },
      'Magic link email sent successfully via Resend.'
    );
  } catch (error) {
    logger.error(
      { error, email: payload.email },
      'Failed to send magic link email via Resend.'
    );
    throw error;
  }
}
