import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FaEnvelope, FaArrowLeft, FaCheckCircle } from 'react-icons/fa';
import mahaLogo from '../assets/mahalogo.jpeg';
import heroBg from '../assets/hero-fort.jpg';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await axios.post(
        `${API_URL}/auth/forgot-password`,
        { email: email.trim() },
        { timeout: 15000 }
      );
      setSent(true);
      toast.success(data.message || 'Reset link sent if the email exists.');
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Could not request password reset. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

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
            RECOVER <span className="text-saffron">SECRET CODE</span>
          </h1>
          <p className="text-center text-gray-400 text-sm mb-7 font-body">
            Enter your registered email and we&apos;ll send you a one-time reset link.
          </p>

          {sent ? (
            <div className="text-center space-y-5">
              <div className="flex justify-center">
                <FaCheckCircle className="text-emerald-400 text-5xl" />
              </div>
              <p className="text-gray-200 text-sm leading-relaxed">
                If an account exists for <strong className="text-saffron">{email}</strong>, a
                password reset link has been sent. Check your inbox (and spam folder) — the link
                expires in <strong>15 minutes</strong>.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="text-saffron/80 hover:text-saffron text-sm underline underline-offset-4"
              >
                Use a different email
              </button>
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
                    htmlFor="forgot-email"
                    className="block text-sm font-bold text-gray-300 mb-2 tracking-wider uppercase font-body"
                  >
                    Subedar Email
                  </label>
                  <div className="relative">
                    <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="subedar@mahafort.com"
                      required
                      autoComplete="email"
                      className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-saffron focus:ring-1 focus:ring-saffron/50 transition-all font-body"
                    />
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
                    'Send Reset Link'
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
              <FaArrowLeft size={12} /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
