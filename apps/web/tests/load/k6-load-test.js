import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

/**
 * k6 Load Testing Script for SkyDrop
 *
 * Tests the application under various load scenarios
 * Verifies response times and error rates
 */

// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 50 },   // Ramp up to 50 users
    { duration: '30s', target: 100 }, // Spike to 100 users
    { duration: '1m', target: 50 },   // Scale down to 50 users
    { duration: '30s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should complete within 500ms
    errors: ['rate<0.1'],              // Error rate should be less than 10%
    http_req_failed: ['rate<0.05'],    // HTTP failures should be less than 5%
  },
};

const BASE_URL = __ENV.K6_BASE_URL || 'http://localhost:47200';
const API_URL = __ENV.K6_API_URL || 'http://localhost:47201';

// Test scenarios
export default function () {
  // Scenario 1: Load homepage
  let response = http.get(`${BASE_URL}/`);
  check(response, {
    'homepage status is 200': (r) => r.status === 200,
    'homepage loads in < 1s': (r) => r.timings.duration < 1000,
  }) || errorRate.add(1);

  sleep(1);

  // Scenario 2: API - Fetch dropzones
  response = http.get(`${API_URL}/api/dropzones?limit=50`);
  check(response, {
    'dropzones API status is 200': (r) => r.status === 200,
    'dropzones API responds in < 500ms': (r) => r.timings.duration < 500,
    'dropzones API returns data': (r) => {
      try {
        const data = JSON.parse(r.body);
        return data && data.data && Array.isArray(data.data);
      } catch {
        return false;
      }
    },
  }) || errorRate.add(1);

  sleep(1);

  // Scenario 3: API - Search dropzones
  const searchParams = new URLSearchParams({
    q: 'skydiving',
    limit: '20',
  });
  response = http.get(`${API_URL}/api/dropzones?${searchParams}`);
  check(response, {
    'search API status is 200': (r) => r.status === 200,
    'search API responds in < 500ms': (r) => r.timings.duration < 500,
  }) || errorRate.add(1);

  sleep(1);

  // Scenario 4: API - Fetch specific dropzone
  response = http.get(`${API_URL}/api/dropzones/test-dropzone-id`);
  check(response, {
    'dropzone detail API responds': (r) => r.status === 200 || r.status === 404,
    'dropzone detail API responds in < 300ms': (r) => r.timings.duration < 300,
  }) || errorRate.add(1);

  sleep(2);
}

// Setup function (runs once at start)
export function setup() {
  console.log(`Starting load test against ${BASE_URL} and ${API_URL}`);
}

// Teardown function (runs once at end)
export function teardown(data) {
  console.log('Load test completed');
}
