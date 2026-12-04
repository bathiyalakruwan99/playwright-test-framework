import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateCreateShipment } from '../src/validation';

const valid = { reference: 'demo-ref-001', customerId: 'CUSTOMER-ALPHA', vehicleType: 'TRUCK',
  origin: 'WAREHOUSE-ALPHA', destination: 'CUSTOMER-SITE-BETA', weightKg: 1200 };
describe('shipment validation', () => {
  it('normalizes reference and accepts maximum load', () => {
    assert.deepEqual(validateCreateShipment({ ...valid, weightKg: 30000 }),
      { ...valid, reference: 'DEMO-REF-001', weightKg: 30000 });
  });
  for (const field of Object.keys(valid)) {
    it('requires ' + field, () => {
      assert.throws(() => validateCreateShipment({ ...valid, [field]: undefined }),
        { httpStatus: 400, code: 'REQUIRED_FIELD', field });
    });
  }
  const cases = [
    ['customerId', 'MISSING', 'UNKNOWN_CUSTOMER'], ['vehicleType', 'BIKE', 'UNSUPPORTED_VEHICLE_TYPE'],
    ['origin', 'UNKNOWN', 'UNKNOWN_LOCATION'], ['destination', valid.origin, 'SAME_ORIGIN_DESTINATION'],
    ...[0, -5, 30001].map(v => ['weightKg', v, 'OUT_OF_RANGE'] as const),
    ...['AB', 'has space', 'x'.repeat(41)].map(v => ['reference', v, 'INVALID_FORMAT'] as const),
  ] as const;
  for (const [field, value, code] of cases) {
    it(`rejects ${field} = ${value}`, () => {
      assert.throws(() => validateCreateShipment({ ...valid, [field]: value }), { httpStatus: 400, code, field });
    });
  }
  for (const body of [null, [], 'text']) {
    it('rejects non-object ' + JSON.stringify(body), () => {
      assert.throws(() => validateCreateShipment(body), { code: 'INVALID_BODY' });
    });
  }
});
