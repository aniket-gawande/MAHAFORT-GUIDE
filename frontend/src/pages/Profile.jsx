import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { FiCamera, FiCompass, FiDownload, FiMap, FiShield, FiTrash2 } from 'react-icons/fi';
import Navbar from '../components/Navbar';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { AuthContext } from '../context/AuthContext';
import { getLangMeta } from '../i18n';
import { listPacks, listPlans } from '../offline/offlineStore';
import hero from '../assets/hero-fort.jpg';
import './Profile.css';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const dateLabel = (value, locale = 'en-IN') => new Date(value).toLocaleDateString(locale, { dateStyle: 'medium' });
const validDate = value => value && Number.isFinite(Date.parse(value));

function readAssessments() {
  try {
    const rows = JSON.parse(localStorage.getItem('mahafort.sentinel.history.v1'));
    return Array.isArray(rows) ? rows.filter(row => row?.result?.status && row.name) : [];
  } catch {
    return [];
  }
}

async function preparePhoto(file, targetWidth = 384, targetHeight = 384) {
  if (!imageTypes.includes(file.type) || file.size > 8 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG or WebP image up to 8 MB.');
  }
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Choose a valid image.');
    const targetRatio = targetWidth / targetHeight;
    const sourceRatio = image.naturalWidth / image.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = image.naturalWidth;
    let sh = image.naturalHeight;
    if (sourceRatio > targetRatio) {
      sw = Math.round(image.naturalHeight * targetRatio);
      sx = Math.round((image.naturalWidth - sw) / 2);
    } else if (sourceRatio < targetRatio) {
      sh = Math.round(image.naturalWidth / targetRatio);
      sy = Math.round((image.naturalHeight - sh) / 2);
    }
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Photo editing is unavailable in this browser.');
    context.fillStyle = '#211b15';
    context.fillRect(0, 0, targetWidth, targetHeight);
    context.drawImage(image, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
    const photo = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.86));
    if (!photo) throw new Error('Could not prepare this photo. Try another image.');
    return photo;
  } finally {
    URL.revokeObjectURL(source);
  }
}

function MediaProgressBar({ progress, label }) {
  const determinate = typeof progress === 'number' && progress > 0 && progress < 100;
  return (
    <div
      className="profile-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={determinate ? progress : undefined}
    >
      <div
        className={`profile-progress-bar ${determinate ? '' : 'indeterminate'}`}
        style={determinate ? { width: `${progress}%` } : undefined}
      />
    </div>
  );
}

