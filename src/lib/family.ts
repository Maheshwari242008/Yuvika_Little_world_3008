import type { Profile } from './types';

export const DEFAULT_PROFILE: Profile = {
  display_name: 'Yuvika', birthday: '2023-08-30', short_intro: 'A little girl, a million precious memories.',
  father_name: 'Deepak', mother_name: 'Namrata',
  grandma_name: '', grandpa_name: '', babai_name: '',
  profile_photo_path: null, profile_photo_url: null, profile_photo_public_id: null,
};

export function familyMembers(p: Profile) {
  return [
    { role: 'Grandpa', name: p.grandpa_name, icon: '👴' },
    { role: 'Grandma', name: p.grandma_name, icon: '👵' },
    { role: 'Dad', name: p.father_name, icon: '👨' },
    { role: 'Mum', name: p.mother_name, icon: '👩' },
    { role: 'Babai', name: p.babai_name, icon: '🧑' },
  ].filter(m => m.name);
}

export function joinNames(names: string[]) {
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}
