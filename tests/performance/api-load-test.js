/**
 * k6 Load Testing Script for SkyDrop API
 *
 * Run with: k6 run api-load-test.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '30s', target: 20 },   // Ramp up to 20 users
    { duration: '1m', target: 20 },    // Stay at 20 users
    { duration: '30s', target: 50 },   // Ramp up to 50 users
    { duration: '2m', target: 50 },    // Stay at 50 users
    { duration: '30s', target: 100 },  // Ramp up to 100 users
    { duration: '2m', target: 100 },   // Stay at 100 users
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests under 1s
    http_req_failed: ['rate<0.01'],    // Less than 1% failure rate
    errors: ['rate<0.1'],              // Less than 10% error rate
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:47201';

export default function () {
  // Test 1: Health check
  let response = http.get(`${BASE_URL}/api/health`);
  check(response, {
    'health check status is 200': (r) => r.status === 200,
  }) || errorRate.add(1);

  sleep(1);

  // Test 2: List dropzones
  response = http.get(`${BASE_URL}/api/dropzones`);
  check(response, {
    'list status is 200': (r) => r.status === 200,
    'list has dropzones': (r) => {
      const body = JSON.parse(r.body);
      return body.dropzones && body.dropzones.length > 0;
    },
    'list response time < 500ms': (r) => r.timings.duration < 500,
  }) || errorRate.add(1);

  sleep(1);

  // Test 3: Search dropzones
  response = http.get(`${BASE_URL}/api/dropzones?search=California`);
  check(response, {
    'search status is 200': (r) => r.status === 200,
    'search has results': (r) => {
      const body = JSON.parse(r.body);
      return body.dropzones && Array.isArray(body.dropzones);
    },
  }) || errorRate.add(1);

  sleep(1);

  // Test 4: Get dropzone detail
  response = http.get(`${BASE_URL}/api/dropzones?limit=1`);
  if (response.status === 200) {
    const dropzones = JSON.parse(response.body).dropzones;
    if (dropzones && dropzones.length > 0) {
      const dropzoneId = dropzones[0].id;

      response = http.get(`${BASE_URL}/api/dropzones/${dropzoneId}`);
      check(response, {
        'detail status is 200': (r) => r.status === 200,
        'detail has data': (r) => {
          const body = JSON.parse(r.body);
          return body.id !== undefined;
        },
      }) || errorRate.add(1);
    }
  }

  sleep(1);

  // Test 5: Get locations
  response = http.get(`${BASE_URL}/api/dropzones/locations`);
  check(response, {
    'locations status is 200': (r) => r.status === 200,
    'locations has countries': (r) => {
      const body = JSON.parse(r.body);
      return body.countries && body.countries.length > 0;
    },
  }) || errorRate.add(1);

  sleep(2);
}
