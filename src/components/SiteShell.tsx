import { Link, NavLink } from 'react-router-dom';
import { LogIn, Sparkles } from 'lucide-react';
import ThemePicker from './ThemePicker';
import FloatingIcons from './FloatingIcons';
import MusicPlayer from './MusicPlayer';

const links = [['Home', '/'], ['About Yuvika', '/about'], ['First 12 Months', '/first-year'], ['Dreamland', '/dreamland'], ['Special Moments', '/moments'], ['Slideshow', '/slideshow']];

export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <FloatingIcons />
      <div className="shell">
        <header className="hd">
          <div className="hd-top">
            <Link to="/" className="brand"><span className="brand-mark"><Sparkles size={18} /></span><span>Yuvika's <em>Little World</em></span></Link>
            <div className="hd-tools"><ThemePicker /><Link className="login" to="/creator-login" aria-label="Creator login" title="Creator login"><LogIn size={18} /></Link></div>
          </div>
          <nav className="tabs">{links.map(([name, path]) => <NavLink key={path} to={path} end={path === '/'}>{name}</NavLink>)}</nav>
        </header>
        <main>{children}</main>
        <footer className="footer"><span>Made with endless love for Yuvika ✧</span><span>A little girl, a million precious memories.</span></footer>
      </div>
      <MusicPlayer />
    </>
  );
}