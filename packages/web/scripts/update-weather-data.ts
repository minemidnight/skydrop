#!/usr/bin/env tsx

// TypeScript script to update weather data - can be run by cron jobs
import https from 'https';
import http from 'http';

const API_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:47200';
const CRON_SECRET = process.env.CRON_SECRET;

interface ApiResponse {
  status: number;
  data: any;
}

function makeRequest(
  url: string,
  options: http.RequestOptions & { body?: string }
): Promise<ApiResponse> {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;

    const req = protocol.request(url, options, res => {
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode || 500, data: json });
        } catch (err) {
          resolve({ status: res.statusCode || 500, data: data });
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

async function updateWeatherData(): Promise<void> {
  try {
    console.log('🌤️ Updating weather data...');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (CRON_SECRET) {
      headers['Authorization'] = `Bearer ${CRON_SECRET}`;
    }

    const response = await makeRequest(`${API_URL}/api/weather/update`, {
      method: 'POST',
      headers,
      body: JSON.stringify({}), // Empty body means update all dropzones
    });

    if (response.status === 200 || response.status === 201) {
      console.log('✅ Weather data updated successfully');
      console.log('📊 Response:', response.data);
    } else {
      console.error('❌ Failed to update weather data');
      console.error('📊 Response:', response.data);
      process.exit(1);
    }
  } catch (error) {
    console.error(
      '❌ Error updating weather data:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    process.exit(1);
  }
}

// Run the update
updateWeatherData();
