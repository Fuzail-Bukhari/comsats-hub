import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiUsers, FiPlus, FiSearch, FiFilter, FiGithub,
  FiLinkedin, FiExternalLink,
  FiUser, FiX, FiChevronDown, FiChevronUp, FiCalendar
} from 'react-icons/fi';
import {
  FaPython, FaJs, FaReact, FaNodeJs, FaJava, FaDatabase,
  FaAndroid, FaApple, FaDocker, FaAws, FaGitAlt, FaGraduationCap,
  FaRocket, FaFlask, FaLightbulb, FaBuilding
} from 'react-icons/fa';
import { SiTypescript, SiNextdotjs, SiTailwindcss, SiMongodb, SiPostgresql } from 'react-icons/si';
import { StudentForTeaming, TeamCreationData, Team } from '../../interface/team';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import { sanitizeInput } from '../../utils/validation';
import { logger } from '../../utils/logger';
import { calculateSemester } from '../../components/services/calculateSemester';

const skillIcons: Record<string, React.ReactNode> = {
  'JavaScript': <FaJs className="text-yellow-500" />,
  'TypeScript': <SiTypescript className="text-blue-500" />,
  'Python': <FaPython className="text-green-500" />,
  'React': <FaReact className="text-blue-400" />,
  'Node.js': <FaNodeJs className="text-green-400" />,
  'Java': <FaJava className="text-red-500" />,
  'Next.js': <SiNextdotjs className="text-black dark:text-white" />,
  'MongoDB': <SiMongodb className="text-green-600" />,
  'PostgreSQL': <SiPostgresql className="text-blue-600" />,
  'Docker': <FaDocker className="text-blue-500" />,
  'AWS': <FaAws className="text-orange-500" />,
  'Git': <FaGitAlt className="text-red-500" />,
  'Database': <FaDatabase className="text-gray-500" />,
  'Android': <FaAndroid className="text-green-500" />,
  'iOS': <FaApple className="text-gray-700" />,
  'Tailwind': <SiTailwindcss className="text-teal-500" />,
};

