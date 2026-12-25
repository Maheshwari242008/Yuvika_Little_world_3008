export type ThemeId = 'pastel' | 'galaxy' | 'vintage';
export type Profile = {
  display_name: string; birthday: string; short_intro: string;
  father_name: string; mother_name: string;
  grandma_name: string; grandpa_name: string; babai_name: string;
  profile_photo_path: string | null; profile_photo_url?: string | null; profile_photo_public_id?: string | null;
};
export type Photo = {
  id: string; album_id: string | null; storage_path: string | null; cloudinary_public_id: string | null; secure_url: string | null;
  caption: string | null; description: string | null; photo_date: string | null;
  sort_order: number; is_featured: boolean; is_published: boolean; created_at: string;
};
