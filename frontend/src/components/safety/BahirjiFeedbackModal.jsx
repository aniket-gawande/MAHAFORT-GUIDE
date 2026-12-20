import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import avatar from '../../assets/bahirji.jpg';
import ScoutContextPanel from './ScoutContextPanel';
import SafetySubmissionForm from './SafetySubmissionForm';
import SubmissionReceipt from './SubmissionReceipt';
import { feedbackTargets, fortSections, generalSection, localObservationTime, modes, reportPayload } from '../../utils/safety/reportConfig';
import { compressReportPhoto } from '../../utils/safety/reportPhoto';
import { discardQueuedReport, listQueuedReports, queueChanged, submitReport, syncReports } from '../../utils/safety/offlineReportQueue';
import './BahirjiFeedbackModal.css';

const initialDraft = mode => ({
  kind: modes[mode].options[0][0], description: '', section: generalSection, target: '',
  severity: 'Caution', observedOn: localObservationTime(), stillActive: true,
});
const toLocal = value => localObservationTime(new Date(value));

export default function BahirjiFeedbackModal({ fort, detail, onClose }) {
  const dialog = useRef(null);
  const closeButton = useRef(null);
  const discardButton = useRef(null);
  const priorFocus = useRef(null);
  const clientId = useRef(null);
  const restoredId = useRef(null);
  const [mode, setMode] = useState('hazard');
  const [draft, setDraft] = useState(() => initialDraft('hazard'));
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [askDiscard, setAskDiscard] = useState('');
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [queue, setQueue] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const sections = fortSections(fort, detail);
  const dirty = !!draft.description.trim() || !!photo;

  useEffect(() => {
    const node = dialog.current;
    const overflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    return () => { node.close(); document.body.style.overflow = overflow; };
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = () => listQueuedReports().then(rows => { if (mounted) setQueue(rows); })
      .catch(() => { if (mounted) setQueue(null); });
    const connection = () => { setOnline(navigator.onLine); load(); };
    load();
    window.addEventListener(queueChanged, load);
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    return () => {
      mounted = false;
      window.removeEventListener(queueChanged, load);
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
    };
  }, []);

  useEffect(() => {
    if (!photo) { setPreview(''); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    if (askDiscard) discardButton.current?.focus();
  }, [askDiscard]);

  useEffect(() => {
    if (receipt) dialog.current?.querySelector('.report-receipt')?.focus();
  }, [receipt]);

  const reset = () => {
    clientId.current = null;
    restoredId.current = null;
    setDraft(initialDraft(mode));
    setPhoto(null);
    setReceipt(null);
    setError('');
  };

  const changeMode = next => {
    if (next === mode) return;
    setMode(next);
    setError('');
    setDraft(value => ({ ...value, kind: initialDraft(next).kind }));
  };

  const request = action => {
    if (busy || preparing) return;
    if (dirty && !receipt) {
      priorFocus.current = document.activeElement;
      setAskDiscard(action);
    }
    else if (action === 'close') onClose();
    else reset();
  };

  function keepEditing() {
    setAskDiscard('');
    requestAnimationFrame(() => {
      if (priorFocus.current?.isConnected) priorFocus.current.focus();
      else closeButton.current?.focus();
    });
  }

  async function choosePhoto(file) {
    setPreparing(true);
    setError('');
    try { setPhoto(await compressReportPhoto(file)); }
    catch (problem) { setError(problem.message); }
    finally { setPreparing(false); }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || preparing) return;
    setError('');
    setBusy(true);
    try {
      clientId.current ||= window.crypto.randomUUID();
      const payload = reportPayload(fort._id, mode, { ...draft, affectedSection: mode === 'feedback' ? draft.target : draft.section }, photo, clientId.current);
      const result = await submitReport(payload);
      if (!result.queued && restoredId.current) {
        await discardQueuedReport(restoredId.current).catch(() => {});
      }
      setReceipt({ ...result, kind: draft.kind, createdAt: result.createdAt || new Date().toISOString() });
    } catch (problem) {
      setError(problem.message || 'Could not submit. Your draft is still here.');
    } finally { setBusy(false); }
  }

  async function syncNow() {
    setSyncing(true);
    setError('');
    try { await syncReports(); setQueue(await listQueuedReports()); }
    catch (problem) { setError(problem.message); }
    finally { setSyncing(false); }
  }

  function restore(row) {
    if (dirty) { setError('Clear your current draft before editing a queued report.'); return; }
    const report = row.report;
    const nextMode = report.submissionType;
    setMode(nextMode);
    clientId.current = row.clientReportId;
    restoredId.current = row.clientReportId;
    setDraft({
      ...initialDraft(nextMode), kind: report.kind, description: report.description,
      section: sections.includes(report.affectedSection) ? report.affectedSection : generalSection,
      target: feedbackTargets.includes(report.affectedSection) ? report.affectedSection : '',
      severity: report.severity || 'Caution', stillActive: report.stillActive ?? true,
      observedOn: report.observedAt ? toLocal(report.observedAt) : localObservationTime(),
    });
    setPhoto(report.photo || null);
    setError('');
  }

  const fortQueue = (queue || []).filter(item => item.report.fortId === fort._id);
  return createPortal(
    <dialog ref={dialog} className="report-hub" aria-modal="true" aria-labelledby="report-title" aria-describedby="report-intro" onCancel={event => {
      event.preventDefault();
      if (askDiscard) keepEditing();
      else request('close');
    }}>
      <header className="report-header">
        <div className="report-heading">
          <div className={`report-avatar ${online ? 'is-online' : ''}`}><img src={avatar} alt="" /></div>
          <div><p>Bahirji · Trek safety & feedback</p><h1 id="report-title">{fort.name}</h1></div>
        </div>
        <div className="report-header-actions">
          <span className={`report-connection ${online ? 'is-online' : ''}`}>{online ? 'Online' : queue === null ? 'Offline storage unavailable' : 'Offline · will queue'}</span>
          {!!queue?.length && <button type="button" disabled={!online || syncing || !!askDiscard} onClick={syncNow}>{syncing ? 'Syncing…' : `Sync now (${queue.length})`}</button>}
          <button ref={closeButton} type="button" autoFocus disabled={busy || preparing || !!askDiscard} onClick={() => request('close')}><FiX aria-hidden="true" /> Close</button>
        </div>
      </header>
      <main className="report-layout">
        <ScoutContextPanel fort={fort} mode={mode} />
        <div className="report-panel">
          {askDiscard && <section className="report-discard" aria-label="Discard confirmation">
            <strong>Discard your draft?</strong>
            <p>Unsaved text and photos will be cleared.</p>
            <div><button ref={discardButton} type="button" onClick={keepEditing}>Keep editing</button>
              <button type="button" onClick={() => {
                const action = askDiscard;
                setAskDiscard('');
                if (action === 'close') onClose();
                else { reset(); requestAnimationFrame(() => dialog.current?.querySelector('[aria-selected="true"]')?.focus()); }
              }}>Discard</button></div>
          </section>}
          <div inert={!!askDiscard}>
          <p id="report-intro" className="report-intro">Share a trail observation or help improve the fort guide.</p>
          {!receipt && fortQueue.length > 0 && <section className="report-outbox">
            <h2>Queued on this device ({fortQueue.length})</h2>
            {fortQueue.map(item => <article key={item.clientReportId}>
              <p><strong>{item.report.kind}</strong> · <small>{item.error || 'Waiting to upload'}</small></p>
              {item.error && <div><button type="button" disabled={busy || preparing} onClick={() => restore(item)}>Edit report</button>
                <button type="button" disabled={busy || preparing} onClick={() => { if (window.confirm('Delete this queued report from this device?')) discardQueuedReport(item.clientReportId).catch(problem => setError(problem.message)); }}>Delete</button></div>}
            </article>)}
          </section>}
          {receipt ? <SubmissionReceipt receipt={receipt} fort={fort} mode={mode} another={reset} close={onClose} />
            : <SafetySubmissionForm mode={mode} changeMode={changeMode} draft={draft}
                change={(field, value) => setDraft(previous => ({ ...previous, [field]: value }))}
                sections={sections} preview={preview} choosePhoto={choosePhoto} removePhoto={() => setPhoto(null)}
                online={online} busy={busy} preparing={preparing} submit={submit} cancel={() => request('close')}
                clear={() => request('clear')} error={error} />}
          </div>
        </div>
      </main>
    </dialog>, document.body);
}
