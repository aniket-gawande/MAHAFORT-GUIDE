import { fortId, mergeCatalogue, normalizeFort } from './fortCatalogue';

test('normalizes legacy district, summary and structured entry fees for display', () => {
  const fort = normalizeFort({
    _id: 'sample', name: 'Example', district: 'Pune', location: 'Pune district, Maharashtra',
    summary: 'Recorded summary', height_m: 1200,
    visitInfo: { entryFee: { indian: 0, foreigner: 0, note: 'Boat fare applies' } },
  });
  expect(fort.location.district).toBe('Pune');
  expect(fort.description).toBe('Recorded summary');
  expect(fort.altitude).toBe('1200 m');
  expect(fort.entryFee).toMatch(/^Free.*Boat fare applies$/);
  expect(fort.difficulty).toBe('Unknown');
});

test('uses one Murud-Janjira entry while retaining the old alias and district data', () => {
  expect(fortId('janjira')).toBe('murud_janjira');
  const records = mergeCatalogue([{ _id: 'murud_janjira', name: 'Murud-Janjira Fort' }]);
  const matches = records.filter(record => record._id === 'murud_janjira');
  expect(matches).toHaveLength(1);
  expect(matches[0].location.district).toBe('Raigad');
});
