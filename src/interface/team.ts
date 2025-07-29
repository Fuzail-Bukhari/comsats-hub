export interface TeamMember {
  id: string;
  user_id: string;
  team_id: string;
  role: 'leader' | 'member';
  joined_at: string;
  status: 'active' | 'pending' | 'removed';
  profile: {
    id: string;
    full_name: string;
    email: string;
    avatar_url?: string;
    department: string;
    bio?: string;
    starting_year?: string;
    ending_year?: string;
  };
}

export interface Team {
  id: string;
  name: string;
  description: string;
  leader_id: string;
  project_type: 'academic' | 'hackathon' | 'research' | 'startup' | 'other';
  max_members: number;
  current_members: number;
  required_skills: string[];
  tags: string[];
  status: 'open' | 'closed' | 'archived';
  created_at: string;
  updated_at: string;
  members: TeamMember[];
  leader: {
    id: string;
    full_name: string;
    avatar_url?: string;
    department: string;
  };
}

export interface TeamInvitation {
  id: string;
  team_id: string;
  inviter_id: string;
  invitee_id: string;
  message?: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  expires_at: string;
  team: {
    id: string;
    name: string;
    description: string;
    project_type: string;
  };
  inviter: {
    id: string;
    full_name: string;
    avatar_url?: string;
    department: string;
  };
}

export interface StudentForTeaming {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
  department: string;
  bio?: string;
  starting_year?: string;
  ending_year?: string;
  current_semester: string;
  skills: Array<{
    id: string;
    name: string;
    level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
    category: string;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    type: string;
    date: string;
  }>;
  interests: string[];
  availability: 'available' | 'busy' | 'not_available';
  preferred_team_size: number;
  looking_for_team: boolean;
  github_url?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  match_score?: number; // Calculated based on skills and interests compatibility
}

export interface TeamCreationData {
  name: string;
  description: string;
  project_type: 'academic' | 'hackathon' | 'research' | 'startup' | 'other';
  max_members: number;
  required_skills: string[];
  tags: string[];
  duration_weeks?: number;
  start_date?: string;
  end_date?: string;
  meeting_frequency?: 'daily' | 'weekly' | 'bi-weekly' | 'monthly' | 'as-needed';
  time_commitment?: 'low' | 'medium' | 'high';
  location_preference?: 'remote' | 'hybrid' | 'in-person';
  whatsapp_link?: string;
  discord_link?: string;
  slack_link?: string;
  github_link?: string;
}
