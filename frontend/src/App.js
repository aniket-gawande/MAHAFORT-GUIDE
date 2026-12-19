import React, { Suspense, lazy, useContext, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import EmergencyButton from './components/EmergencyButton';
import BahirjiChatbot from './components/BahirjiChatbot';

// Lazy load all pages for faster initial startup
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const FortDetails = lazy(() => import('./pages/FortDetails'));
const SinhagadDetail = lazy(() => import('./pages/SinhagadDetail'));
const SinhagadItinerary = lazy(() => import('./pages/SinhagadItinerary'));
const MurudJanjiraDetail = lazy(() => import('./pages/MurudJanjiraDetail'));
const VishalgadDetail = lazy(() => import('./pages/VishalgadDetail'));
const SindhudurgDetail = lazy(() => import('./pages/SindhudurgDetail'));
const LohagadDetail = lazy(() => import('./pages/LohagadDetail'));
const TungDetail = lazy(() => import('./pages/TungDetail'));
const Admin = lazy(() => import('./pages/Admin'));
const TripPlanner = lazy(() => import('./pages/TripPlanner'));
const Forts = lazy(() => import('./pages/Forts'));
const Bahirji = lazy(() => import('./pages/Bahirji'));
const Sentinel = lazy(() => import('./pages/Sentinel'));
const Profile = lazy(() => import('./pages/Profile'));
const OfflinePacks = lazy(() => import('./pages/OfflinePacks'));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-900">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500 mx-auto mb-4"></div>
      <p className="text-gray-300">Loading...</p>
    </div>
  </div>
);

// Component to redirect authenticated users away from auth pages
const AuthRoute = ({ children }) => {
  const { isAuthenticated, loading } = useContext(AuthContext);
  if (loading) return <PageLoader />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
};

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Main Pages - accessible to all */}
        <Route path="/" element={<Home />} />
        <Route path="/forts" element={<Forts />} />
        <Route path="/bahirji" element={<Bahirji />} />
        <Route path="/sentinel" element={<Sentinel />} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/offline" element={<OfflinePacks />} />
        <Route path="/about" element={<About />} />

        {/* Auth Pages - redirect to home if already logged in */}
        <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
        <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />

        {/* Fort Detail Pages - Protected, login required */}
        <Route path="/fort/:id" element={<FortDetails />} />
        <Route path="/forts/:id" element={<FortDetails />} />
        <Route path="/fort/sinhagad" element={
          <ProtectedRoute><SinhagadDetail /></ProtectedRoute>
        } />
        <Route path="/sinhagad-itinerary" element={
          <ProtectedRoute><SinhagadItinerary /></ProtectedRoute>
        } />
        <Route path="/fort/murud-janjira" element={
          <ProtectedRoute><MurudJanjiraDetail /></ProtectedRoute>
        } />
        <Route path="/fort/murud_janjira" element={
          <ProtectedRoute><MurudJanjiraDetail /></ProtectedRoute>
        } />
        <Route path="/fort/vishalgad" element={
          <ProtectedRoute><VishalgadDetail /></ProtectedRoute>
        } />
        <Route path="/fort/sindhudurg" element={
          <ProtectedRoute><SindhudurgDetail /></ProtectedRoute>
        } />
        <Route path="/fort/lohagad" element={
          <ProtectedRoute><LohagadDetail /></ProtectedRoute>
        } />
        <Route path="/fort/tung" element={
          <ProtectedRoute><TungDetail /></ProtectedRoute>
        } />

        {/* Admin - Protected */}
        <Route path="/admin" element={<Admin />} />

        {/* Trip Planner */}
        <Route path="/trip-planner" element={<TripPlanner />} />

        {/* Catch all route - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  useEffect(() => {
    const onReconnect = () => import('./offline/sync').then(({ synchronizeSavedPacks }) => synchronizeSavedPacks()).catch(() => {});
    window.addEventListener('online', onReconnect);
    return () => window.removeEventListener('online', onReconnect);
  }, []);
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <AppRoutes />
          <BahirjiChatbot />
          <EmergencyButton />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
