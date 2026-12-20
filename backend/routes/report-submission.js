const sharp = require('sharp');

const categories = {
  hazard: ['Trail obstruction', 'Slippery terrain', 'Weather', 'Wildlife', 'Other', 'Slippery / wet rock', 'Fog / low visibility', 'Landslide / loose stone', 'Wildlife / bees', 'Route closure'],
  update: ['Water available', 'Water dried up', 'Trail marked clearly', 'Signage missing', 'Detour / reroute', 'Parking / fee change'],
  feedback: ['Incorrect fort info', 'Missing historical detail', 'UI / bug report', 'Feature suggestion'],
};

function parseReport(body, validFort, now) {
  const { fortId, kind, description, submissionType = 'hazard', affectedSection, severity, observedAt, stillActive, clientReportId, photo } = body || {};
  const note = typeof description === 'string' ? description.trim() : '';
  if (!validFort(fortId) || !Object.hasOwn(categories, submissionType) || !categories[submissionType].includes(kind)
      || note.length < 15 || note.length > (body.submissionType === undefined ? 1000 : 600)) {
    throw new Error('Choose a fort and category and enter an observation of at least 15 characters.');
  }
  if (affectedSection !== undefined && (typeof affectedSection !== 'string' || affectedSection.length > 120)) throw new Error('Invalid affected section.');
  if (severity !== undefined && (!['Low', 'Caution', 'Critical'].includes(severity) || submissionType !== 'hazard')) throw new Error('Invalid severity.');
  if (stillActive !== undefined && (typeof stillActive !== 'boolean' || submissionType !== 'hazard')) throw new Error('Invalid activity status.');
  if (observedAt !== undefined && (typeof observedAt !== 'string' || observedAt.length > 40 || !Number.isFinite(Date.parse(observedAt)) || Date.parse(observedAt) > now + 60000)) throw new Error('Observation time must be in the past.');
  if (clientReportId !== undefined && (typeof clientReportId !== 'string' || !/^[a-f0-9-]{36}$/i.test(clientReportId))) throw new Error('Invalid submission reference.');
  return {
    fortId, submissionType, kind, description: note, affectedSection: affectedSection?.trim(),
    severity, observedAt: observedAt && new Date(observedAt).toISOString(), stillActive, clientReportId, photo,
  };
}

async function processPhoto(photo) {
  if (photo === undefined) return undefined;
  if (typeof photo !== 'string' || photo.length > 192000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)) {
    throw new Error('Attach a valid prepared photo under 140 KB.');
  }
  try {
    const image = sharp(Buffer.from(photo.slice(23), 'base64'), { failOn: 'warning', limitInputPixels: 1024 * 1024 });
    if ((await image.metadata()).format !== 'jpeg') throw new Error();
    const jpeg = await image.rotate().resize(950, 950, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
    if (jpeg.length > 150 * 1024) throw new Error();
    return jpeg.toString('base64');
  } catch {
    throw new Error('Could not read or process the attached photo.');
  }
}

const publishable = report => report.submissionType !== 'feedback' && report.stillActive !== false;
const publicReport = report => report.status === 'approved' && publishable(report);
const advisoryDto = ({ id, kind, description, level, reviewedAt, observedAt, affectedSection }) =>
  ({ id, kind, description, level, reviewedAt, observedAt, affectedSection });

module.exports = { parseReport, processPhoto, publishable, publicReport, advisoryDto };
