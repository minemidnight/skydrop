import { logger } from '@skydrop/shared';
import Stripe from 'stripe';


import { serverConfig } from '../config';

export interface MonthlyRevenue {
  amountCents: number;
  currency: string;
  intervalStart: number;
  intervalEnd: number;
}

let stripeClient: Stripe | null = null;

const getStripeClient = (): Stripe | null => {
  const apiKey = serverConfig.billing.stripeSecretKey;
  if (!apiKey) {
    return null;
  }

  stripeClient ??= new Stripe(apiKey, {
    typescript: true,
  });

  return stripeClient;
};

const toUnixSeconds = (date: Date): number => Math.floor(date.getTime() / 1000);

export async function getMonthlyRevenue(
  referenceDate: Date = new Date()
): Promise<MonthlyRevenue | null> {
  const stripe = getStripeClient();
  if (!stripe) {
    logger.warn(
      { hasStripeSecretKey: Boolean(serverConfig.billing.stripeSecretKey) },
      'Stripe secret key not configured; skipping revenue lookup.'
    );
    return null;
  }

  const startOfMonth = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      1,
      0,
      0,
      0,
      0
    )
  );
  const intervalStart = toUnixSeconds(startOfMonth);
  const intervalEnd = toUnixSeconds(referenceDate);

  let currency = serverConfig.billing.defaultCurrency;
  let amountCents = 0;

  try {
    for await (const invoice of stripe.invoices.list({
      status: 'paid',
      created: { gte: intervalStart, lte: intervalEnd },
      limit: 100,
    })) {
      if (typeof invoice.total === 'number') {
        amountCents += invoice.total;
      }

      if (invoice.currency) {
        currency = invoice.currency.toLowerCase();
      }
    }
  } catch (error) {
    logger.error({ err: error }, 'Failed to fetch monthly revenue from Stripe.');
    throw error;
  }

  return {
    amountCents,
    currency,
    intervalStart,
    intervalEnd,
  };
}

export const __internal = {
  resetStripeClient() {
    stripeClient = null;
  },
};
