import { verifiedGeometry, isStale } from './trekPack';

test('accepts only explicitly verified GeoJSON LineStrings', () => {
  const geometry = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: [[73.7, 18.3], [73.8, 18.4]] } }] };
  expect(verifiedGeometry({ routeGeoJSON: geometry })).toBeNull();
  expect(verifiedGeometry({ routeGeoJSON: geometry, routeVerification: { status: 'verified', source: 'survey' } })).toMatchObject({ source: 'survey' });
  expect(verifiedGeometry({ routeGeoJSON: { ...geometry, features: [{ geometry: { type: 'Point', coordinates: [73.7, 18.3] } }] }, routeVerification: { status: 'verified', source: 'survey' } })).toBeNull();
});

test('marks absent and old snapshots stale', () => {
  expect(isStale(null, 24)).toBe(true);
  expect(isStale('invalid', 24)).toBe(true);
  expect(isStale(new Date(Date.now() - 25 * 3600000).toISOString(), 24)).toBe(true);
  expect(isStale(new Date().toISOString(), 24)).toBe(false);
});
