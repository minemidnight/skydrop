#!/usr/bin/env node

// Simple script to update currency rates - can be run by cron jobs
import https from 'https';
import http from 'http';

interface RequestOptions {
  method: string;
  headers: Record<string, string>;
  body?: string;
}

interface ApiResponse {
  status: number;
  data: any;
}

const API_URL: string =
  process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:47200';
const CRON_SECRET: string | undefined = process.env.CRON_SECRET;

function makeRequest(
  url: string,
  options: RequestOptions
): Promise<ApiResponse> {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;

    const req = protocol.request(url, options, res => {
      let data = '';
      res.on('data', (chunk: string) => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode || 0, data: json });
        } catch (err) {
          resolve({ status: res.statusCode || 0, data: data });
        }
      });
    });

    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

async function updateCurrencyRates(): Promise<void> {
  try {
    console.log('🔄 Updating currency rates...');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (CRON_SECRET) {
      headers['Authorization'] = `Bearer ${CRON_SECRET}`;
    }

    const response = await makeRequest(`${API_URL}/api/currency/update`, {
      method: 'POST',
      headers,
    });

    if (response.status === 200 || response.status === 201) {
      console.log('✅ Currency rates updated successfully');
      console.log('📊 Response:', response.data);
    } else {
      console.error('❌ Failed to update currency rates');
      console.error('📊 Response:', response.data);
      process.exit(1);
    }
  } catch (error) {
    console.error(
      '❌ Error updating currency rates:',
      (error as Error).message
    );
    process.exit(1);
  }
}

// Run the update
updateCurrencyRates();
