import React from 'react';
import { FiCheckCircle, FiClock, FiLock } from 'react-icons/fi';
import avatar from '../../assets/bahirji.jpg';
import { modes } from '../../utils/safety/reportConfig';

export default function ScoutContextPanel({ fort, mode }) {
  return <aside className="report-scout" aria-label="Bahirji reporting guide">
    <div className="report-scout-portrait"><img src={avatar} alt="" /></div>
    <h2>Jai Shivaji, explorer</h2>
    <p>I’m Bahirji, your safety scout. Share an observation from {fort.name} or help improve its guide.</p>
    <ul>
      <li><FiCheckCircle aria-hidden="true" /><span>Moderators review reports before they can appear as trail advisories. General feedback stays private.</span></li>
      <li><FiLock aria-hidden="true" /><span>Leave out names, phone numbers and identifiable faces.</span></li>
      <li><FiClock aria-hidden="true" /><span>Offline submissions retry when this app is open and the connection returns.</span></li>
    </ul>
    <p className="report-tip"><strong>{modes[mode].label} tip</strong><br />{modes[mode].tip}</p>
    <p><a href="tel:112">Urgent emergency? Call 112</a></p>
  </aside>;
}
