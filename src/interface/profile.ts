// interfaces/Profile.ts (frontend)
export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  is_verified: boolean;
  is_admin: boolean;
  is_owner: boolean;
  banned: boolean;
  created_at: string;
  starting_year: string | null;
  ending_year: string | null;
  updated_at: string;
  department: string;
  bio: string;
  // Extended verification information
  verification_status?: 'pending' | 'approved' | 'rejected' | null;
  verification_rejection_reason?: string | null;
}