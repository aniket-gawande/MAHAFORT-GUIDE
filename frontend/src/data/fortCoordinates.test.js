import {
  ACCESS_POINT_OVERRIDES,
  DISTRICT_CENTERS,
  FORT_COORDINATES,
  resolveFortDestination,
} from './fortCoordinates';

describe('resolveFortDestination', () => {
  test('uses explicit fort.location.coordinates when valid', () => {
    const result = resolveFortDestination({
      _id: 'custom_fort',
      name: 'Custom Fort',
      location: { district: 'Pune', coordinates: { lat: 18.4, lng: 73.7 } },
    });

    expect(result).toEqual({
      coords: [18.4, 73.7],
      label: 'Custom Fort',
      isApproximate: false,
      isJetty: false,
      jettyNote: null,
      fortCoords: [18.4, 73.7],
    });
  });

  test('falls back to FORT_COORDINATES name lookup when coordinates are missing', () => {
    const result = resolveFortDestination({
      _id: 'raigad',
      name: 'Raigad Fort',
      location: { district: 'Raigad' },
    });

    expect(result.coords).toEqual(FORT_COORDINATES['Raigad Fort']);
    expect(result.isApproximate).toBe(false);
    expect(result.isJetty).toBe(false);
  });

  test('falls back to DISTRICT_CENTERS and marks result as approximate', () => {
    const result = resolveFortDestination({
      _id: 'mystery_fort',
      name: 'Mystery Fort',
      location: { district: 'Satara' },
    });

    expect(result.coords).toEqual(DISTRICT_CENTERS.Satara);
    expect(result.isApproximate).toBe(true);
    expect(result.isJetty).toBe(false);
    expect(result.label).toContain('Satara');
  });

  test('overrides Murud Janjira and janjira to Rajapuri Jetty with island coordinates', () => {
    const byId = resolveFortDestination({
      _id: 'murud_janjira',
      name: 'Murud Janjira Fort',
      location: { district: 'Raigad', coordinates: { lat: 18.29, lng: 72.9627 } },
    });
    const byShortId = resolveFortDestination({
      _id: 'janjira',
      name: 'Janjira',
    });
    const bySlug = resolveFortDestination({
      _id: 'murud-janjira',
      name: 'Murud Janjira',
    });

    [byId, byShortId, bySlug].forEach((res) => {
      expect(res.coords).toEqual(ACCESS_POINT_OVERRIDES.murud_janjira.coords);
      expect(res.fortCoords).toEqual(ACCESS_POINT_OVERRIDES.murud_janjira.fortCoords);
      expect(res.isJetty).toBe(true);
      expect(res.isApproximate).toBe(false);
      expect(res.jettyNote).toMatch(/Rajapuri Jetty/i);
    });
  });

  test('overrides Sindhudurg to Malvan Jetty with island coordinates', () => {
    const result = resolveFortDestination({
      _id: 'sindhudurg',
      name: 'Sindhudurg Fort',
      location: { district: 'Sindhudurg', coordinates: { lat: 16.0369, lng: 73.4657 } },
    });

    expect(result.coords).toEqual(ACCESS_POINT_OVERRIDES.sindhudurg.coords);
    expect(result.fortCoords).toEqual(ACCESS_POINT_OVERRIDES.sindhudurg.fortCoords);
    expect(result.isJetty).toBe(true);
    expect(result.jettyNote).toMatch(/Malvan Jetty/i);
  });

  test('returns null for unknown fort without coordinates or known district', () => {
    expect(resolveFortDestination({ _id: 'unknown', name: 'Unknown Fort' })).toBeNull();
    expect(resolveFortDestination({ _id: 'unknown', name: 'Unknown Fort', location: { district: 'Atlantis' } })).toBeNull();
    expect(resolveFortDestination(null)).toBeNull();
  });

  test('ignores invalid explicit coordinates and falls back cleanly', () => {
    const result = resolveFortDestination({
      _id: 'sinhagad',
      name: 'Sinhagad Fort',
      location: { district: 'Pune', coordinates: { lat: '', lng: null } },
    });

    expect(result.coords).toEqual(FORT_COORDINATES['Sinhagad Fort']);
    expect(result.isApproximate).toBe(false);
  });
});
