import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import i18n from '../i18n';

export const AuthContext = createContext();
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('mahafort_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) { axios.defaults.headers.common.Authorization = `Bearer ${token}`; localStorage.setItem('mahafort_token', token); }
    else { delete axios.defaults.headers.common.Authorization; localStorage.removeItem('mahafort_token'); }
  }, [token]);

  useEffect(() => {
    if (!token) { setUser(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` }, timeout: 4000 })
      .then(r => { if (active) setUser(r.data.user); })
      .catch(error => {
        if (active && [401, 403].includes(error.response?.status)) { setToken(null); setUser(null); }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const authenticate = async (path, payload) => {
    try {
      const response = await axios.post(`${API_URL}/auth/${path}`, payload, { timeout: 6000 });
      if (!response.data.success) throw Error('Authentication failed');
      setToken(response.data.token); setUser(response.data.user);
      return response.data.user;
    } catch (error) { throw Error(error.response?.data?.message || 'Authentication service unavailable. Please try again when connected.'); }
  };
  const login = (email, password) => authenticate('login', { email, password });
  const register = (username, email, password) => authenticate('register', { username, email, password });
  const googleLogin = credential => authenticate('google', { credential });
  const logout = () => { setToken(null); setUser(null); toast.success(i18n.t('auth.signedOut')); };

  const updateProfileMedia = async (field, photo, onProgress) => {
    const account = user?.id || user?._id;
    const url = `${API_URL}/auth/profile/${field}`;
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const { data } = photo
        ? await axios.put(url, photo, {
            headers: { ...headers, 'Content-Type': 'image/jpeg' },
            timeout: 20000,
            onUploadProgress: progressEvent => {
              if (!onProgress || !progressEvent.total) return;
              onProgress(Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total)));
            },
          })
        : await axios.delete(url, { headers, timeout: 20000 });
      setUser(previous => previous && (previous.id || previous._id) === account
        ? { ...previous, [field]: data[field] }
        : previous);
    } catch (error) {
      throw Error(error.response?.data?.message || 'Could not reach the profile service. Check your connection and try again.');
    }
  };

  const updateAvatar = (photo, onProgress) => updateProfileMedia('avatar', photo, onProgress);
  const updateBanner = (photo, onProgress) => updateProfileMedia('banner', photo, onProgress);

  return <AuthContext.Provider value={{ user, token, loading, isAuthenticated: !!user && !!token, login, register, googleLogin, logout, updateAvatar, updateBanner }}>{children}</AuthContext.Provider>;
};
