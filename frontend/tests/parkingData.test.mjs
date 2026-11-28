import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceInKm, parseParkingFacilities } from '../lib/parkingData.mjs';

test('distanceInKm returns zero for the same point and is symmetric', () => {
  const nairobi = { lat: -1.2864, lng: 36.8172 };
  const westlands = { lat: -1.2677, lng: 36.8093 };

  assert.equal(distanceInKm(nairobi, nairobi), 0);
  assert.equal(distanceInKm(nairobi, westlands), distanceInKm(westlands, nairobi));
  assert.ok(distanceInKm(nairobi, westlands) > 2);
});

test('parseParkingFacilities normalizes named and centered OpenStreetMap features', () => {
  const facilities = parseParkingFacilities([
    {
      type: 'way',
      id: 21,
      center: { lat: -1.28, lon: 36.82 },
      tags: { amenity: 'parking', name: 'Central Garage', fee: 'yes', capacity: '84', covered: 'yes', wheelchair: 'yes' },
    },
    {
      type: 'node',
      id: 22,
      lat: -1.29,
      lon: 36.81,
      tags: { amenity: 'parking', fee: 'no', opening_hours: '24/7', 'capacity:charging': '4' },
    },
  ]);

  assert.equal(facilities.length, 2);
  assert.deepEqual(facilities[0], {
    id: 'way/21',
    name: 'Central Garage',
    lat: -1.28,
    lng: 36.82,
    fee: 'Paid',
    capacity: 84,
    covered: true,
    evCharging: false,
    accessible: true,
    open24Hours: false,
    parkingType: '',
    demo: false,
  });
  assert.equal(facilities[1].name, 'Unnamed parking facility');
  assert.equal(facilities[1].fee, 'Free');
  assert.equal(facilities[1].evCharging, true);
  assert.equal(facilities[1].open24Hours, true);
});

test('parseParkingFacilities ignores non-parking, incomplete, and duplicate features', () => {
  const facility = { type: 'node', id: 7, lat: 1, lon: 2, tags: { amenity: 'parking' } };

  assert.deepEqual(parseParkingFacilities([
    { type: 'node', id: 1, lat: 1, lon: 2, tags: { amenity: 'restaurant' } },
    { type: 'way', id: 2, center: { lat: 1 }, tags: { amenity: 'parking' } },
    facility,
    facility,
  ]).map(({ id }) => id), ['node/7']);
});