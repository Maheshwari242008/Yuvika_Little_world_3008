import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Toaster } from 'sonner';
import SiteShell from './components/SiteShell';
import { ThemeProvider } from './components/ThemeProvider';
import { ProfileProvider } from './components/ProfileProvider';
import Home from './pages/Home';
import About from './pages/About';
import Dreamland from './pages/Dreamland';
import { Moments } from './pages/Galleries';
import FirstYear from './pages/FirstYear';
import Admin from './pages/Admin';
import Slideshow from './pages/Slideshow';
import CreatorLogin from './pages/CreatorLogin';

export default function App() {
  return (
    <ThemeProvider>
      <ProfileProvider>
        <BrowserRouter>
          <SiteShell>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/first-year" element={<FirstYear />} />
              <Route path="/photos" element={<Navigate to="/first-year" replace />} />
              <Route path="/dreamland" element={<Dreamland />} />
              <Route path="/timeline" element={<Navigate to="/" replace />} />
              <Route path="/moments" element={<Moments />} /><Route path="/slideshow" element={<Slideshow />} />
              <Route path="/favorites" element={<Navigate to="/" replace />} />
              <Route path="/letters" element={<Navigate to="/" replace />} />
              <Route path="/creator-login" element={<CreatorLogin />} />
              <Route path="/creator-dashboard" element={<Admin />} />
              <Route path="/admin" element={<Navigate to="/creator-login" replace />} />
              <Route path="*" element={<section className="inner-page"><div className="page-heading"><h1>Oops, this little path wandered away.</h1><Link className="primary-button" to="/">Return home</Link></div></section>} />
            </Routes>
          </SiteShell>
          <Toaster position="top-center" richColors />
        </BrowserRouter>
      </ProfileProvider>
    </ThemeProvider>
  );
}