// interfaces/User.ts (frontend)
export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  is_verified: boolean;
  is_admin: boolean;
  is_owner: boolean;
  banned: boolean;
  created_at: string;
  starting_year: number;
  ending_year: number;
  department: string;
  bio: string;
}