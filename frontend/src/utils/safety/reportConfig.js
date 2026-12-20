import { FiAlertTriangle, FiCloud, FiDroplet, FiFlag, FiMapPin, FiMessageSquare, FiSlash, FiTool, FiWind } from 'react-icons/fi';

export const modes = {
  hazard: {
    label: 'Report hazard',
    options: [['Trail obstruction', FiAlertTriangle], ['Slippery / wet rock', FiDroplet], ['Fog / low visibility', FiCloud], ['Landslide / loose stone', FiAlertTriangle], ['Wildlife / bees', FiWind], ['Route closure', FiSlash]],
    tip: 'Name the closest gate or landmark and describe what you observed.',
  },
  update: {
    label: 'Route / water update',
    options: [['Water available', FiDroplet], ['Water dried up', FiDroplet], ['Trail marked clearly', FiFlag], ['Signage missing', FiFlag], ['Detour / reroute', FiMapPin], ['Parking / fee change', FiTool]],
    tip: 'Identify the exact water point, sign, gate, or trail segment and when it changed.',
  },
  feedback: {
    label: 'General feedback',
    options: [['Incorrect fort info', FiMessageSquare], ['Missing historical detail', FiMapPin], ['UI / bug report', FiTool], ['Feature suggestion', FiFlag]],
    tip: 'Name the affected page or section. For a bug, describe what you expected to happen.',
  },
};

export const feedbackTargets = ['History', 'Landmarks', 'Food & Culture', 'Trek Guide', 'Sentinel', 'Offline Pack', 'Other'];
export const generalSection = 'General trail / Other';
export const severityLevels = ['Low', 'Caution', 'Critical'];

export function fortSections(fort, detail) {
  return [generalSection, ...new Set([
    ...(fort.trek?.routes || []).map(route => route.name || route.title),
    ...(detail?.trekRoutes || []).map(route => route.title || route.name),
    ...(fort.landmarks || []).map(landmark => landmark.name || landmark.title),
    ...(detail?.landmarks || []).map(landmark => landmark.title || landmark.name),
    fort.location?.baseVillage || detail?.baseVillage,
  ].filter(value => typeof value === 'string' && value.trim() && value.trim() !== generalSection).map(value => value.trim().slice(0, 120)))];
}

export function localObservationTime(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function reportPayload(fortId, type, draft, photo, clientReportId, now = Date.now()) {
  if (!modes[type]?.options.some(([kind]) => kind === draft.kind)) throw new Error('Choose a report category.');
  const description = draft.description.trim();
  if (description.length < 15 || description.length > 600) throw new Error('Enter an observation of 15 to 600 characters.');
  const result = { fortId, submissionType: type, kind: draft.kind, description, clientReportId };
  if (draft.affectedSection) result.affectedSection = draft.affectedSection;
  if (type !== 'feedback') {
    const observed = Date.parse(draft.observedOn);
    if (!Number.isFinite(observed) || observed > now + 60000) throw new Error('Enter a valid observation time in the past.');
    result.observedAt = new Date(observed).toISOString();
  }
  if (type === 'hazard') {
    result.severity = draft.severity;
    result.stillActive = draft.stillActive;
  }
  return { ...result, photo };
}
