export interface Faculty {
  id: string;
  name: string;
  designation: string;
  department: string;
  image_url?: string;
  research_interests?: string[];
  hecapproved: boolean;
  profilelink: string;
  faculty_ratings?: {
    avg_rating: number;
    review_count: number;
  };
}

export interface Profile {
  full_name: string;
  avatar_url: string;
}

export interface Review {
  id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
  profiles: Profile;
}