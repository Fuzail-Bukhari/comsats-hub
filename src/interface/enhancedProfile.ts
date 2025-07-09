// Enhanced Profile Interface with skills and additional fields

export interface Skill {
  id: string;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  category: 'programming' | 'design' | 'language' | 'software' | 'other';
}

export interface SocialLink {
  id: string;
  platform: string;
  url: string;
  verified: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  date: string;
  type: 'certification' | 'project' | 'competition' | 'academic' | 'other';
}

export interface EnhancedProfile {
  // Basic profile fields (from profiles table)
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  bio?: string;
  department?: string;
  starting_year?: string | null;
  ending_year?: string | null;
  is_verified: boolean;
  is_admin?: boolean;
  created_at: string;
  updated_at: string;
  
  // Enhanced fields (from enhanced_profiles table)
  skills: Skill[];
  social_links: SocialLink[];
  achievements: Achievement[];
  interests: string[];
  location?: string;
  phone?: string;
  website_url?: string;
  github_url?: string;
  linkedin_url?: string;
  twitter_url?: string;
  portfolio_url?: string;
  
  // Privacy settings
  privacy_settings: {
    show_email: boolean;
    show_phone?: boolean;
    show_social_links: boolean;
    show_achievements: boolean;
    show_skills: boolean;
    show_interests: boolean;
    profile_visibility: 'public' | 'university' | 'private';
  };
}

// Helper interface for database operations
export interface ProfileTableData {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  bio?: string;
  department?: string;
  starting_year?: string | null;
  ending_year?: string | null;
  is_verified: boolean;
  is_admin?: boolean;
  created_at: string;
  updated_at: string;
}

export interface EnhancedProfileTableData {
  id: string;
  user_id: string;
  skills: Skill[];
  social_links: SocialLink[];
  achievements: Achievement[];
  interests: string[];
  location?: string;
  phone?: string;
  website_url?: string;
  github_url?: string;
  linkedin_url?: string;
  twitter_url?: string;
  portfolio_url?: string;
  privacy_settings: {
    show_email: boolean;
    show_phone?: boolean;
    show_social_links: boolean;
    show_achievements: boolean;
    show_skills: boolean;
    show_interests: boolean;
    profile_visibility: 'public' | 'university' | 'private';
  };
  created_at: string;
  updated_at: string;
}

// Utility function to merge profile and enhanced profile data
export const mergeProfileData = (
  profileData: ProfileTableData,
  enhancedData?: EnhancedProfileTableData | null
): EnhancedProfile => {
  return {
    // From profiles table
    id: profileData.id,
    email: profileData.email,
    full_name: profileData.full_name || '',
    avatar_url: profileData.avatar_url || '',
    bio: profileData.bio || '',
    department: profileData.department || '',
    starting_year: profileData.starting_year,
    ending_year: profileData.ending_year,
    is_verified: profileData.is_verified,
    is_admin: profileData.is_admin,
    created_at: profileData.created_at,
    updated_at: profileData.updated_at,
    
    // From enhanced_profiles table (with defaults)
    skills: enhancedData?.skills || [],
    social_links: enhancedData?.social_links || [],
    achievements: enhancedData?.achievements || [],
    interests: enhancedData?.interests || [],
    location: enhancedData?.location,
    phone: enhancedData?.phone,
    website_url: enhancedData?.website_url || '',
    github_url: enhancedData?.github_url || '',
    linkedin_url: enhancedData?.linkedin_url || '',
    twitter_url: enhancedData?.twitter_url || '',
    portfolio_url: enhancedData?.portfolio_url || '',
    privacy_settings: enhancedData?.privacy_settings || {
      show_email: false,
      show_phone: false,
      show_social_links: true,
      show_achievements: true,
      show_skills: true,
      show_interests: true,
      profile_visibility: 'public'
    }
  };
};

// Utility function to split EnhancedProfile data for database updates
export const splitProfileData = (enhancedProfile: EnhancedProfile) => {
  const profileData: Partial<ProfileTableData> = {
    full_name: enhancedProfile.full_name,
    avatar_url: enhancedProfile.avatar_url,
    bio: enhancedProfile.bio,
    department: enhancedProfile.department,
    starting_year: enhancedProfile.starting_year,
    ending_year: enhancedProfile.ending_year,
    updated_at: new Date().toISOString()
  };

  const enhancedProfileData: Partial<EnhancedProfileTableData> = {
    user_id: enhancedProfile.id,
    skills: enhancedProfile.skills,
    social_links: enhancedProfile.social_links,
    achievements: enhancedProfile.achievements,
    interests: enhancedProfile.interests,
    location: enhancedProfile.location,
    phone: enhancedProfile.phone,
    website_url: enhancedProfile.website_url,
    github_url: enhancedProfile.github_url,
    linkedin_url: enhancedProfile.linkedin_url,
    twitter_url: enhancedProfile.twitter_url,
    portfolio_url: enhancedProfile.portfolio_url,
    privacy_settings: enhancedProfile.privacy_settings,
    updated_at: new Date().toISOString()
  };

  return { profileData, enhancedProfileData };
};

// Profile completion calculation
export const calculateProfileCompletion = (profile: Partial<EnhancedProfile>): number => {
  const fields = [
    'full_name',
    'email', 
    'bio',
    'department',
    'avatar_url',
    'starting_year',
    'ending_year',
    'location'
  ];
  
  const additionalFields = [
    profile?.skills?.length ? 'skills' : null,
    profile?.achievements?.length ? 'achievements' : null,
    profile?.interests?.length ? 'interests' : null,
    profile?.social_links?.length ? 'social_links' : null
  ].filter(Boolean);
  
  const totalFields = fields.length + 4; // 4 additional sections
  const completedFields = fields.filter(field => {
    const value = profile[field as keyof EnhancedProfile];
    return value !== null && value !== undefined && value !== '';
  }).length + additionalFields.length;
  
  return Math.round((completedFields / totalFields) * 100);
};

// Default privacy settings
export const defaultPrivacySettings = {
  show_email: false,
  show_phone: false,
  show_social_links: true,
  profile_visibility: 'university' as const
};
