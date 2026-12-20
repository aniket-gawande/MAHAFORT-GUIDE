export function assessmentBriefKey(snapshot) {
  const { plan, result, simulated } = snapshot;
  return JSON.stringify([
    plan.fort, plan.route, plan.date, plan.time, plan.hours, plan.group, plan.experience,
    [...plan.gear].sort(), simulated, result.status, result.score, result.confidence,
    result.factors.map(({ name, value, reason }) => [name, value, reason]),
    result.gaps, result.advisories.map(({ level, description }) => [level, description]),
  ]);
}

export function makeSentinelBrief(snapshot, fortId) {
  const { result, simulated } = snapshot;
  const factors = ['Terrain', 'Weather', 'Daylight', 'Preparation']
    .map(name => result.factors.find(factor => factor.name === name))
    .filter(Boolean);
  return {
    key: assessmentBriefKey(snapshot),
    fortId,
    text: [
      simulated ? 'Rehearsal / simulated data. ' + result.status : result.status,
      ...factors.map(factor => factor.name + ': ' + factor.reason),
    ].join('\n'),
    replies: [],
  };
}

export function addSentinelBriefReply(brief, detail) {
  if (!brief || detail?.key !== brief.key || typeof detail.text !== 'string' ||
      !detail.text.trim() || typeof detail.topic !== 'string' || detail.topic === 'Summary') return brief;
  if (brief.text.split('\n').includes(detail.topic + ': ' + detail.text)) return brief;
  const replies = brief.replies.filter(reply => reply.topic !== detail.topic);
  return { ...brief, replies: [...replies, { topic: detail.topic, text: detail.text }].slice(-2) };
}

export function matchSentinelBrief(brief, snapshot) {
  if (!brief || brief.key !== assessmentBriefKey(snapshot)) return null;
  return {
    fortId: brief.fortId,
    text: [brief.text, ...brief.replies.map(reply => reply.topic + ': ' + reply.text)].join('\n'),
  };
}
