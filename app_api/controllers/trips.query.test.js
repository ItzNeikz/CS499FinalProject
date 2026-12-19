// Integration tests for the trip schema and list query. Requires a local MongoDB;
// run with `npm test` (uses the separate travlr_test database).
const test = require('node:test');
const assert = require('node:assert/strict');

require('../modules/db');
const mongoose = require('mongoose');
const Trip = require('../modules/travlr');
const controller = require('../controllers/trips');

const trip = (overrides) => ({
  code: 'T1',
  name: 'Trip',
  length: '4 nights / 5 days',
  start: '2025-01-01',
  resort: 'Emerald Bay, 3 stars',
  perPerson: '799.00',
  image: 'a.jpg',
  description: 'desc',
  ...overrides
});

const call = async (handler, req) => {
  const res = {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    send() { return this; }
  };
  await handler(req, res);
  return res;
};

const list = (query) => call(controller.tripsList, { query });

test.before(async () => {
  await Trip.deleteMany({});
  await Trip.syncIndexes();
  await Trip.insertMany([
    trip({ code: 'A', name: 'Alpha', perPerson: '799.00', start: '2025-03-01', resort: 'Emerald Bay, 3 stars' }),
    trip({ code: 'B', name: 'Bravo', perPerson: '1999.00', start: '2025-01-01', resort: 'Coral Sands, 5 stars', description: 'Great reef' }),
    trip({ code: 'C', name: 'Charlie', perPerson: '1199.00', start: '2025-02-01', resort: 'Coral Sands, 5 stars' })
  ]);
});

test.after(async () => {
  await Trip.deleteMany({});
  await mongoose.connection.close();
});

test('prices are stored as numbers and sort numerically', async () => {
  const res = await list({ sort: 'perPerson', order: 'asc' });
  assert.deepEqual(res.body.data.map(t => t.perPerson), [799, 1199, 1999]);
});

test('price range, resort (case-insensitive) and search filters run in MongoDB', async () => {
  assert.deepEqual((await list({ minPrice: '1000', maxPrice: '1500' })).body.data.map(t => t.code), ['C']);
  assert.deepEqual((await list({ resort: 'coral sands, 5 STARS', sort: 'start' })).body.data.map(t => t.code), ['B', 'C']);
  assert.deepEqual((await list({ search: 'GREAT' })).body.data.map(t => t.code), ['B']);
  assert.equal((await list({ search: '.*' })).body.data.length, 0);
});

test('invalid price filter returns 400', async () => {
  const res = await list({ minPrice: 'abc' });
  assert.equal(res.statusCode, 400);
});

test('queries use indexes instead of a collection scan', async () => {
  const stage = async (q) => JSON.stringify((await q.explain('queryPlanner')).queryPlanner.winningPlan);
  const priceRange = await stage(Trip.find({ perPerson: { $gte: 1000 } }));
  const byStart = await stage(Trip.find({}).sort({ start: 1 }));
  const byResort = await stage(Trip.find({ resort: 'Coral Sands, 5 stars' }).sort({ start: 1 }).collation(Trip.RESORT_COLLATION));
  for (const plan of [priceRange, byStart, byResort]) {
    assert.match(plan, /IXSCAN/);
    assert.doesNotMatch(plan, /COLLSCAN/);
  }
});

test('duplicate trip code is rejected with 409', async () => {
  const res = await call(controller.tripsAddTrip, { body: trip({ code: 'A' }) });
  assert.equal(res.statusCode, 409);
});

test('non-numeric price is rejected with 400 and valid price is trimmed/stored', async () => {
  const bad = await call(controller.tripsAddTrip, { body: trip({ code: 'X', perPerson: '$2,500' }) });
  assert.equal(bad.statusCode, 400);

  const ok = await call(controller.tripsAddTrip, { body: trip({ code: '  Y  ', perPerson: '500.50' }) });
  assert.equal(ok.statusCode, 201);
  assert.equal(ok.body.data.code, 'Y');
  assert.equal(ok.body.data.perPerson, 500.5);
});