const TeamManagementPage: React.FC = () => {
  const { user } = useAuth();

  // Toast notification function
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    const toast = document.createElement('div');
    const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';
    toast.className = `fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300 transform translate-x-full`;
    toast.textContent = message;
    document.body.appendChild(toast);

    // Slide in animation
    setTimeout(() => {
      toast.classList.remove('translate-x-full');
    }, 100);

    // Remove toast after 3 seconds
    setTimeout(() => {
      toast.classList.add('translate-x-full');
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 300);
    }, 3000);
  };
  const [activeTab, setActiveTab] = useState<'browse' | 'myTeams' | 'create'>('browse');
  const [students, setStudents] = useState<StudentForTeaming[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSkills, setFilterSkills] = useState<string[]>([]);
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterAvailability, setFilterAvailability] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // States for profile viewing and invitations
  const [selectedStudent, setSelectedStudent] = useState<StudentForTeaming | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');
  const [myTeams, setMyTeams] = useState<{ id: string; name: string; project_type: string; max_members: number; current_members: number }[]>([]);
  const [selectedTeamForInvite, setSelectedTeamForInvite] = useState<string>('');
  const [userTeams, setUserTeams] = useState<any[]>([]);
  const [selectedTeamForDetails, setSelectedTeamForDetails] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [studentTeamMemberships, setStudentTeamMemberships] = useState<Record<string, any>>({});

  const [teamForm, setTeamForm] = useState<TeamCreationData>({
    name: '',
    description: '',
    project_type: 'academic',
    max_members: 5,
    required_skills: [],
    tags: [],
    duration_weeks: 12,
    meeting_frequency: 'weekly',
    time_commitment: 'medium',
    location_preference: 'hybrid'
  });

  // Fetch team memberships for students to show which are already in your teams
  const fetchStudentTeamMemberships = useCallback(async (studentIds: string[]) => {
    if (!user?.id || studentIds.length === 0) return;

    try {
      // Get all teams where current user is leader
      const { data: userTeamsData, error: userTeamsError } = await supabase
        .from('teams')
        .select('id, name')
        .eq('leader_id', user.id);

      if (userTeamsError) throw userTeamsError;

      const userTeamIds = userTeamsData.map(team => team.id);

      if (userTeamIds.length === 0) {
        setStudentTeamMemberships({});
        return;
      }

      // Get memberships for these students in user's teams
      const { data: membershipsData, error: membershipsError } = await supabase
        .from('team_members')
        .select(`
          user_id,
          team_id,
          role,
          teams!inner(id, name)
        `)
        .in('user_id', studentIds)
        .in('team_id', userTeamIds)
        .eq('status', 'active');

      if (membershipsError) throw membershipsError;

      // Create lookup object
      const memberships: Record<string, any> = {};
      membershipsData?.forEach((membership: any) => {
        memberships[membership.user_id] = {
          teamId: membership.team_id,
          teamName: membership.teams.name,
          role: membership.role
        };
      });

      setStudentTeamMemberships(memberships);
    } catch (error) {
      logger.error('Failed to fetch student team memberships:', error);
    }
  }, [user?.id]);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id, full_name, email, avatar_url, department, bio, 
          starting_year, ending_year,
          enhanced_profiles (
            skills, achievements, interests, availability, 
            looking_for_team, github_url, linkedin_url, portfolio_url
          )
        `)
        .eq('is_verified', true)
        .neq('id', user?.id);

      if (error) throw error;

      const formattedStudents: StudentForTeaming[] = data.map((profile: any) => ({
        id: profile.id,
        full_name: profile.full_name,
        email: profile.email,
        avatar_url: profile.avatar_url,
        department: profile.department,
        bio: profile.bio,
        starting_year: profile.starting_year,
        ending_year: profile.ending_year,
        current_semester: calculateSemester(profile.starting_year, profile.ending_year),
        skills: profile.enhanced_profiles?.[0]?.skills || [],
        achievements: profile.enhanced_profiles?.[0]?.achievements || [],
        interests: profile.enhanced_profiles?.[0]?.interests || [],
        availability: profile.enhanced_profiles?.[0]?.availability || 'available',
        preferred_team_size: 4,
        looking_for_team: profile.enhanced_profiles?.[0]?.looking_for_team || false,
        github_url: profile.enhanced_profiles?.[0]?.github_url,
        linkedin_url: profile.enhanced_profiles?.[0]?.linkedin_url,
        portfolio_url: profile.enhanced_profiles?.[0]?.portfolio_url,
      }));

      setStudents(formattedStudents);

      // Also fetch team memberships for these students
      await fetchStudentTeamMemberships(formattedStudents.map(s => s.id));
    } catch (error) {
      logger.error('Failed to fetch students:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id, fetchStudentTeamMemberships]);

  // Fetch detailed team information with members
  const fetchTeamDetails = useCallback(async (teamId: string) => {
    try {
      setLoading(true);

      // Fetch team details
      const { data: teamData, error: teamError } = await supabase
        .from('teams')
        .select(`
          *,
          leader:profiles!leader_id(id, full_name, avatar_url, email, department)
        `)
        .eq('id', teamId)
        .single();

      if (teamError) throw teamError;

      // Fetch team members
      const { data: membersData, error: membersError } = await supabase
        .from('team_members')
        .select(`
          *,
          profiles(id, full_name, avatar_url, email, department)
        `)
        .eq('team_id', teamId)
        .eq('status', 'active');

      if (membersError) throw membersError;

      setSelectedTeamForDetails({ ...teamData, members: membersData || [] });
      setTeamMembers(membersData || []);
    } catch (error) {
      logger.error('Failed to fetch team details:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Remove team member (for leaders)
  const removeTeamMember = useCallback(async (teamId: string, memberId: string) => {
    try {
      if (!user?.id) return;

      // Check if current user is team leader
      const { data: teamData, error: teamError } = await supabase
        .from('teams')
        .select('leader_id, current_members')
        .eq('id', teamId)
        .single();

      if (teamError || teamData.leader_id !== user.id) {
        showToast('Only team leaders can remove members', 'error');
        return;
      }

      // Update member status
      const { error: updateError } = await supabase
        .from('team_members')
        .update({ status: 'removed' })
        .eq('team_id', teamId)
        .eq('user_id', memberId);

      if (updateError) throw updateError;

      // Update team member count manually
      const newMemberCount = Math.max(1, teamData.current_members - 1); // Ensure it doesn't go below 1 (for the leader)
      const { error: countError } = await supabase
        .from('teams')
        .update({ current_members: newMemberCount })
        .eq('id', teamId);

      if (countError) throw countError;

      // Refresh team details
      await fetchTeamDetails(teamId);
      showToast('Member removed successfully');
    } catch (error) {
      logger.error('Failed to remove team member:', error);
      showToast('Failed to remove team member', 'error');
    }
  }, [user?.id, fetchTeamDetails]);

  const getSkillLevelColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200';
      case 'intermediate': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200';
      case 'advanced': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200';
      case 'expert': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200';
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = (student.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (student.department?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (student.skills || []).some((skill: any) =>
        (skill.name?.toLowerCase() || '').includes(searchTerm.toLowerCase())
      );

    const matchesDepartment = !filterDepartment || student.department === filterDepartment;
    const matchesAvailability = !filterAvailability || student.availability === filterAvailability;
    const matchesSkills = filterSkills.length === 0 ||
      filterSkills.some(skill =>
        (student.skills || []).some((s: any) => (s.name?.toLowerCase() || '').includes(skill.toLowerCase()))
      );

    return matchesSearch && matchesDepartment && matchesAvailability && matchesSkills;
  });

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('teams')
        .insert([{
          ...teamForm,
          leader_id: user.id,
          current_members: 1,
          status: 'open'
        }])
        .select()
        .single();

      if (error) throw error;

      // Add creator as first member
      await supabase
        .from('team_members')
        .insert([{
          team_id: data.id,
          user_id: user.id,
          role: 'leader',
          status: 'active'
        }]);

      // Reset form
      setTeamForm({
        name: '',
        description: '',
        project_type: 'academic',
        max_members: 5,
        required_skills: [],
        tags: [],
        duration_weeks: 12,
        meeting_frequency: 'weekly',
        time_commitment: 'medium',
        location_preference: 'hybrid'
      });

      // Show success message
      showToast('Team created successfully!');

      setActiveTab('myTeams');
      fetchUserTeams();
    } catch (error) {
      logger.error('Failed to create team:', error);
      showToast('Failed to create team', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fetch user's teams for invitation purposes
  const fetchMyTeams = useCallback(async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('teams')
        .select('id, name, project_type, max_members, current_members')
        .eq('leader_id', user.id)
        .eq('status', 'open');

      if (error) throw error;
      setMyTeams(data || []);
    } catch (error) {
      logger.error('Failed to fetch user teams:', error);
    }
  }, [user?.id]);

  // Fetch all teams where user is a member or leader
  const fetchUserTeams = useCallback(async () => {
    if (!user?.id) return;

    try {
      setLoading(true);

      // Fetch teams where user is a member
      const { data: memberTeams, error: memberError } = await supabase
        .from('team_members')
        .select(`
          role,
          joined_at,
          teams (
            id, name, description, project_type, max_members, 
            current_members, status, created_at,
            leader:profiles!leader_id(id, full_name, avatar_url)
          )
        `)
        .eq('user_id', user.id)
        .eq('status', 'active');

      if (memberError) throw memberError;

      // Fetch teams where user is the leader
      const { data: leaderTeams, error: leaderError } = await supabase
        .from('teams')
        .select(`
          id, name, description, project_type, max_members, 
          current_members, status, created_at,
          leader:profiles!leader_id(id, full_name, avatar_url)
        `)
        .eq('leader_id', user.id);

      if (leaderError) throw leaderError;

      // Combine both results
      const allUserTeams: Team[] = [];

      if (memberTeams) {
        memberTeams.forEach((item: any) => {
          allUserTeams.push({
            ...item.teams,
            userRole: item.role,
            joinedAt: item.joined_at
          });
        });
      }

      if (leaderTeams) {
        leaderTeams.forEach((team: any) => {
          if (!allUserTeams.find(t => t.id === team.id)) {
            allUserTeams.push({
              ...team,
              userRole: 'leader',
              joinedAt: team.created_at
            });
          }
        });
      }

      setUserTeams(allUserTeams);
    } catch (error) {
      logger.error('Failed to fetch user teams:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const handleViewProfile = (student: StudentForTeaming) => {
    setSelectedStudent(student);
  };

  const handleInviteStudent = (student: StudentForTeaming) => {
    setSelectedStudent(student);
    setShowInviteModal(true);
    fetchMyTeams();
  };

  const sendInvitation = async () => {
    if (!selectedStudent || !selectedTeamForInvite || !user?.id) return;

    try {
      // Clean up any old invitations (expired, rejected, or accepted) for this user and team
      await supabase
        .from('team_invitations')
        .delete()
        .eq('team_id', selectedTeamForInvite)
        .eq('invitee_id', selectedStudent.id)
        .in('status', ['expired', 'rejected', 'accepted']);

      // Check if there's already a pending invitation for this user and team
      const { data: existingInvitation, error: inviteCheckError } = await supabase
        .from('team_invitations')
        .select('id, status')
        .eq('team_id', selectedTeamForInvite)
        .eq('invitee_id', selectedStudent.id)
        .eq('status', 'pending')
        .single();

      if (inviteCheckError && inviteCheckError.code !== 'PGRST116') {
        throw inviteCheckError;
      }

      if (existingInvitation) {
        showToast('User already has a pending invitation for this team', 'error');
        return;
      }

      // Check if user is already a member of this team using the secure function
      const { data: membershipData, error: memberCheckError } = await supabase
        .rpc('check_team_membership', {
          team_uuid: selectedTeamForInvite,
          user_uuid: selectedStudent.id
        });

      if (memberCheckError) {
        // If the function call fails, fall back to direct query
        console.warn('Membership check function failed, using direct query:', memberCheckError);

        const { data: existingMember, error: directCheckError } = await supabase
          .from('team_members')
          .select('status')
          .eq('team_id', selectedTeamForInvite)
          .eq('user_id', selectedStudent.id)
          .eq('status', 'active')
          .single();

        if (directCheckError && directCheckError.code !== 'PGRST116') {
          throw directCheckError;
        }

        if (existingMember) {
          showToast('User is already a member of this team', 'error');
          return;
        }
      } else {
        // Check if user is already an active member
        const activeMembership = membershipData?.find((m: any) => m.membership_status === 'active');
        if (activeMembership) {
          showToast('User is already a member of this team', 'error');
          return;
        }
      }

      // Create new invitation
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      const { error } = await supabase
        .from('team_invitations')
        .insert({
          team_id: selectedTeamForInvite,
          inviter_id: user.id,
          invitee_id: selectedStudent.id,
          message: inviteMessage,
          expires_at: expiresAt.toISOString(),
          status: 'pending'
        });

      if (error) throw error;

      setShowInviteModal(false);
      setInviteMessage('');
      setSelectedTeamForInvite('');
      setSelectedStudent(null);

      showToast(`Invitation sent to ${selectedStudent.full_name} successfully!`);
    } catch (error) {
      logger.error('Failed to send invitation:', error);
      showToast('Failed to send invitation', 'error');
    }
  };

  useEffect(() => {
    fetchStudents();
    if (activeTab === 'myTeams') {
      fetchUserTeams();
    }
  }, [fetchStudents, fetchUserTeams, activeTab]);

  const StudentCard = ({ student }: { student: StudentForTeaming }) => {
    const isInMyTeam = studentTeamMemberships[student.id];

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all duration-200 shadow-sm hover:shadow-md"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            {student.avatar_url ? (
              <img
                src={student.avatar_url}
                alt={student.full_name}
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                <FiUser className="text-indigo-600 dark:text-indigo-400" />
              </div>
            )}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{student.full_name}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{student.department}</p>
              <p className="text-xs text-indigo-600 dark:text-indigo-400">
                Semester {student.current_semester}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end space-y-1">
            {isInMyTeam && (
              <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200 rounded-full text-xs font-medium">
                In your team: {isInMyTeam.teamName}
              </span>
            )}
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${student.availability === 'available'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                  : student.availability === 'busy'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
                }`}>
                {student.availability}
              </span>
              {student.looking_for_team && (
                <span className="px-2 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200 rounded-full text-xs font-medium">
                  Looking for team
                </span>
              )}
            </div>
          </div>
        </div>

        {student.skills && student.skills.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Skills</h4>
            <div className="flex flex-wrap gap-1">
              {student.skills.slice(0, 6).map((skill: any, index: number) => (
                <span
                  key={index}
                  className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 ${getSkillLevelColor(skill.level)}`}
                >
                  {skillIcons[skill.name] || null}
                  {skill.name}
                </span>
              ))}
              {student.skills.length > 6 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400 rounded-full text-xs">
                  +{student.skills.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2">
            {student.github_url && (
              <a
                href={student.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <FiGithub className="text-lg" />
              </a>
            )}
            {student.linkedin_url && (
              <a
                href={student.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
              >
                <FiLinkedin className="text-lg" />
              </a>
            )}
            {student.portfolio_url && (
              <a
                href={student.portfolio_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-600 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
              >
                <FiExternalLink className="text-lg" />
              </a>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleViewProfile(student)}
              className="px-3 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm transition-colors"
            >
              View Profile
            </button>
            <button
              onClick={() => handleInviteStudent(student)}
              disabled={!!isInMyTeam}
              className={`px-3 py-1 rounded-md text-sm transition-colors ${isInMyTeam
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-600 dark:text-gray-400'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              title={isInMyTeam ? `Already in your team: ${isInMyTeam.teamName}` : 'Invite to team'}
            >
              {isInMyTeam ? 'In Team' : 'Invite'}
            </button>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="bg-indigo-100 dark:bg-indigo-900/30 p-2 rounded-lg">
                <FiUsers className="text-indigo-600 dark:text-indigo-400 text-xl" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Team Management</h1>
                <p className="text-gray-600 dark:text-gray-400">Find teammates and create amazing projects</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Navigation Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 mb-8"
        >
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'browse', label: 'Browse Students', icon: FiSearch },
              { id: 'myTeams', label: 'My Teams', icon: FiUsers },
              { id: 'create', label: 'Create Team', icon: FiPlus },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === tab.id
                      ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                >
                  <Icon className="text-lg" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 min-h-[600px]"
        >
          <div className="p-6 md:p-8">
            {activeTab === 'browse' && (
              <div className="space-y-6">
                {/* Search and Filters */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 max-w-md">
                      <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search students by name, department, or skills..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => setShowFilters(!showFilters)}
                      className="flex items-center space-x-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                      <FiFilter />
                      <span>Filters</span>
                      {showFilters ? <FiChevronUp /> : <FiChevronDown />}
                    </button>
                  </div>

                  <AnimatePresence>
                    {showFilters && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                      >
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Department
                          </label>
                          <select
                            value={filterDepartment}
                            onChange={(e) => setFilterDepartment(e.target.value)}
                            className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          >
                            <option value="">All Departments</option>
                            <option value="Computer Science">Computer Science</option>
                            <option value="Software Engineering">Software Engineering</option>
                            <option value="Data Science">Data Science</option>
                            <option value="Cybersecurity">Cybersecurity</option>
                            <option value="AI & Machine Learning">AI & Machine Learning</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Availability
                          </label>
                          <select
                            value={filterAvailability}
                            onChange={(e) => setFilterAvailability(e.target.value)}
                            className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          >
                            <option value="">All Availabilities</option>
                            <option value="available">Available</option>
                            <option value="busy">Busy</option>
                            <option value="not_available">Not Available</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Skills
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., React, Python, Node.js"
                            value={filterSkills.join(', ')}
                            onChange={(e) => setFilterSkills(e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                            className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Results */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-gray-600 dark:text-gray-400">
                      Found {filteredStudents.length} students
                    </p>
                  </div>

                  {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 animate-pulse">
                          <div className="flex items-center space-x-3 mb-4">
                            <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                            <div className="flex-1">
                              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded"></div>
                            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredStudents.map((student) => (
                        <StudentCard key={student.id} student={student} />
                      ))}
                    </div>
                  )}

                  {!loading && filteredStudents.length === 0 && (
                    <div className="text-center py-12">
                      <div className="bg-gray-100 dark:bg-gray-700 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                        <FiUsers className="text-gray-400 text-2xl" />
                      </div>
                      <p className="text-gray-500 dark:text-gray-400">No students found matching your criteria</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'create' && (
              <div className="max-w-2xl mx-auto">
                <form onSubmit={handleCreateTeam} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Team Name
                    </label>
                    <input
                      type="text"
                      required
                      value={teamForm.name}
                      onChange={(e) => setTeamForm({ ...teamForm, name: sanitizeInput(e.target.value) })}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Enter a catchy team name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={teamForm.description}
                      onChange={(e) => setTeamForm({ ...teamForm, description: sanitizeInput(e.target.value) })}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Describe your project and what you're looking for in teammates"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Project Type
                      </label>
                      <select
                        value={teamForm.project_type}
                        onChange={(e) => setTeamForm({ ...teamForm, project_type: e.target.value as any })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="academic">Academic Project</option>
                        <option value="hackathon">Hackathon</option>
                        <option value="research">Research</option>
                        <option value="startup">Startup</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Max Members
                      </label>
                      <input
                        type="number"
                        min="2"
                        max="10"
                        value={teamForm.max_members}
                        onChange={(e) => setTeamForm({ ...teamForm, max_members: parseInt(e.target.value) })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Required Skills
                    </label>
                    <input
                      type="text"
                      value={teamForm.required_skills.join(', ')}
                      onChange={(e) => {
                        const skills = e.target.value.split(',').map(s => s.trim()).filter(s => s.length > 0);
                        setTeamForm({ ...teamForm, required_skills: skills });
                      }}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="e.g., React, Python, UI/UX Design, Machine Learning"
                    />
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Separate skills with commas
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Tags
                    </label>
                    <input
                      type="text"
                      value={teamForm.tags.join(', ')}
                      onChange={(e) => {
                        const tags = e.target.value.split(',').map(s => s.trim()).filter(s => s.length > 0);
                        setTeamForm({ ...teamForm, tags });
                      }}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="e.g., Web Development, Mobile App, AI/ML, Fintech"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Time Commitment
                      </label>
                      <select
                        value={teamForm.time_commitment}
                        onChange={(e) => setTeamForm({ ...teamForm, time_commitment: e.target.value as any })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="low">Low (1-5 hrs/week)</option>
                        <option value="medium">Medium (5-15 hrs/week)</option>
                        <option value="high">High (15+ hrs/week)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Meeting Frequency
                      </label>
                      <select
                        value={teamForm.meeting_frequency}
                        onChange={(e) => setTeamForm({ ...teamForm, meeting_frequency: e.target.value as any })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="bi-weekly">Bi-weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="as-needed">As needed</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Location Preference
                      </label>
                      <select
                        value={teamForm.location_preference}
                        onChange={(e) => setTeamForm({ ...teamForm, location_preference: e.target.value as any })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="remote">Remote</option>
                        <option value="hybrid">Hybrid</option>
                        <option value="in-person">In-person</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-4 pt-6">
                    <button
                      type="button"
                      onClick={() => setActiveTab('browse')}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {loading ? 'Creating...' : 'Create Team'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'myTeams' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    My Teams ({userTeams.length})
                  </h3>
                  <button
                    onClick={() => setActiveTab('create')}
                    className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    <FiPlus className="text-sm" />
                    <span>Create New Team</span>
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 animate-pulse">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
                        <div className="space-y-2">
                          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded"></div>
                          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : userTeams.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {userTeams.map((team) => (
                      <motion.div
                        key={team.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all duration-200 shadow-sm hover:shadow-md"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-lg ${team.project_type === 'academic' ? 'bg-blue-100 dark:bg-blue-900/30' :
                                team.project_type === 'hackathon' ? 'bg-purple-100 dark:bg-purple-900/30' :
                                  team.project_type === 'research' ? 'bg-green-100 dark:bg-green-900/30' :
                                    team.project_type === 'startup' ? 'bg-amber-100 dark:bg-amber-900/30' :
                                      'bg-gray-100 dark:bg-gray-900/30'
                              }`}>
                              {team.project_type === 'academic' && <FaGraduationCap className="text-blue-500" />}
                              {team.project_type === 'hackathon' && <FaRocket className="text-purple-500" />}
                              {team.project_type === 'research' && <FaFlask className="text-green-500" />}
                              {team.project_type === 'startup' && <FaLightbulb className="text-amber-500" />}
                              {team.project_type === 'other' && <FaBuilding className="text-gray-500" />}
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900 dark:text-white">{team.name}</h3>
                              <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">{team.project_type}</p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end space-y-1">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${team.userRole === 'leader'
                                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200'
                                : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                              }`}>
                              {team.userRole}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs ${team.status === 'open'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300'
                              }`}>
                              {team.status}
                            </span>
                          </div>
                        </div>

                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">
                          {team.description}
                        </p>

                        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
                          <div className="flex items-center space-x-4">
                            <span className="flex items-center gap-1">
                              <FiUsers />
                              {team.current_members}/{team.max_members}
                            </span>
                            <span className="flex items-center gap-1">
                              <FiCalendar />
                              {new Date(team.joinedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
                          <div className="flex items-center space-x-2">
                            {team.leader && team.leader.avatar_url ? (
                              <img
                                src={team.leader.avatar_url}
                                alt={team.leader.full_name}
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                                <FiUser className="text-gray-400 text-xs" />
                              </div>
                            )}
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {team.leader ? team.leader.full_name : 'Unknown Leader'}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => {
                                fetchTeamDetails(team.id);
                              }}
                              className="px-3 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm transition-colors"
                            >
                              View Details
                            </button>
                            {team.userRole === 'leader' && (
                              <button
                                onClick={() => {
                                  fetchTeamDetails(team.id);
                                }}
                                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm transition-colors"
                              >
                                Manage
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="bg-gray-100 dark:bg-gray-700 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                      <FiUsers className="text-gray-400 text-2xl" />
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">You haven't joined any teams yet</p>
                    <button
                      onClick={() => setActiveTab('create')}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      Create Your First Team
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Profile Viewing Modal */}
      {selectedStudent && !showInviteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Student Profile
                </h2>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <FiX className="text-xl" />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center space-x-4 mb-6">
                {selectedStudent.avatar_url ? (
                  <img
                    src={selectedStudent.avatar_url}
                    alt={selectedStudent.full_name}
                    className="w-20 h-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                    <FiUser className="text-indigo-600 dark:text-indigo-400 text-2xl" />
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {selectedStudent.full_name}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">{selectedStudent.department}</p>
                  <p className="text-sm text-indigo-600 dark:text-indigo-400">
                    Semester {selectedStudent.current_semester}
                  </p>
                </div>
              </div>

              {selectedStudent.bio && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Bio</h4>
                  <p className="text-gray-700 dark:text-gray-300">{selectedStudent.bio}</p>
                </div>
              )}

              {selectedStudent.skills && selectedStudent.skills.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedStudent.skills.map((skill, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200 rounded-full text-sm"
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedStudent.interests && selectedStudent.interests.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Interests</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedStudent.interests.map((interest, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200 rounded-full text-sm"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2 mb-6">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${selectedStudent.availability === 'available'
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                    : selectedStudent.availability === 'busy'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
                  }`}>
                  {selectedStudent.availability}
                </span>
                {selectedStudent.looking_for_team && (
                  <span className="px-2 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200 rounded-full text-xs">
                    Looking for team
                  </span>
                )}
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => handleInviteStudent(selectedStudent)}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Invite to Team
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Invitation Modal */}
      {showInviteModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full"
          >
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Invite to Team
                </h2>
                <button
                  onClick={() => {
                    setShowInviteModal(false);
                    setInviteMessage('');
                    setSelectedTeamForInvite('');
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <FiX className="text-xl" />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Inviting: <span className="font-medium text-gray-900 dark:text-white">
                    {selectedStudent.full_name}
                  </span>
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Team
                </label>
                <select
                  value={selectedTeamForInvite}
                  onChange={(e) => setSelectedTeamForInvite(e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select a team...</option>
                  {myTeams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name} ({team.current_members}/{team.max_members})
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Message (Optional)
                </label>
                <textarea
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  rows={3}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                  placeholder="Add a personal message to your invitation..."
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowInviteModal(false);
                    setInviteMessage('');
                    setSelectedTeamForInvite('');
                  }}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={sendInvitation}
                  disabled={!selectedTeamForInvite}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Send Invitation
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Team Details Modal */}
      {selectedTeamForDetails && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {selectedTeamForDetails.name}
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 capitalize">
                    {selectedTeamForDetails.project_type} • {selectedTeamForDetails.status}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedTeamForDetails(null)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                >
                  <FiX className="text-gray-500 dark:text-gray-400" />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Team Information */}
                <div className="lg:col-span-2 space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                      Team Description
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                      {selectedTeamForDetails.description || 'No description provided.'}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                      Team Members ({teamMembers.length}/{selectedTeamForDetails.max_members})
                    </h3>
                    <div className="space-y-3">
                      {teamMembers.map((member: any) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
                        >
                          <div className="flex items-center space-x-3">
                            {member.profiles.avatar_url ? (
                              <img
                                src={member.profiles.avatar_url}
                                alt={member.profiles.full_name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                                <FiUser className="text-indigo-600 dark:text-indigo-400" />
                              </div>
                            )}
                            <div>
                              <h4 className="font-medium text-gray-900 dark:text-white">
                                {member.profiles.full_name}
                              </h4>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {member.profiles.department}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${member.role === 'leader'
                                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200'
                                : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                              }`}>
                              {member.role}
                            </span>

                            {/* Only show remove button if current user is leader and member is not leader */}
                            {selectedTeamForDetails.leader_id === user?.id && member.role !== 'leader' && (
                              <button
                                onClick={() => {
                                  if (confirm(`Are you sure you want to remove ${member.profiles.full_name} from the team?`)) {
                                    removeTeamMember(selectedTeamForDetails.id, member.user_id);
                                  }
                                }}
                                className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors"
                                title="Remove member"
                              >
                                <FiX className="text-sm" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Team Details Sidebar */}
                <div className="space-y-6">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                      Team Details
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Project Type</p>
                        <p className="text-gray-600 dark:text-gray-400 capitalize">{selectedTeamForDetails.project_type}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Duration</p>
                        <p className="text-gray-600 dark:text-gray-400">{selectedTeamForDetails.duration_weeks || 'N/A'} weeks</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Meeting Frequency</p>
                        <p className="text-gray-600 dark:text-gray-400 capitalize">{selectedTeamForDetails.meeting_frequency || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Time Commitment</p>
                        <p className="text-gray-600 dark:text-gray-400 capitalize">{selectedTeamForDetails.time_commitment || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Location Preference</p>
                        <p className="text-gray-600 dark:text-gray-400 capitalize">{selectedTeamForDetails.location_preference || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {selectedTeamForDetails.required_skills && selectedTeamForDetails.required_skills.length > 0 && (
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                        Required Skills
                      </h3>
                      <div className="flex flex-wrap gap-1">
                        {selectedTeamForDetails.required_skills.map((skill: string, index: number) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200 rounded-full text-xs flex items-center gap-1"
                          >
                            {skillIcons[skill] || null}
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                      Team Leader
                    </h3>
                    <div className="flex items-center space-x-3">
                      {selectedTeamForDetails.leader?.avatar_url ? (
                        <img
                          src={selectedTeamForDetails.leader.avatar_url}
                          alt={selectedTeamForDetails.leader.full_name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                          <FiUser className="text-indigo-600 dark:text-indigo-400" />
                        </div>
                      )}
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {selectedTeamForDetails.leader?.full_name || 'Unknown'}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {selectedTeamForDetails.leader?.department || 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default TeamManagementPage;
