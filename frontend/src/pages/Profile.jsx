import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCamera, FiCompass, FiDownload, FiMap, FiShield } from 'react-icons/fi';
import Navbar from '../components/Navbar';
import { AuthContext } from '../context/AuthContext';
import { listPacks, listPlans } from '../offline/offlineStore';
import hero from '../assets/hero-fort.jpg';
import './Profile.css';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const dateLabel = value => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });
const validDate = value => value && Number.isFinite(Date.parse(value));

function readAssessments() {
  try {
    const rows = JSON.parse(localStorage.getItem('mahafort.sentinel.history.v1'));
    return Array.isArray(rows) ? rows.filter(row => row?.result?.status && row.name) : [];
  } catch {
    return [];
  }
}

async function preparePhoto(file) {
  if (!imageTypes.includes(file.type) || file.size > 8 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG or WebP image up to 8 MB.');
  }
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const size = Math.min(image.naturalWidth, image.naturalHeight);
    if (!size) throw new Error('Choose a valid image.');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 384;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Photo editing is unavailable in this browser.');
    context.fillStyle = '#211b15';
    context.fillRect(0, 0, 384, 384);
    context.drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2, size, size, 0, 0, 384, 384);
    const photo = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.86));
    if (!photo) throw new Error('Could not prepare this photo. Try another image.');
    return photo;
  } finally {
    URL.revokeObjectURL(source);
  }
}

