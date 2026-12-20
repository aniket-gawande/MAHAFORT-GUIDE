import {
  ALL_CAMPAIGNS,
  ATLAS_FORTS,
  CAMPAIGN_CHAPTERS,
  CAMPAIGN_YEAR_RANGE,
  FULL_CAMPAIGN_YEAR_RANGE,
  SWARAJYA_CAMPAIGNS,
  buildCurvedArc,
  getActiveStopsForStep,
  getCampaignRouteCoords,
  getChapterStops,
  getCompassDirection,
  getLocalizedStop,
  getTransitionMeta,
} from './swarajyaCampaign';

describe('swarajyaCampaign data', () => {
  test('contains 5 iconic forts ordered chronologically from 1659 to 1674', () => {
    expect(SWARAJYA_CAMPAIGNS).toHaveLength(5);
    expect(CAMPAIGN_YEAR_RANGE).toEqual({ min: 1659, max: 1674 });

    for (let i = 1; i < SWARAJYA_CAMPAIGNS.length; i += 1) {
      expect(SWARAJYA_CAMPAIGNS[i].year).toBeGreaterThan(SWARAJYA_CAMPAIGNS[i - 1].year);
      expect(SWARAJYA_CAMPAIGNS[i].order).toBe(SWARAJYA_CAMPAIGNS[i - 1].order + 1);
    }
  });

  test('every stop has unique id, valid Maharashtra coordinates, and complete metadata', () => {
    const ids = new Set();
    SWARAJYA_CAMPAIGNS.forEach((stop) => {
      expect(ids.has(stop.id)).toBe(false);
      ids.add(stop.id);

      const [lat, lng] = stop.coords;
      expect(lat).toBeGreaterThan(15);
      expect(lat).toBeLessThan(22);
      expect(lng).toBeGreaterThan(72);
      expect(lng).toBeLessThan(81);

      expect(stop.routePath).toMatch(/^\/forts?\//);
      expect(stop.narrationText.length).toBeGreaterThan(40);
      expect(stop.bahirjiPrompt.length).toBeGreaterThan(15);
      expect(stop.keyFigures.length).toBeGreaterThan(0);
      expect(stop.fort?._id).toBeTruthy();
    });
  });

  test('getActiveStopsForStep and getCampaignRouteCoords slice cleanly', () => {
    expect(getActiveStopsForStep(-1)).toEqual([]);
    expect(getActiveStopsForStep(0)).toHaveLength(1);
    expect(getActiveStopsForStep(2)).toHaveLength(3);
    expect(getActiveStopsForStep(99)).toHaveLength(5);

    expect(getCampaignRouteCoords(1)).toEqual([
      SWARAJYA_CAMPAIGNS[0].coords,
      SWARAJYA_CAMPAIGNS[1].coords,
    ]);
  });

  test('Vishalgad 1660 stop includes Panhala siege origin context', () => {
    const vishalgad = SWARAJYA_CAMPAIGNS.find((s) => s.id === 'vishalgad-1660');
    expect(vishalgad).toBeDefined();
    expect(vishalgad.originContext.label).toMatch(/Panhala/i);
    expect(vishalgad.originContext.coords).toHaveLength(2);
  });

  test('buildCurvedArc creates smooth intermediate curve points between coordinates', () => {
    const from = [17.9328, 73.5786];
    const to = [16.9583, 73.7486];
    const arc = buildCurvedArc(from, to, 0.2, 20);
    expect(arc).toHaveLength(21);
    expect(arc[0]).toEqual(from);
    expect(arc[20]).toEqual(to);
    // Midpoint should deviate from the straight-line average because of curvature
    const straightMidLng = (from[1] + to[1]) / 2;
    expect(Math.abs(arc[10][1] - straightMidLng)).toBeGreaterThan(0.01);
  });

  test('getCompassDirection and getTransitionMeta compute spatial delta between stops', () => {
    expect(getCompassDirection([18.0, 73.5], [17.0, 73.5])).toBe('south');
    expect(getCompassDirection([17.0, 73.5], [18.0, 73.5])).toBe('north');
    expect(getTransitionMeta(0)).toBeNull();
    const meta = getTransitionMeta(1);
    expect(meta.fromName).toBe('Pratapgad');
    expect(meta.yearsElapsed).toBe(1);
    expect(meta.distanceKm).toBeGreaterThan(50);
    expect(['south', 'southeast', 'southwest']).toContain(meta.direction);
  });

  test('getLocalizedStop returns Marathi and Hindi copy while keeping IDs and coordinates intact', () => {
    const base = SWARAJYA_CAMPAIGNS[0];
    const mr = getLocalizedStop(base, 'mr-IN');
    const hi = getLocalizedStop(base, 'hi');
    const fallback = getLocalizedStop(base, 'fr');

    expect(mr.id).toBe(base.id);
    expect(mr.coords).toEqual(base.coords);
    expect(mr.title).toContain('प्रतापगड');
    expect(hi.title).toContain('प्रतापगढ़');
    expect(fallback.title).toBe(base.title);
  });

  test('ALL_CAMPAIGNS covers 35+ verified dated forts sorted chronologically with valid Maharashtra coords', () => {
    expect(ALL_CAMPAIGNS.length).toBeGreaterThanOrEqual(35);
    expect(FULL_CAMPAIGN_YEAR_RANGE.min).toBe(1630);
    expect(FULL_CAMPAIGN_YEAR_RANGE.max).toBe(1760);

    const ids = new Set();
    const fortIds = new Set();
    for (let i = 0; i < ALL_CAMPAIGNS.length; i += 1) {
      const stop = ALL_CAMPAIGNS[i];
      expect(ids.has(stop.id)).toBe(false);
      expect(fortIds.has(stop.fortId)).toBe(false);
      ids.add(stop.id);
      fortIds.add(stop.fortId);

      const [lat, lng] = stop.coords;
      expect(lat).toBeGreaterThan(15);
      expect(lat).toBeLessThan(22);
      expect(lng).toBeGreaterThan(72);
      expect(lng).toBeLessThan(81);
      expect(stop.image).toBeTruthy();
      expect(stop.routePath).toMatch(/^\/forts?\//);
    }

    for (let i = 1; i < ALL_CAMPAIGNS.length; i += 1) {
      expect(ALL_CAMPAIGNS[i].year).toBeGreaterThanOrEqual(ALL_CAMPAIGNS[i - 1].year);
    }
  });

  test('ATLAS_FORTS covers all remaining catalogue forts with zero overlap and valid coords', () => {
    const campaignFortIds = new Set(ALL_CAMPAIGNS.map((s) => s.fortId));
    expect(ALL_CAMPAIGNS.length + ATLAS_FORTS.length).toBe(88);

    ATLAS_FORTS.forEach((fortStop) => {
      expect(campaignFortIds.has(fortStop.fortId)).toBe(false);
      const [lat, lng] = fortStop.coords;
      expect(lat).toBeGreaterThan(15);
      expect(lat).toBeLessThan(22);
      expect(lng).toBeGreaterThan(72);
      expect(lng).toBeLessThan(81);
      expect(fortStop.routePath).toMatch(/^\/forts?\//);
    });
  });

  test('CAMPAIGN_CHAPTERS and getChapterStops filter cleanly', () => {
    expect(CAMPAIGN_CHAPTERS.map((c) => c.id)).toEqual(['all', 'core', 'rise', 'sieges', 'peshwa']);
    expect(getChapterStops('core')).toHaveLength(5);
    expect(getChapterStops('all')).toHaveLength(ALL_CAMPAIGNS.length);
    expect(getChapterStops('rise').every((s) => s.year <= 1658)).toBe(true);
    expect(getChapterStops('peshwa').every((s) => s.year >= 1713)).toBe(true);
  });
});
