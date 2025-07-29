import { Profile } from '.././interface/profile.ts';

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

export interface Review {
  id: string;
  user_id: string;
  rating: number;
  comment?: string;
  teaching_clarity?: number;
  grading_fairness?: number;
  course_engagement?: number;
  availability_support?: number;
  punctuality?: number;
  assignment_load?: number;
  exam_relevance?: number;
  tags?: string[];
  is_anonymous?: boolean;
  created_at: string;
  status: 'pending' | 'approved' | 'rejected';
  profiles?: Profile;
}