export default function Profile() {
  const { user, logout, updateAvatar } = useContext(AuthContext);
  const input = useRef(null);
  const [packs, setPacks] = useState(null);
  const [plans, setPlans] = useState(null);
  const [assessments] = useState(readAssessments);
  const [draft, setDraft] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    listPacks().then(rows => { if (active) setPacks(rows); }).catch(() => {});
    listPlans().then(rows => {
      if (active) setPlans(rows.filter(row => row.itinerary?.days?.length)
        .sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!draft) { setPreview(''); return; }
    const url = URL.createObjectURL(draft);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [draft]);

  async function choosePhoto(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setMessage('');
    setDraft(null);
    try { setDraft(await preparePhoto(file)); }
    catch (error) { setMessage(error instanceof DOMException ? 'Could not read this photo. Try another image.' : error.message); }
    finally { setBusy(false); }
  }

  async function savePhoto(photo) {
    setBusy(true);
    setMessage('');
    try {
      await updateAvatar(photo);
      setDraft(null);
      setMessage(photo ? 'Profile photo updated.' : 'Profile photo removed.');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  const latest = plans?.[0];
  const itinerary = latest?.itinerary;
  const destinations = [...new Set(itinerary?.days.flatMap(day => (day.forts || []).map(fort => fort.name).filter(Boolean)))];
  const latestAssessment = assessments[0];
  const photo = preview || user.avatar;

  return <div className="profile-page" style={{ '--profile-cover': `url(${hero})` }}>
    <Navbar />
    <header className="profile-hero">
      <h1>Your profile</h1>
    </header>
    <main className="profile-layout">
      <section aria-label="Account and profile photo" className="profile-panel profile-account">
        <div className="profile-cover" aria-hidden="true" />
        <div className="profile-account-content">
          <div className="profile-avatar">
            <span aria-hidden="true">{user.username?.charAt(0).toUpperCase() || 'M'}</span>
            {photo && <img key={photo} src={photo} alt={preview ? 'Preview of your selected photo' : 'Your profile photo'} onError={event => { event.currentTarget.hidden = true; }} />}
            <button className="profile-camera" type="button" onClick={() => input.current.click()} aria-label="Choose profile photo" disabled={busy}>
              <FiCamera aria-hidden="true" />
            </button>
            <input ref={input} type="file" accept={imageTypes.join(',')} onChange={choosePhoto} hidden />
          </div>
          <h2>{user.username}</h2>
          <p className="profile-email">{user.email}</p>
          {validDate(user.createdAt) && <p>Member since {dateLabel(user.createdAt)}</p>}
          <div className="profile-photo-controls">
            {draft ? <>
              <button type="button" className="profile-primary" onClick={() => savePhoto(draft)} disabled={busy}>Save photo</button>
              <button type="button" onClick={() => setDraft(null)} disabled={busy}>Cancel</button>
            </> : <>
              <button type="button" className="profile-primary" onClick={() => input.current.click()} disabled={busy}>{user.avatar ? 'Change photo' : 'Upload photo'}</button>
              {user.avatar && <button type="button" onClick={() => savePhoto(null)} disabled={busy}>Remove photo</button>}
            </>}
          </div>
          <p className="profile-photo-help">JPG, PNG or WebP up to 8 MB. Photos are cropped to a square.</p>
          <p role="status">{busy ? 'Working on your photo…' : message}</p>
          <div className="profile-session">
            <button type="button" onClick={logout} disabled={busy}>Sign out</button>
            {user.role === 'admin' && <Link className="profile-button" to="/admin">Admin dashboard</Link>}
          </div>
        </div>
      </section>

      <div className="profile-workspace">
        <section className="profile-panel profile-activity">
          <h2>Saved on this device</h2>
          <div className="profile-stats">
            {[[packs?.length, 'Offline packs'], [plans === null ? null : new Set(plans.map(row => JSON.stringify(row.itinerary))).size, 'Saved itineraries'], [assessments.length, 'Sentinel assessments']].map(([count, label]) =>
              <div key={label}><strong>{count ?? '—'}</strong><span>{label}</span></div>
            )}
          </div>
        </section>

        <div className="profile-panel profile-recent">
          <section aria-labelledby="profile-itinerary">
            <h2 id="profile-itinerary">Latest itinerary</h2>
            {itinerary ? <div className="profile-record">
              <strong>{destinations.join(', ') || 'Saved trek plan'}</strong>
              <p>{[validDate(itinerary.startDate) && dateLabel(itinerary.startDate), itinerary.groupSize && `${itinerary.groupSize} in group`].filter(Boolean).join(' / ')}</p>
              <Link to={packs?.some(pack => pack.id === latest.fortId)
                ? `/offline?fort=${encodeURIComponent(latest.fortId)}`
                : `/trip-planner?fort=${encodeURIComponent(latest.fortId)}`}>
                {packs?.some(pack => pack.id === latest.fortId) ? 'View itinerary in trek pack' : 'Plan for this fort'}
              </Link>
            </div> : <p>{plans ? 'Create a trek itinerary to see it here.' : 'No itinerary available on this device.'}</p>}
          </section>
          <section aria-labelledby="profile-assessment">
            <h2 id="profile-assessment">Latest assessment</h2>
            {latestAssessment ? <div className="profile-record">
              <strong>{latestAssessment.name}</strong>
              <p>{latestAssessment.simulated && 'Rehearsal / '}{latestAssessment.result.status}</p>
              <Link to="/sentinel">Open Sentinel history</Link>
            </div> : <p>Save a Sentinel assessment to see it here.</p>}
          </section>
        </div>

        <div className="profile-shortcuts">
          {[
            [FiDownload, '/offline', 'Offline packs', 'Access saved fort and safety information.', 'Manage packs'],
            [FiMap, '/trip-planner', 'Trip planner', 'Build an itinerary for your next trek.', 'Plan a trek'],
            [FiCompass, '/forts', 'Explore forts', 'Browse Maharashtra’s forts and heritage sites.', 'View catalogue'],
          ].map(([Icon, route, title, description, action]) => <Link key={route} to={route} className="profile-panel profile-shortcut">
            <Icon aria-hidden="true" />
            <h2>{title}</h2>
            <p>{description}</p>
            <span>{action}</span>
          </Link>)}
        </div>

        <Link to="/sentinel" className="profile-sentinel"><FiShield aria-hidden="true" /> Assess trek risk with Sentinel</Link>
      </div>
    </main>
  </div>;
}
