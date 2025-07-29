import { supabase } from '../lib/supabase';
import { logger } from './logger';

export interface TeamCompatibilityScore {
  userId: string;
  score: number;
  commonSkills: string[];
  commonInterests: string[];
  sameDepartment: boolean;
  bothAvailable: boolean;
}

export const calculateTeamCompatibility = async (
  userId1: string,
  userId2: string
): Promise<number> => {
  try {
    const { data, error } = await supabase
      .rpc('calculate_team_compatibility', {
        user1_id: userId1,
        user2_id: userId2
      });

    if (error) throw error;
    return data || 0;
  } catch (error) {
    logger.error('Error calculating team compatibility:', error);
    return 0;
  }
};

export const findPotentialTeammates = async (
  userId: string,
  filters: {
    skills?: string[];
    department?: string;
    availability?: string;
    limit?: number;
  } = {}
) => {
  try {
    const { data, error } = await supabase
      .rpc('find_potential_teammates', {
        for_user_id: userId,
        skill_filters: filters.skills || [],
        department_filter: filters.department || null,
        availability_filter: filters.availability || null,
        limit_count: filters.limit || 20
      });

    if (error) throw error;
    return data || [];
  } catch (error) {
    logger.error('Error finding potential teammates:', error);
    return [];
  }
};

export const getTeamStats = async (userId: string) => {
  try {
    // Get user's teams
    const { data: teamsData, error: teamsError } = await supabase
      .from('team_members')
      .select('teams(id, status)')
      .eq('user_id', userId)
      .eq('status', 'active');

    if (teamsError) throw teamsError;

    // Get pending invitations
    const { data: invitationsData, error: invitationsError } = await supabase
      .from('team_invitations')
      .select('id')
      .eq('invitee_id', userId)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString());

    if (invitationsError) throw invitationsError;

    const teams = teamsData || [];
    const invitations = invitationsData || [];

    return {
      totalTeams: teams.length,
      activeTeams: teams.filter((t: any) => t.teams?.status === 'open').length,
      completedTeams: teams.filter((t: any) => t.teams?.status === 'closed').length,
      pendingInvitations: invitations.length
    };
  } catch (error) {
    logger.error('Error getting team stats:', error);
    return {
      totalTeams: 0,
      activeTeams: 0,
      completedTeams: 0,
      pendingInvitations: 0
    };
  }
};

export const createTeam = async (teamData: {
  name: string;
  description: string;
  project_type: string;
  max_members: number;
  required_skills: string[];
  tags: string[];
  duration_weeks?: number;
  meeting_frequency?: string;
  time_commitment?: string;
  location_preference?: string;
  leader_id: string;
}) => {
  try {
    const { data, error } = await supabase
      .from('teams')
      .insert([{
        ...teamData,
        current_members: 1,
        status: 'open'
      }])
      .select()
      .single();

    if (error) throw error;

    // Add creator as first member
    const { error: memberError } = await supabase
      .from('team_members')
      .insert([{
        team_id: data.id,
        user_id: teamData.leader_id,
        role: 'leader',
        status: 'active'
      }]);

    if (memberError) {
      logger.error('Error adding team leader as member:', memberError);
      // Don't throw here as the team was created successfully
    }

    return data;
  } catch (error) {
    logger.error('Error creating team:', error);
    throw error;
  }
};

export const sendTeamInvitation = async (
  teamId: string,
  inviterId: string,
  inviteeId: string,
  message?: string
) => {
  try {
    const { error } = await supabase
      .from('team_invitations')
      .insert([{
        team_id: teamId,
        inviter_id: inviterId,
        invitee_id: inviteeId,
        message: message || '',
        status: 'pending',
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      }]);

    if (error) throw error;
    return true;
  } catch (error) {
    logger.error('Error sending team invitation:', error);
    return false;
  }
};

export const respondToTeamInvitation = async (
  invitationId: string,
  response: 'accepted' | 'rejected'
) => {
  try {
    const { error } = await supabase
      .from('team_invitations')
      .update({ status: response })
      .eq('id', invitationId);

    if (error) throw error;
    return true;
  } catch (error) {
    logger.error('Error responding to team invitation:', error);
    return false;
  }
};

export const leaveTeam = async (teamId: string, userId: string) => {
  try {
    const { error } = await supabase
      .from('team_members')
      .delete()
      .eq('team_id', teamId)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  } catch (error) {
    logger.error('Error leaving team:', error);
    return false;
  }
};

export const updateTeamStatus = async (
  teamId: string,
  status: 'open' | 'closed' | 'archived',
  leaderId: string
) => {
  try {
    const { error } = await supabase
      .from('teams')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', teamId)
      .eq('leader_id', leaderId);

    if (error) throw error;
    return true;
  } catch (error) {
    logger.error('Error updating team status:', error);
    return false;
  }
};

export const getTeamMembers = async (teamId: string) => {
  try {
    const { data, error } = await supabase
      .from('team_members')
      .select(`
        id, role, joined_at, status,
        profile:profiles(id, full_name, email, avatar_url, department)
      `)
      .eq('team_id', teamId)
      .eq('status', 'active');

    if (error) throw error;
    return data || [];
  } catch (error) {
    logger.error('Error getting team members:', error);
    return [];
  }
};

export const formatProjectType = (type: string) => {
  const types: Record<string, string> = {
    'academic': 'Academic Project',
    'hackathon': 'Hackathon',
    'research': 'Research Project',
    'startup': 'Startup Project',
    'other': 'Other'
  };
  return types[type] || type;
};

export const formatTimeCommitment = (commitment: string) => {
  const commitments: Record<string, string> = {
    'low': 'Low (1-5 hrs/week)',
    'medium': 'Medium (5-15 hrs/week)',
    'high': 'High (15+ hrs/week)'
  };
  return commitments[commitment] || commitment;
};

export const formatMeetingFrequency = (frequency: string) => {
  const frequencies: Record<string, string> = {
    'daily': 'Daily',
    'weekly': 'Weekly',
    'bi-weekly': 'Bi-weekly',
    'monthly': 'Monthly',
    'as-needed': 'As needed'
  };
  return frequencies[frequency] || frequency;
};

export const formatLocationPreference = (preference: string) => {
  const preferences: Record<string, string> = {
    'remote': 'Remote',
    'hybrid': 'Hybrid',
    'in-person': 'In-person'
  };
  return preferences[preference] || preference;
};

export const getSkillLevelColor = (level: string) => {
  const colors: Record<string, string> = {
    'beginner': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
    'intermediate': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
    'advanced': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200',
    'expert': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
  };
  return colors[level] || 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200';
};

export const getAvailabilityColor = (availability: string) => {
  const colors: Record<string, string> = {
    'available': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
    'busy': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
    'not_available': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
  };
  return colors[availability] || 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200';
};
