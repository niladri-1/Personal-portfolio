process.env.CONTACT_RATE_LIMIT = '3';
process.env.VISITOR_RATE_LIMIT = '30';
const request = require('supertest');
const h = require('./helpers');

let app;
beforeAll(async () => {
  await h.connect();
  app = require('../src/app');
});
afterAll(h.disconnect);

test('contact form is limited to 3 submissions per window per IP', async () => {
  const body = { name: 'Jane', email: 'jane@example.com', subject: 'Hello', message: 'A sufficiently long message.' };
  const codes = [];
  for (let i = 0; i < 5; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    codes.push((await request(app).post('/api/v1/contact').send(body)).status);
  }
  expect(codes.slice(0, 3).every((c) => c === 201)).toBe(true);
  expect(codes.slice(3)).toEqual([429, 429]);
});

test('visitor tracking is limited to 30 per minute', async () => {
  let last;
  for (let i = 0; i < 32; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    last = await request(app).post('/api/v1/visitors/track').send({ path: '/' });
  }
  expect(last.status).toBe(429);
});
