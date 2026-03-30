import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

// Custom metrics for Grafana mapping
export const apiLatency = new Trend('api_latency_ms');
export const errorRate = new Rate('api_error_rate');

export const options = {
  stages: [
    { duration: '30s', target: 50 },    // Ramp up to 50 users
    { duration: '1m', target: 500 },    // Spike to 500 users
    { duration: '1m', target: 10000 },  // Stampede to 10k users determining max-throughput
    { duration: '30s', target: 0 }      // Cooldown
  ],
  thresholds: {
    // 95% of response times must be < 400ms under load
    api_latency_ms: ['p(95)<400'],
    // API error rates must drop below 1%
    api_error_rate: ['rate<0.01'], 
  },
};

// Assuming the Application Load Balancer URL or local docker-compose
const BASE_URL = __ENV.API_URL || 'http://localhost:5000/api';

export default function () {
  group('1. Geographic Provider Discovery', () => {
    // Simulating $geoNear Aggregation Engine requests
    const res = http.get(`${BASE_URL}/providers?lat=37.7749&lon=-122.4194&limit=20`);
    
    apiLatency.add(res.timings.duration);
    errorRate.add(res.status >= 400);

    check(res, {
      'status is 200': (r) => r.status === 200,
      'providers returned': (r) => JSON.parse(r.body).data.length > 0
    });
    
    sleep(1);
  });

  group('2. Atomic Booking Concurrent Requests', () => {
    // Simulating Race Condition Stampede: 10k users trying to hit the same service slot
    const payload = JSON.stringify({
      serviceId: "645bd2830f81a7b828cdbc41", // Mock service
      providerId: "645bd2830f81a7b828cdbc52", // Mock provider
      scheduledDate: "2026-10-15T14:00:00.000Z",
      scheduledTime: "14:00",
      description: "Emergency Pipe Fix"
    });

    const headers = { 
      'Content-Type': 'application/json',
      // Mock authorization token
      'Authorization': 'Bearer YOUR_JWT_TEST_TOKEN' 
    };

    const res = http.post(`${BASE_URL}/bookings`, payload, { headers });

    apiLatency.add(res.timings.duration);
    
    /* 
      Because 10k users are hitting the same time slot, the MongoDB Transaction 
      should block 9,999 of them. We expect mostly 409 Conflict resolutions!
    */
    check(res, {
      'transaction lock successful (409)': (r) => r.status === 409 || r.status === 201,
    });
    
    sleep(1);
  });
}
