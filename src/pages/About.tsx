import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ageFromBirthday } from '../lib/age';
import { familyMembers, joinNames } from '../lib/family';
import { albumPhotos, FAMILY } from '../lib/albums';
import type { Photo } from '../lib/types';
import { Heart, Sparkles, CalendarDays } from 'lucide-react';
import { useProfile } from '../components/ProfileProvider';
import Tilt3D from '../components/Tilt3D';

function Page({ kicker, title, children }: { kicker: string; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.section className="inner-page" initial={{ opacity: 0, rotateX: -10, y: 30 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: 0.7 }} style={{ transformPerspective: 1200 }}>
      <div className="page-heading"><div className="section-kicker">{kicker}</div><h1>{title}</h1></div>
      {children}
    </motion.section>
  );
}

export default function About() {
  const { profile, photoUrl } = useProfile();
  const [family, setFamily] = useState<Photo>();
  useEffect(() => { albumPhotos(FAMILY).then(r => setFamily(r[0])); }, []);
  const age = ageFromBirthday(profile.birthday);
  const born = new Date(`${profile.birthday}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <Page kicker="A little about her" title={<>Meet <em>{profile.display_name}.</em></>}>
      <div className="about-layout">
        <Tilt3D className="about-photo-wrap" max={12}>
          <div className="about-photo">
            {photoUrl ? <img src={photoUrl} alt={profile.display_name} /> : (
              <div className="portrait-placeholder"><Heart size={46} /><span>Yuvika's portrait</span><small>Add a profile photo from Family Admin</small></div>
            )}
          </div>
        </Tilt3D>
        <div className="about-copy">
          <h3>{profile.display_name}</h3>
          <p className="section-lead">{profile.short_intro}</p>
          <div className="detail-pills">
            <span className="detail-pill"><CalendarDays size={20} /> Birthday <b>{born}</b></span>
            <span className="detail-pill"><Sparkles size={20} /> Age today <b>{age ? `${age.years} years, ${age.months} months, ${age.days} days` : ''}</b></span>
          </div>
          <p className="muted-note">Her story will grow here, one memory at a time.</p>
        </div>
      </div>
      <div className="keepsake">
        <figure>{family ? <img src={family.secure_url!} alt={family.caption || 'Our family'} /> : <div className="keepsake-empty">Our family photo will live here 💞</div>}<figcaption>{family?.caption || 'Us, and our whole world'}</figcaption></figure>
        <div><h2>The arms that hold her</h2><p>{family?.description || `Dear ${profile.display_name}, before you knew a single word, you knew you were loved. ${joinNames(familyMembers(profile).map(m => m.name))} are the hands that steady your steps and the hearts that keep every giggle safe. This is where your story began, and where you will always belong.`}</p></div>
      </div>
    </Page>
  );
}
