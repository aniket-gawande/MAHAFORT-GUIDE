import React from 'react';
import { FiCamera, FiLock, FiSend, FiX } from 'react-icons/fi';
import { feedbackTargets, modes, severityLevels } from '../../utils/safety/reportConfig';

function ChoiceGroup({ legend, items, name, value, change, className = '' }) {
  return <fieldset className={className}>
    <legend>{legend}</legend>
    <div className="report-choices">
      {items.map(([label, Icon]) => <label key={label} className="report-choice">
        <input type="radio" name={name} value={label} checked={value === label} onChange={() => change(label)} />
        <span>{Icon && <Icon aria-hidden="true" />}{label}</span>
      </label>)}
    </div>
  </fieldset>;
}

export default function SafetySubmissionForm({ mode, changeMode, draft, change, sections, preview, choosePhoto, removePhoto, online, busy, preparing, submit, cancel, clear, error }) {
  const active = modes[mode];
  const feedback = mode === 'feedback';
  const disabled = busy || preparing;
  const tabs = Object.keys(modes);

  function tabKey(event, index) {
    const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!offset && !['Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (disabled) return;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + offset + tabs.length) % tabs.length;
    changeMode(tabs[next]);
    event.currentTarget.parentElement.querySelectorAll('[role=tab]')[next]?.focus();
  }

  return <>
    <div className="report-tabs" role="tablist" aria-label="Submission type">
      {tabs.map((key, index) => <button type="button" key={key} id={`report-tab-${key}`} role="tab" aria-selected={mode === key}
        aria-controls="report-workspace" tabIndex={mode === key ? 0 : -1} disabled={disabled} onKeyDown={event => tabKey(event, index)} onClick={() => changeMode(key)}>{modes[key].label}</button>)}
    </div>
    <form id="report-workspace" role="tabpanel" aria-labelledby={`report-tab-${mode}`} onSubmit={submit}>
      {!feedback && <p className="report-review-flow"><strong>Submit report</strong><span aria-hidden="true">→</span> Moderator review <span aria-hidden="true">→</span> Possible public advisory</p>}
      <fieldset disabled={disabled} className="report-fields">
        <ChoiceGroup legend={feedback ? 'Feedback category' : mode === 'hazard' ? 'Hazard type' : 'Update type'} items={active.options} value={draft.kind} name="report-kind" change={value => change('kind', value)} />
        <div className="report-row">
          <label>{feedback ? 'Affected page (optional)' : 'Affected section'}
            <select value={feedback ? draft.target : draft.section} onChange={event => change(feedback ? 'target' : 'section', event.target.value)}>
              {feedback && <option value="">Choose a page</option>}
              {(feedback ? feedbackTargets : sections).map(section => <option key={section}>{section}</option>)}
            </select>
          </label>
          {mode === 'hazard' && <ChoiceGroup legend="Observed severity" items={severityLevels.map(level => [level])}
            name="report-severity" value={draft.severity} change={value => change('severity', value)} className="report-severity" />}
        </div>
        {!feedback && <div className="report-row">
          <label>Observed on (local time)<input type="datetime-local" required value={draft.observedOn} onChange={event => change('observedOn', event.target.value)} /></label>
          {mode === 'hazard' && <label className="report-toggle"><input type="checkbox" checked={draft.stillActive} onChange={event => change('stillActive', event.target.checked)} /> Still active when reported</label>}
        </div>}
        <label className="report-description">
          {mode === 'hazard' ? 'What did you observe?' : feedback ? 'Your feedback' : 'Update details'}
          <textarea required minLength={15} maxLength={600} rows={4} value={draft.description}
            placeholder={feedback ? 'Describe the issue or suggestion. Leave out personal details.' : 'Describe what you observed and name the nearest landmark.'}
            onChange={event => change('description', event.target.value)} />
          <small>{draft.description.length} / 600</small>
        </label>
        <label className="report-dropzone" onDragOver={event => { event.preventDefault(); }} onDrop={event => {
          event.preventDefault(); if (!disabled && event.dataTransfer.files[0]) choosePhoto(event.dataTransfer.files[0]);
        }}>
          <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp"
            onChange={event => { const file = event.target.files[0]; event.target.value = ''; if (file) choosePhoto(file); }} />
          <FiCamera aria-hidden="true" /> {preparing ? 'Preparing photo…' : preview ? 'Replace photo' : 'Attach a photo (optional · JPG, PNG or WebP · up to 5 MB)'}
        </label>
        {preview && <div className="report-preview"><img src={preview} alt="Attachment preview" /><button type="button" onClick={removePhoto}><FiX aria-hidden="true" /> Remove photo</button></div>}
      </fieldset>
      {error && <p role="alert" className="report-error">{error}</p>}
      <div className="report-footer">
        <p><FiLock className="inline" aria-hidden="true" /> {feedback ? 'Private moderator queue' : 'Reviewed before public display'} · Avoid personal details</p>
        <div>
          <button type="button" onClick={cancel} disabled={busy}>Cancel</button>
          <button type="button" onClick={clear} disabled={disabled}>Clear</button>
          <button className="report-primary" type="submit" disabled={disabled}><FiSend aria-hidden="true" />
            {busy ? 'Submitting…' : online ? (feedback ? 'Submit feedback' : 'Submit for review') : 'Save to offline queue'}
          </button>
        </div>
      </div>
    </form>
  </>;
}
