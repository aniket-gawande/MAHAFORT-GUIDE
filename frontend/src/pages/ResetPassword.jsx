import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { FaEye, FaEyeSlash, FaLock, FaArrowLeft } from 'react-icons/fa';
import mahaLogo from '../assets/mahalogo.jpeg';
import heroBg from '../assets/hero-fort.jpg';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ResetPassword = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      const msg = t('auth.resetMissingToken');
      setError(msg);
      toast.error(msg);
      return;
    }

    if (password.length < 6) {
      const msg = t('auth.passwordMinLength');
      setError(msg);
      toast.error(msg);
      return;
    }

    if (password !== confirmPassword) {
      const msg = t('auth.passwordMismatch');
      setError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post(
        `${API_URL}/auth/reset-password`,
        { token, password },
        { timeout: 15000 }
      );
      toast.success(data.message || t('auth.resetSuccess'));
      navigate('/login', { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Invalid or expired reset link. Please request a new one.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const getStrength = () => {
    if (!password) return { width: '0%', color: 'bg-gray-600', text: '' };
    if (password.length < 6) return { width: '25%', color: 'bg-red-500', text: 'Weak' };
    if (password.length < 8) return { width: '50%', color: 'bg-yellow-500', text: 'Fair' };
    if (/(?=.*[A-Z])(?=.*\d)/.test(password)) {
      return { width: '100%', color: 'bg-green-500', text: 'Strong' };
    }
    return { width: '75%', color: 'bg-saffron', text: 'Good' };
  };

  const strength = getStrength();

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden py-8">
      <div className="absolute inset-0 z-0">
        <img src={heroBg} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/65" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-black/80" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-saffron/30 blur-xl" />
            <img
              src={mahaLogo}
              alt="MahaFort Logo"
              className="relative h-20 w-20 rounded-full border-2 border-saffron shadow-[0_0_30px_rgba(255,153,51,0.5)]"
            />
          </div>
        </div>

        <div className="bg-black/60 backdrop-blur-xl border border-saffron/30 rounded-2xl p-8 shadow-[0_0_60px_rgba(255,153,51,0.1)]">
          <h1 className="text-2xl sm:text-3xl font-cinematic font-bold text-center text-white mb-2 tracking-wider">
            {t('auth.resetTitleLead')} <span className="text-saffron">{t('auth.resetTitleAccent')}</span>
          </h1>
          <p className="text-center text-gray-400 text-sm mb-7 font-body">
            {t('auth.resetSubtitle')}
          </p>

          {!token ? (
            <div className="space-y-5 text-center">
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
                {t('auth.resetMissingToken')}
              </div>
              <Link
                to="/forgot-password"
                className="inline-block w-full py-3 bg-saffron text-royal-black font-bold rounded-lg hover:bg-white transition-colors"
              >
                {t('auth.requestNewLink')}
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-5 text-sm text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="reset-password"
                    className="block text-sm font-bold text-gray-300 mb-2 tracking-wider uppercase font-body"
                  >
                    {t('auth.newPasswordLabel')}
                  </label>
                  <div className="relative">
                    <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      required
                      autoComplete="new-password"
                      className="w-full pl-11 pr-12 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-saffron focus:ring-1 focus:ring-saffron/50 transition-all font-body"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-saffron transition-colors"
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-2">
                      <div className="h-1 w-full bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${strength.color} transition-all duration-300 rounded-full`}
                          style={{ width: strength.width }}
                        />
                      </div>
                      <p className={`text-xs mt-1 ${strength.color.replace('bg-', 'text-')}`}>
                        {strength.text}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm"
                    className="block text-sm font-bold text-gray-300 mb-2 tracking-wider uppercase font-body"
                  >
                    {t('auth.confirmPassword')}
                  </label>
                  <div className="relative">
                    <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      id="reset-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat your new password"
                      required
                      autoComplete="new-password"
                      className="w-full pl-11 pr-12 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-saffron focus:ring-1 focus:ring-saffron/50 transition-all font-body"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-saffron transition-colors"
                    >
                      {showConfirm ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-gradient-to-r from-saffron to-orange-600 text-white font-bold rounded-lg text-base tracking-wider uppercase hover:from-orange-600 hover:to-saffron transition-all duration-300 shadow-[0_0_20px_rgba(255,153,51,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-cinematic"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white" />
                  ) : (
                    t('auth.updatePassword')
                  )}
                </button>
              </form>
            </>
          )}

          <div className="mt-7 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-saffron/80 hover:text-saffron text-sm transition-colors font-body"
            >
              <FaArrowLeft size={12} /> {t('auth.backToLogin')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