export default function Profile() {
  const { t, i18n } = useTranslation();
  const locale = getLangMeta(i18n.resolvedLanguage || i18n.language).locale;
  const { user, logout, updateAvatar, updateBanner } = useContext(AuthContext);
  const input = useRef(null);
  const bannerInput = useRef(null);
  const [packs, setPacks] = useState(null);
  const [plans, setPlans] = useState(null);
  const [assessments] = useState(readAssessments);
  const [busyTarget, setBusyTarget] = useState(null);
  const [busyAction, setBusyAction] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [mediaError, setMediaError] = useState('');
  const busy = busyTarget !== null;

  useEffect(() => {
    let active = true;
    listPacks().then(rows => { if (active) setPacks(rows); }).catch(() => {});
    listPlans().then(rows => {
      if (active) setPlans(rows.filter(row => row.itinerary?.days?.length)
        .sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function handleUpload(target, event, dimensions, updater, labels) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setMediaError('');
    setBusyTarget(target);
    setBusyAction('upload');
    setUploadProgress(null);
    try {
      const prepared = await preparePhoto(file, dimensions[0], dimensions[1]);
      await updater(prepared, percent => setUploadProgress(percent));
      toast.success(labels.uploaded);
    } catch (error) {
      const fallback = target === 'banner'
        ? 'Could not read this banner. Try another image.'
        : 'Could not read this photo. Try another image.';
      const message = error instanceof DOMException ? fallback : error.message || fallback;
      setMediaError(message);
      toast.error(message);
    } finally {
      setBusyTarget(null);
      setBusyAction('');
      setUploadProgress(null);
    }
  }

  async function handleRemove(target, updater, removedMessage) {
    setMediaError('');
    setBusyTarget(target);
    setBusyAction('remove');
    setUploadProgress(null);
    try {
      await updater(null);
      toast.success(removedMessage);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyTarget(null);
      setBusyAction('');
      setUploadProgress(null);
    }
  }

  const choosePhoto = event =>
    handleUpload('avatar', event, [384, 384], updateAvatar, { uploaded: t('profile.photoUpdated') });
  const removePhoto = () => handleRemove('avatar', updateAvatar, t('profile.photoRemoved'));

  const chooseBanner = event =>
    handleUpload('banner', event, [1200, 400], updateBanner, { uploaded: t('profile.bannerUpdated') });
  const removeBanner = () => handleRemove('banner', updateBanner, t('profile.bannerRemoved'));

  const latest = plans?.[0];
  const itinerary = latest?.itinerary;
  const destinations = [...new Set(itinerary?.days.flatMap(day => (day.forts || []).map(fort => fort.name).filter(Boolean)))];
  const latestAssessment = assessments[0];
  const coverImage = user.banner || hero;
  const bannerBusy = busyTarget === 'banner';
  const avatarBusy = busyTarget === 'avatar';

  return <div className="profile-page" style={{ '--profile-cover': `url(${coverImage})` }}>
    <Navbar />
    <header className="profile-hero">
      <h1>{t('profile.title')}</h1>
      <div className="profile-hero-actions" aria-label="Banner photo controls">
        <input ref={bannerInput} type="file" accept={imageTypes.join(',')} onChange={chooseBanner} hidden />
        <button type="button" onClick={() => bannerInput.current.click()} disabled={busy}>
          <FiCamera aria-hidden="true" /> {user.banner ? t('profile.changeBanner') : t('profile.uploadBanner')}
        </button>
        {user.banner && (
          <button
            type="button"
            className="profile-icon-btn"
            onClick={removeBanner}
            disabled={busy}
            aria-label={t('profile.removeBanner')}
            title={t('profile.removeBanner')}
          >
            <FiTrash2 aria-hidden="true" />
          </button>
        )}
      </div>
      {bannerBusy && (
        <div className="profile-banner-loader">
          <MediaProgressBar
            progress={busyAction === 'upload' ? uploadProgress : null}
            label={busyAction === 'upload' ? t('profile.uploadingBanner') : t('profile.removingBanner')}
          />
          <span className="profile-banner-status" role="status">
            {busyAction === 'upload' ? t('profile.uploadingBanner') : t('profile.removingBanner')}
          </span>
        </div>
      )}
    </header>
    <main className="profile-layout">
      <section aria-label="Account and profile photo" className="profile-panel profile-account">
        <div className="profile-cover" aria-hidden="true" />
        <div className="profile-account-content">
          <div className="profile-avatar">
            <span aria-hidden="true">{user.username?.charAt(0).toUpperCase() || 'M'}</span>
            {user.avatar && <img key={user.avatar} src={user.avatar} alt={user.username ? `${user.username} avatar` : 'Profile avatar'} onError={event => { event.currentTarget.hidden = true; }} />}
            <button className="profile-camera" type="button" onClick={() => input.current.click()} aria-label="Change profile photo" disabled={busy}>
              <FiCamera aria-hidden="true" />
            </button>
            <input ref={input} type="file" accept={imageTypes.join(',')} onChange={choosePhoto} hidden />
          </div>
          <h2>{user.username}</h2>
          <p className="profile-email">{user.email}</p>
          {validDate(user.createdAt) && <p>{t('profile.memberSince', { date: dateLabel(user.createdAt, locale) })}</p>}
          <div className="profile-photo-controls">
            <button type="button" className="profile-primary" onClick={() => input.current.click()} disabled={busy}>
              {user.avatar ? t('profile.changePhoto') : t('profile.uploadPhoto')}
            </button>
            {user.avatar && (
              <button
                type="button"
                className="profile-icon-btn"
                onClick={removePhoto}
                disabled={busy}
                aria-label={t('profile.removePhoto')}
                title={t('profile.removePhoto')}
              >
                <FiTrash2 aria-hidden="true" />
              </button>
            )}
          </div>
          {avatarBusy && (
            <div className="profile-avatar-loader">
              <MediaProgressBar
                progress={busyAction === 'upload' ? uploadProgress : null}
                label={busyAction === 'upload' ? t('profile.uploadingPhoto') : t('profile.removingPhoto')}
              />
              <p className="profile-status-text" role="status">
                {busyAction === 'upload' ? t('profile.uploadingPhoto') : t('profile.removingPhoto')}
              </p>
            </div>
          )}
          <p className="profile-photo-help">{t('profile.photoHelp')}</p>
          {mediaError && <p className="mt-2 text-sm text-red-300" role="alert">{mediaError}</p>}
          <div className="profile-session">
            <button type="button" onClick={logout} disabled={busy}>{t('profile.signOut')}</button>
            {user.role === 'admin' && <Link className="profile-button" to="/admin">{t('profile.adminDashboard')}</Link>}
          </div>
        </div>
      </section>

      <div className="profile-workspace">
        <section className="profile-panel profile-settings" aria-labelledby="profile-settings-title">
          <div className="profile-settings-head">
            <h2 id="profile-settings-title">{t('profile.settingsTitle')}</h2>
            <span className="profile-settings-label">{t('profile.languageLabel')}</span>
          </div>
          <LanguageSwitcher variant="cards" />
          <p className="profile-settings-help">{t('profile.languageHelp')}</p>
        </section>

        <section className="profile-panel profile-activity">
          <h2>{t('profile.savedOnDevice')}</h2>
          <div className="profile-stats">
            {[[packs?.length, t('profile.offlinePacks')], [plans === null ? null : new Set(plans.map(row => JSON.stringify(row.itinerary))).size, t('profile.savedItineraries')], [assessments.length, t('profile.sentinelAssessments')]].map(([count, label]) =>
              <div key={label}><strong>{count ?? '—'}</strong><span>{label}</span></div>
            )}
          </div>
        </section>

        <div className="profile-panel profile-recent">
          <section aria-labelledby="profile-itinerary">
            <h2 id="profile-itinerary">{t('profile.latestItinerary')}</h2>
            {itinerary ? <div className="profile-record">
              <strong>{destinations.join(', ') || t('profile.latestItinerary')}</strong>
              <p>{[validDate(itinerary.startDate) && dateLabel(itinerary.startDate, locale), itinerary.groupSize && `${itinerary.groupSize}`].filter(Boolean).join(' / ')}</p>
              <Link to={packs?.some(pack => pack.id === latest.fortId)
                ? `/offline?fort=${encodeURIComponent(latest.fortId)}`
                : `/trip-planner?fort=${encodeURIComponent(latest.fortId)}`}>
                {packs?.some(pack => pack.id === latest.fortId) ? t('profile.viewItineraryPack') : t('profile.planForFort')}
              </Link>
            </div> : <p>{t('profile.noItinerary')}</p>}
          </section>
          <section aria-labelledby="profile-assessment">
            <h2 id="profile-assessment">{t('profile.latestAssessment')}</h2>
            {latestAssessment ? <div className="profile-record">
              <strong>{latestAssessment.name}</strong>
              <p>{latestAssessment.simulated && 'Rehearsal / '}{latestAssessment.result.status}</p>
              <Link to="/sentinel">{t('profile.openSentinelHistory')}</Link>
            </div> : <p>{t('profile.noAssessment')}</p>}
          </section>
        </div>

        <div className="profile-shortcuts">
          {[
            [FiDownload, '/offline', t('profile.offlinePacks'), t('profile.shortcutOfflineDesc'), t('profile.managePacks')],
            [FiMap, '/trip-planner', t('nav.tripPlanner'), t('profile.shortcutPlannerDesc'), t('profile.planTrek')],
            [FiCompass, '/forts', t('profile.shortcutFortsTitle'), t('profile.shortcutFortsDesc'), t('profile.viewCatalogue')],
          ].map(([Icon, route, title, description, action]) => <Link key={route} to={route} className="profile-panel profile-shortcut">
            <Icon aria-hidden="true" />
            <h2>{title}</h2>
            <p>{description}</p>
            <span>{action}</span>
          </Link>)}
        </div>

        <Link to="/sentinel" className="profile-sentinel"><FiShield aria-hidden="true" /> {t('profile.assessRiskCta')}</Link>
      </div>
    </main>
  </div>;
}
