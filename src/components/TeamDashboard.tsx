import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FiUsers, FiUserPlus, FiCalendar, FiTrendingUp, FiAward
} from 'react-icons/fi';
import { FaGraduationCap, FaRocket, FaFlask, FaLightbulb, FaBuilding } from 'react-icons/fa';
import { Team, TeamInvitation } from '../interface/team';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { logger } from '../utils/logger';

interface TeamDashboardProps {
  className?: string;
}

const projectTypeIcons: Record<string, React.ReactNode> = {
  'academic': <FaGraduationCap className="text-blue-500" />,
  'hackathon': <FaRocket className="text-purple-500" />,
  'research': <FaFlask className="text-green-500" />,
  'startup': <FaLightbulb className="text-amber-500" />,
  'other': <FaBuilding className="text-gray-500" />,
};

interface ExtendedTeam extends Team {
  userRole: string;
  joinedAt: string;
}

const TeamDashboard: React.FC<TeamDashboardProps> = ({ className = '' }) => {
  const [myTeams, setMyTeams] = useState<ExtendedTeam[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTeams: 0,
    activeProjects: 0,
    completedProjects: 0,
    pendingInvitations: 0
  });

  const { user } = useAuth();

  useEffect(() => {
    if (user?.id) {
      fetchTeamData();
    }
  }, [user?.id]);

  const fetchTeamData = async () => {
    try {
      setLoading(true);
      
      // Fetch user's teams (both as member and as leader)
      const { data: teamsData, error: teamsError } = await supabase
        .from('team_members')
        .select(`
          team_id,
          role,
          joined_at,
          teams (
            id, name, description, project_type, max_members, 
            current_members, status, created_at,
            leader:profiles!leader_id(id, full_name, avatar_url)
          )
        `)
        .eq('user_id', user?.id)
        .eq('status', 'active');

      if (teamsError) throw teamsError;

      // Also fetch teams where user is the leader (in case they're not in team_members yet)
      const { data: leaderTeams, error: leaderError } = await supabase
        .from('teams')
        .select(`
          id, name, description, project_type, max_members, 
          current_members, status, created_at,
          leader:profiles!leader_id(id, full_name, avatar_url)
        `)
        .eq('leader_id', user?.id);

      if (leaderError) throw leaderError;

      // Combine both results, avoiding duplicates
      const memberTeams: ExtendedTeam[] = teamsData?.map((item: any) => ({
        ...item.teams,
        userRole: item.role,
        joinedAt: item.joined_at
      })) || [];

      const leaderTeamsFormatted: ExtendedTeam[] = leaderTeams?.map((team: any) => ({
        ...team,
        userRole: 'leader',
        joinedAt: team.created_at
      })) || [];

      // Merge and remove duplicates
      const allTeams = [...memberTeams];
      leaderTeamsFormatted.forEach(leaderTeam => {
        if (!allTeams.find(team => team.id === leaderTeam.id)) {
          allTeams.push(leaderTeam);
        }
      });

      setMyTeams(allTeams);

      // Fetch pending invitations
      const { data: invitationsData, error: invitationsError } = await supabase
        .from('team_invitations')
        .select(`
          id, message, created_at, expires_at,
          team:teams(id, name, description, project_type),
          inviter:profiles!inviter_id(id, full_name, avatar_url, department)
        `)
        .eq('invitee_id', user?.id)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString());

      if (invitationsError) throw invitationsError;

      const formattedInvitations: TeamInvitation[] = invitationsData?.map((item: any) => ({
        id: item.id,
        team_id: item.team.id,
        inviter_id: item.inviter.id,
        invitee_id: user?.id || '',
        message: item.message,
        status: 'pending',
        created_at: item.created_at,
        expires_at: item.expires_at,
        team: {
          id: item.team.id,
          name: item.team.name,
          description: item.team.description,
          project_type: item.team.project_type
        },
        inviter: {
          id: item.inviter.id,
          full_name: item.inviter.full_name,
          avatar_url: item.inviter.avatar_url,
          department: item.inviter.department
        }
      })) || [];

      setInvitations(formattedInvitations);

      // Calculate stats
      setStats({
        totalTeams: allTeams.length,
        activeProjects: allTeams.filter((t: ExtendedTeam) => t.status === 'open').length,
        completedProjects: allTeams.filter((t: ExtendedTeam) => t.status === 'closed').length,
        pendingInvitations: formattedInvitations.length
      });

    } catch (error) {
      logger.error('Failed to fetch team data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInvitationResponse = async (invitationId: string, response: 'accepted' | 'rejected') => {
    try {
      if (response === 'accepted') {
        // Use the secure function to accept invitation
        const { error } = await supabase
          .rpc('accept_team_invitation_safe', {
            invitation_id: invitationId
          });

        if (error) throw error;
        
      } else {
        // Just update the invitation status for rejection
        const { error } = await supabase
          .from('team_invitations')
          .update({ status: response })
          .eq('id', invitationId);

        if (error) throw error;
      }
      
      // Refresh data
      fetchTeamData();
    } catch (error) {
      logger.error('Failed to respond to invitation:', error);
      alert('Failed to respond to invitation. Please try again.');
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    }
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <FiUsers className="text-indigo-500" />
          Team Overview
        </h3>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-indigo-600 dark:text-indigo-400">Total Teams</p>
              <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">{stats.totalTeams}</p>
            </div>
            <FiUsers className="text-indigo-500 text-xl" />
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-600 dark:text-green-400">Active</p>
              <p className="text-2xl font-bold text-green-700 dark:text-green-300">{stats.activeProjects}</p>
            </div>
            <FiTrendingUp className="text-green-500 text-xl" />
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-600 dark:text-blue-400">Completed</p>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{stats.completedProjects}</p>
            </div>
            <FiAward className="text-blue-500 text-xl" />
          </div>
        </div>

        <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-amber-600 dark:text-amber-400">Invitations</p>
              <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{stats.pendingInvitations}</p>
            </div>
            <FiUserPlus className="text-amber-500 text-xl" />
          </div>
        </div>
      </div>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Pending Invitations ({invitations.length})
          </h4>
          <div className="space-y-3">
            {invitations.slice(0, 2).map((invitation) => (
              <motion.div
                key={invitation.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {projectTypeIcons[invitation.team.project_type]}
                      <h5 className="font-medium text-gray-900 dark:text-white">
                        {invitation.team.name}
                      </h5>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      Invited by {invitation.inviter.full_name} • {formatTimeAgo(invitation.created_at)}
                    </p>
                    {invitation.message && (
                      <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                        "{invitation.message}"
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleInvitationResponse(invitation.id, 'accepted')}
                    className="px-3 py-1 bg-green-600 text-white rounded-md text-sm hover:bg-green-700 transition-colors"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleInvitationResponse(invitation.id, 'rejected')}
                    className="px-3 py-1 bg-gray-600 text-white rounded-md text-sm hover:bg-gray-700 transition-colors"
                  >
                    Decline
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Teams */}
      {myTeams.length > 0 ? (
        <div>
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Recent Teams
          </h4>
          <div className="space-y-3">
            {myTeams.slice(0, 3).map((team) => (
              <motion.div
                key={team.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {projectTypeIcons[team.project_type]}
                      <h5 className="font-medium text-gray-900 dark:text-white">
                        {team.name}
                      </h5>
                      {team.userRole === 'leader' && (
                        <span className="px-2 py-1 bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 rounded-full text-xs">
                          Leader
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {team.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <FiUsers />
                        {team.current_members}/{team.max_members}
                      </span>
                      <span className="flex items-center gap-1">
                        <FiCalendar />
                        {formatTimeAgo(team.created_at)}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        team.status === 'open' 
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300'
                      }`}>
                        {team.status}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="bg-gray-100 dark:bg-gray-700 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
            <FiUsers className="text-gray-400 text-2xl" />
          </div>
          <p className="text-gray-500 dark:text-gray-400 mb-2">No teams yet</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            Join or create a team to start collaborating!
          </p>
        </div>
      )}
    </div>
  );
};

export default TeamDashboard;
