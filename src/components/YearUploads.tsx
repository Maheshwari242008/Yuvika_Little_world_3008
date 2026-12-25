import { useState } from 'react';
import { ageFromBirthday } from '../lib/age';
import { SLIDE_PREFIX } from '../lib/memories';
import { useProfile } from './ProfileProvider';
import { CollectionSection } from './Studio';

/** Upload photos straight into one year's slideshow. */
export default function YearUploads() {
  const { profile } = useProfile();
  const current = (ageFromBirthday(profile.birthday)?.years ?? 0) + 1;
  const [year, setYear] = useState(1);
  return <>
    <div className="editor-card">
      <label>Which year?<select value={year} onChange={e => setYear(+e.target.value)}>
        {Array.from({ length: current }, (_, n) => <option key={n} value={n + 1}>Year {n + 1}</option>)}
      </select></label>
    </div>
    <CollectionSection key={year} slug={`${SLIDE_PREFIX}${year}`} title={`Year ${year} slideshow`} hint="Choose photos, then press Save. They play in the Slideshow tab." />
  </>;
}