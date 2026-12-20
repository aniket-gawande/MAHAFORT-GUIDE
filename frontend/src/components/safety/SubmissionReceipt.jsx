import React from 'react';
import { FiCheckCircle, FiClock } from 'react-icons/fi';

export default function SubmissionReceipt({ receipt, fort, mode, another, close }) {
  const Icon = receipt.queued ? FiClock : FiCheckCircle;
  return <section className="report-receipt" aria-labelledby="receipt-title" tabIndex={-1}>
    <Icon aria-hidden="true" />
    <h2 id="receipt-title">{receipt.queued ? 'Saved to offline queue' : 'Received for review'}</h2>
    <p>{fort.name} · {receipt.kind}</p>
    <dl><div><dt>{receipt.queued ? 'Local queue ID' : 'Report ID'}</dt><dd>{receipt.id}</dd></div>
      <div><dt>{receipt.queued ? 'Queued' : 'Received'}</dt><dd>{new Date(receipt.createdAt).toLocaleString()}</dd></div></dl>
    <p>{receipt.queued ? 'This report is stored on this device. It will retry when MahaFort Guide is open and back online.'
      : mode === 'feedback' ? 'Your feedback is visible to moderators.'
        : 'Moderators will review this observation before deciding whether to publish a community advisory.'}</p>
    <div className="report-receipt-actions"><button className="report-primary" type="button" onClick={another}>Submit another</button>
      <button type="button" onClick={close}>Return to {fort.name}</button></div>
  </section>;
}
