import { saveQueuedReport, listQueuedReports, deleteQueuedReport } from '../../offline/offlineStore';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
export const queueChanged = 'mahafort-report-queue-changed';
const changed = () => window.dispatchEvent(new Event(queueChanged));

function attachmentData(photo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the photo.'));
    reader.readAsDataURL(photo);
  });
}

export async function deliverReport(report, fetcher = fetch) {
  const { photo, ...fields } = report;
  if (photo) fields.photo = await attachmentData(photo);
  let response;
  try {
    response = await fetcher(API + '/safety/reports', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000), body: JSON.stringify(fields),
    });
  } catch (cause) {
    throw Object.assign(new Error('The reporting service could not be reached.'), { network: true, cause });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(data.message || 'The server could not accept this report.'), { status: response.status });
  }
  if (typeof data.id !== 'string' || !data.id || data.status !== 'pending') {
    throw new Error('The server did not return a submission receipt. Check the connection and try again.');
  }
  return data;
}

export function createReportOutbox({ save, list, remove, deliver, online, notify = () => {} }) {
  let syncing;
  async function submit(report) {
    if (online()) {
      try { return { ...(await deliver(report)), queued: false }; }
      catch (error) { if (!error.network) throw error; }
    }
    const existing = (await list()).find(item => item.clientReportId === report.clientReportId);
    const createdAt = existing?.createdAt || new Date().toISOString();
    await save({ clientReportId: report.clientReportId, createdAt, report });
    notify();
    return { id: report.clientReportId, queued: true, createdAt };
  }
  function sync() {
    if (syncing) return syncing;
    if (!online()) return Promise.resolve();
    syncing = (async () => {
      const queue = (await list()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      for (const item of queue) {
        if (!online()) break;
        if (item.error) continue;
        try {
          await deliver(item.report);
          await remove(item.clientReportId);
          notify();
        } catch (error) {
          if (error.network || !error.status || error.status >= 500 || error.status === 429) break;
          await save({ ...item, error: error.message });
          notify();
        }
      }
    })().finally(() => { syncing = null; });
    return syncing;
  }
  return { submit, sync };
}

const outbox = createReportOutbox({
  save: saveQueuedReport, list: listQueuedReports, remove: deleteQueuedReport, deliver: deliverReport,
  online: () => navigator.onLine, notify: changed,
});
export const submitReport = outbox.submit;
export const syncReports = outbox.sync;
export { listQueuedReports };
export async function discardQueuedReport(id) {
  await deleteQueuedReport(id);
  changed();
}
export function watchReportOutbox() {
  const sync = () => syncReports().catch(() => {});
  window.addEventListener('online', sync);
  const timer = setInterval(sync, 35000);
  sync();
  return () => { clearInterval(timer); window.removeEventListener('online', sync); };
}
