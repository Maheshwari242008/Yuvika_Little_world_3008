import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Sparkles, Camera, CalendarDays, Flower2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ageFromBirthday } from '../lib/age';
import { useTheme } from '../components/ThemeProvider';
import { useProfile } from '../components/ProfileProvider';
import { themeIcons } from '../components/themeIcons';
import Tilt3D from '../components/Tilt3D';

const reveal = {
  initial: { opacity: 0, rotateX: -18, y: 40 },
  whileInView: { opacity: 1, rotateX: 0, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.8 },
  style: { transformPerspective: 1200 },
};

export default function Home() {
  const { theme } = useTheme();
  const { profile, photoUrl } = useProfile();
  const age = ageFromBirthday(profile.birthday);
  const icons = themeIcons[theme].slice(0, 6);
  const born = new Date(`${profile.birthday}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <section className="hero">
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <div className="eyebrow"><Sparkles size={18} /> A little world full of love</div>
          <h1>Yuvika's<br /><em>Little World</em></h1>
          <p className="hero-tag">{profile.short_intro}</p>
        </motion.div>

        <motion.div className="hero-stage" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.15 }}>
          <div className="orbit-scene" aria-hidden="true">
            <div className="orbit-ring">
              {icons.map((ic, i) => <span key={i} className="orbit-item" style={{ ['--i' as string]: i }}><i>{ic}</i></span>)}
            </div>
          </div>
          <Tilt3D className="hero-portrait" max={12}>
            <div className="portrait-inner">
              {photoUrl ? <img src={photoUrl} alt="Yuvika" /> : (
                <div className="portrait-placeholder"><Flower2 size={54} /><span>Yuvika's photo</span><small>Add her portrait in Family Admin</small></div>
              )}
            </div>
            <span className="portrait-caption">our little sunshine ♡</span>
          </Tilt3D>
        </motion.div>

        <motion.div className="hero-copy" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
          <p className="hero-intro">Welcome to Yuvika's Little World ✨<br />Every little smile tells a story, every photograph holds a memory, and every moment with Yuvika becomes a treasure forever.</p>
          <Link to="/about" className="primary-button">Explore My World <ArrowRight size={20} /></Link>
          <div className="age-pill"><span>Born {born}</span><b>{age ? `${age.years} years · ${age.months} months · ${age.days} days` : ''}</b></div>
        </motion.div>
        <a className="scroll-cue" href="#welcome"><ArrowDown size={18} /> scroll to explore</a>
      </section>

      <motion.section className="welcome-section" id="welcome" {...reveal}>
        <div className="section-kicker">A little introduction</div>
        <h2>Every day, a new little <em>chapter.</em></h2>
        <p className="section-lead">A growing collection of the moments, photographs, and words that make Yuvika's story her own.</p>
      </motion.section>

      <motion.section className="explore-section" {...reveal}>
        <div className="section-kicker">Little places to explore</div>
        <h2>Her world, lovingly <em>collected.</em></h2>
        <div className="feature-grid">
          {[
            { to: '/first-year', Icon: Camera, title: 'First 12 Months', copy: 'Month by month, watch her grow.' },
            { to: '/dreamland', Icon: Sparkles, title: 'Dreamland', copy: 'A magical map of her outings.' },
            { to: '/moments', Icon: CalendarDays, title: 'Special Moments', copy: 'Birthdays, festivals and happy days.' },
          ].map(({ to, Icon, title, copy }) => (
            <Tilt3D key={to} className="feature-wrap" max={12}>
              <Link to={to} className="feature-card">
                <span className="feature-icon"><Icon size={30} /></span>
                <h3>{title}</h3>
                <p>{copy}</p>
                <ArrowRight size={22} />
              </Link>
            </Tilt3D>
          ))}
        </div>
      </motion.section>
    </>
  );
}