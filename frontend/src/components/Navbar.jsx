import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaBars, FaTimes, FaUserCircle } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import mahaLogo from '../assets/mahalogo.jpeg';

const navItems = [
  ['nav.explore', '/forts'],
  ['nav.campaignMap', '/swarajya-map'],
  ['nav.tripPlanner', '/trip-planner'],
  ['nav.sentinel', '/sentinel'],
  ['nav.bahirji', '/bahirji'],
  ['nav.offlinePacks', '/offline'],
  ['nav.about', '/about'],
];

export default function Navbar() {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useContext(AuthContext);
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);
  useEffect(() => setOpen(false), [pathname, search]);

  const account = isAuthenticated ? '/profile' : '/login';
  const linkStyle = ({ isActive }) =>
    'flex min-h-11 items-center rounded-lg px-3 font-semibold whitespace-nowrap hover:bg-white/10 ' +
    (isActive ? 'text-saffron bg-saffron/10' : 'text-gray-100');

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-royal-black/95 text-white shadow-md backdrop-blur">
      <nav aria-label="Main navigation" className="mx-auto flex min-h-[64px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link to="/" className="flex min-h-11 min-w-0 shrink-0 items-center gap-2 font-cinematic text-sm font-bold sm:text-lg">
          <img src={mahaLogo} alt="" className="h-8 w-8 shrink-0 rounded-full border border-saffron" />
          <span>MahaFort <span className="text-saffron">Guide</span></span>
        </Link>
        <div className="hidden items-center gap-1 text-sm lg:flex">
          {navItems.map(([key, route]) => (
            <NavLink key={route} to={route} className={linkStyle}>{t(key)}</NavLink>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <NavLink to={account} className={linkStyle}>
            {isAuthenticated && user?.avatar
              ? <img src={user.avatar} alt="" className="mr-1.5 h-5 w-5 rounded-full object-cover" />
              : <FaUserCircle className="mr-1.5" aria-hidden="true" />}
            {isAuthenticated ? t('nav.profile') : t('nav.signIn')}
          </NavLink>
          <button
            ref={menuButton}
            type="button"
            aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(value => !value)}
            className="grid h-11 w-11 place-items-center rounded-lg border border-white/15 lg:hidden"
          >
            {open ? <FaTimes aria-hidden="true" /> : <FaBars aria-hidden="true" />}
          </button>
        </div>
      </nav>
      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!open}
        onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); menuButton.current?.focus(); } }}
        className="max-h-[calc(100dvh-7.5rem)] overflow-auto border-t border-white/10 px-3 py-2 lg:hidden"
      >
        <NavLink end to="/" className={linkStyle}>{t('nav.home')}</NavLink>
        {navItems.map(([key, route]) => (
          <NavLink key={route} to={route} className={linkStyle}>{t(key)}</NavLink>
        ))}
      </nav>
    </header>
  );
}
