const request = require('supertest');
const app = require('../src/app');
const { analyze } = require('../src/services/sequenceService');

describe('Sequence analysis service', () => {
  test('computes length, frequencies, weight for valid sequence', () => {
    const result = analyze('MKV');
    expect(result.length).toBe(3);
    expect(result.valid).toBe(true);
    expect(result.aminoAcidFrequencies).toEqual({ M: 1, K: 1, V: 1 });
    // M 131.1926 + K 128.1741 + V 99.1326 + H2O 18.01528 = 376.51
    expect(result.approximateMolecularWeightDa).toBeCloseTo(376.51, 1);
  });

  test('flags invalid characters', () => {
    const result = analyze('MKXZ1');
    expect(result.valid).toBe(false);
    expect(result.invalidCharacters.sort()).toEqual(['1', 'X', 'Z']);
  });

  test('handles lowercase and whitespace', () => {
    const result = analyze(' mkv ');
    expect(result.valid).toBe(true);
    expect(result.length).toBe(3);
  });
});

describe('POST /api/sequence/analyze', () => {
  test('returns analysis for valid request', async () => {
    const res = await request(app).post('/api/sequence/analyze').send({ sequence: 'ACDEFGHIKLMNPQRSTVWY' });
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(20);
    expect(res.body.valid).toBe(true);
    expect(res.body.approximateMolecularWeightDa).toBeGreaterThan(2000);
  });

  test('rejects missing sequence', async () => {
    const res = await request(app).post('/api/sequence/analyze').send({});
    expect(res.status).toBe(400);
  });
});
