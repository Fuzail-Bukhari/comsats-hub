import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiUsers, FiPlus, FiSearch, FiFilter, FiGithub,
  FiLinkedin, FiExternalLink, FiUser, FiX,
  FiChevronDown, FiChevronUp, FiCalendar, FiEdit, FiTrash2
} from 'react-icons/fi';
import {
  FaPython, FaJs, FaReact, FaNodeJs, FaJava, FaDatabase,
  FaAndroid, FaApple, FaDocker, FaAws, FaGitAlt, FaGraduationCap,
  FaRocket, FaFlask, FaLightbulb, FaBuilding, FaWhatsapp,
  FaDiscord, FaSlack
} from 'react-icons/fa';
import { SiTypescript, SiNextdotjs, SiTailwindcss, SiMongodb, SiPostgresql } from 'react-icons/si';
import { StudentForTeaming, TeamCreationData, Team } from '../../../interface/team';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../components/AuthContext';
import { sanitizeInput } from '../../../utils/validation';
import { logger } from '../../../utils/logger';
import { calculateSemester } from '../../../components/services/calculateSemester';
import { toast } from 'react-hot-toast';

const skillIcons: Record<string, React.ReactNode> = {
  'JavaScript': <FaJs className="text-status-warning-text" />,
  'TypeScript': <SiTypescript className="text-accent" />,
  'Python': <FaPython className="text-status-success-text" />,
  'React': <FaReact className="text-accent-hover" />,
  'Node.js': <FaNodeJs className="text-status-success-text" />,
  'Java': <FaJava className="text-status-error-text" />,
  'Next.js': <SiNextdotjs className="text-text-primary" />,
  'MongoDB': <SiMongodb className="text-status-success-text" />,
  'PostgreSQL': <SiPostgresql className="text-accent" />,
  'Docker': <FaDocker className="text-accent" />,
  'AWS': <FaAws className="text-status-warning-text" />,
  'Git': <FaGitAlt className="text-status-error-text" />,
  'Database': <FaDatabase className="text-text-secondary" />,
  'Android': <FaAndroid className="text-status-success-text" />,
  'iOS': <FaApple className="text-text-primary" />,
  'Tailwind': <SiTailwindcss className="text-accent" />,
};

const TeamManagementPage: React.FC = () => {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'browse' | 'myTeams' | 'create'>('browse');
  const [students, setStudents] = useState<StudentForTeaming[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSkills, setFilterSkills] = useState<string[]>([]);
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterAvailability, setFilterAvailability] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentForTeaming | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');
  const [myTeams, setMyTeams] = useState<{ id: string; name: string; project_type: string; max_members: number; current_members: number }[]>([]);
  const [selectedTeamForInvite, setSelectedTeamForInvite] = useState<string>('');
  const [userTeams, setUserTeams] = useState<any[]>([]);
  const [selectedTeamForDetails, setSelectedTeamForDetails] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [studentTeamMemberships, setStudentTeamMemberships] = useState<Record<string, any>>({});
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  const [skillsInput, setSkillsInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [editingTeam, setEditingTeam] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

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
    location_preference: 'hybrid',
    whatsapp_link: '',
    discord_link: '',
    slack_link: '',
    github_link: ''
  });

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch team memberships for students
  const fetchStudentTeamMemberships = useCallback(async (studentIds: string[]) => {
    if (!user?.id || studentIds.length === 0) return;

    try {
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
      toast.error('Failed to load team memberships');
    }
  }, [user?.id]);

  // Fetch students data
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
      await fetchStudentTeamMemberships(formattedStudents.map(s => s.id));

      if (isInitialLoad) {
        setTimeout(() => setIsInitialLoad(false), 1000);
      }
    } catch (error) {
      logger.error('Failed to fetch students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [user?.id, fetchStudentTeamMemberships, isInitialLoad]);

  // Fetch team details
  const fetchTeamDetails = useCallback(async (teamId: string) => {
    try {
      setLoading(true);

      const { data: teamData, error: teamError } = await supabase
        .from('teams')
        .select(`
          *,
          leader:profiles!leader_id(id, full_name, avatar_url, email, department)
        `)
        .eq('id', teamId)
        .single();

      if (teamError) throw teamError;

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
      toast.error('Failed to load team details');
    } finally {
      setLoading(false);
    }
  }, []);

  // Remove team member
  const removeTeamMember = useCallback(async (teamId: string, memberId: string) => {
    try {
      if (!user?.id) return;

      const { data: teamData, error: teamError } = await supabase
        .from('teams')
        .select('leader_id, current_members')
        .eq('id', teamId)
        .single();

      if (teamError || teamData.leader_id !== user.id) {
        toast.error('Only team leaders can remove members');
        return;
      }

      const { error: updateError } = await supabase
        .from('team_members')
        .update({ status: 'removed' })
        .eq('team_id', teamId)
        .eq('user_id', memberId);

      if (updateError) throw updateError;

      const newMemberCount = Math.max(1, teamData.current_members - 1);
      const { error: countError } = await supabase
        .from('teams')
        .update({ current_members: newMemberCount })
        .eq('id', teamId);

      if (countError) throw countError;

      await fetchTeamDetails(teamId);
      toast.success('Member removed successfully');
    } catch (error: any) {
      let errorMessage = 'Failed to remove team member. Please try again.';
      let isExpectedError = false;

      if (error?.message) {
        const message = error.message.toLowerCase();

        if (message.includes('cannot remove the team leader')) {
          errorMessage = 'Cannot remove the team leader. Transfer leadership first.';
          isExpectedError = true;
        } else if (message.includes('access denied')) {
          errorMessage = 'You are not authorized to remove members';
          isExpectedError = true;
        } else if (message.includes('member not found')) {
          errorMessage = 'User is no longer a member';
          isExpectedError = true;
        }
      }

      if (!isExpectedError) {
        logger.error('Failed to remove team member:', error);
      }

      toast.error(errorMessage);
    }
  }, [user?.id, fetchTeamDetails]);

  // Get skill level color
  const getSkillLevelColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-status-success-bg text-status-success-text';
      case 'intermediate': return 'bg-accent/10 text-accent';
      case 'advanced': return 'bg-status-warning-bg text-status-warning-text';
      case 'expert': return 'bg-status-error-bg text-status-error-text';
      default: return 'bg-bg-tertiary text-text-secondary';
    }
  };

  // Filter students
  const filteredStudents = students.filter(student => {
    const matchesSearch = (student.full_name?.toLowerCase() || '').includes(debouncedSearchTerm.toLowerCase()) ||
      (student.department?.toLowerCase() || '').includes(debouncedSearchTerm.toLowerCase()) ||
      (student.skills || []).some((skill: any) =>
        (skill.name?.toLowerCase() || '').includes(debouncedSearchTerm.toLowerCase())
      );

    const matchesDepartment = !filterDepartment || student.department === filterDepartment;
    const matchesAvailability = !filterAvailability || student.availability === filterAvailability;
    const matchesSkills = filterSkills.length === 0 ||
      filterSkills.some(skill =>
        (student.skills || []).some((s: any) => (s.name?.toLowerCase() || '').includes(skill.toLowerCase()))
      );

    return matchesSearch && matchesDepartment && matchesAvailability && matchesSkills;
  });

  // Create team
  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    try {
      setLoading(true);

      // Sanitize inputs before submission
      const sanitizedTeamForm = {
        ...teamForm,
        name: sanitizeInput(teamForm.name),
        description: sanitizeInput(teamForm.description),
        leader_id: user.id,
        current_members: 1,
        status: 'open'
      };

      const { data, error } = await supabase
        .from('teams')
        .insert([sanitizedTeamForm])
        .select()
        .single();

      if (error) throw error;

      await supabase
        .from('team_members')
        .insert([{
          team_id: data.id,
          user_id: user.id,
          role: 'leader',
          status: 'active'
        }]);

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
        location_preference: 'hybrid',
        whatsapp_link: '',
        discord_link: '',
        slack_link: '',
        github_link: ''
      });

      // Reset input states
      setSkillsInput('');
      setTagsInput('');

      toast.success('Team created successfully!');
      setActiveTab('myTeams');
      fetchUserTeams();
    } catch (error) {
      logger.error('Failed to create team:', error);
      toast.error('Failed to create team');
    } finally {
      setLoading(false);
    }
  };

  // Edit team
  const handleEditTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !editingTeam?.id) return;

    try {
      setLoading(true);

      // Sanitize inputs before submission
      const sanitizedTeamForm = {
        ...teamForm,
        name: sanitizeInput(teamForm.name),
        description: sanitizeInput(teamForm.description),
      };

      const { error } = await supabase
        .from('teams')
        .update(sanitizedTeamForm)
        .eq('id', editingTeam.id)
        .eq('leader_id', user.id); // Ensure only leader can edit

      if (error) throw error;

      setEditingTeam(null);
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
        location_preference: 'hybrid',
        whatsapp_link: '',
        discord_link: '',
        slack_link: '',
        github_link: ''
      });

      // Reset input states
      setSkillsInput('');
      setTagsInput('');

      toast.success('Team updated successfully!');
      fetchUserTeams();
    } catch (error) {
      logger.error('Failed to update team:', error);
      toast.error('Failed to update team');
    } finally {
      setLoading(false);
    }
  };

  // Delete team
  const handleDeleteTeam = async (teamId: string) => {
    if (!user?.id) return;

    try {
      setLoading(true);

      // First, remove all team members
      const { error: membersError } = await supabase
        .from('team_members')
        .delete()
        .eq('team_id', teamId);

      if (membersError) throw membersError;

      // Delete any pending invitations
      const { error: invitationsError } = await supabase
        .from('team_invitations')
        .delete()
        .eq('team_id', teamId);

      if (invitationsError) throw invitationsError;

      // Finally, delete the team
      const { error: teamError } = await supabase
        .from('teams')
        .delete()
        .eq('id', teamId)
        .eq('leader_id', user.id); // Ensure only leader can delete

      if (teamError) throw teamError;

      setShowDeleteConfirm(null);
      toast.success('Team deleted successfully!');
      fetchUserTeams();
    } catch (error) {
      logger.error('Failed to delete team:', error);
      toast.error('Failed to delete team');
    } finally {
      setLoading(false);
    }
  };

  // Start editing a team
  const startEditingTeam = (team: any) => {
    setEditingTeam(team);
    setTeamForm({
      name: team.name,
      description: team.description,
      project_type: team.project_type,
      max_members: team.max_members,
      required_skills: team.required_skills || [],
      tags: team.tags || [],
      duration_weeks: team.duration_weeks || 12,
      meeting_frequency: team.meeting_frequency || 'weekly',
      time_commitment: team.time_commitment || 'medium',
      location_preference: team.location_preference || 'hybrid',
      whatsapp_link: team.whatsapp_link || '',
      discord_link: team.discord_link || '',
      slack_link: team.slack_link || '',
      github_link: team.github_link || ''
    });
    setSkillsInput((team.required_skills || []).join(', '));
    setTagsInput((team.tags || []).join(', '));
    setActiveTab('create');
  };

  // Fetch user's teams for invitations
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
      toast.error('Failed to load your teams');
    }
  }, [user?.id]);

  // Fetch all teams where user is a member
  const fetchUserTeams = useCallback(async () => {
    if (!user?.id) return;

    try {
      setLoading(true);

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

      const { data: leaderTeams, error: leaderError } = await supabase
        .from('teams')
        .select(`
          id, name, description, project_type, max_members, 
          current_members, status, created_at,
          leader:profiles!leader_id(id, full_name, avatar_url)
        `)
        .eq('leader_id', user.id);

      if (leaderError) throw leaderError;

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
      toast.error('Failed to load your teams');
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
      await supabase
        .from('team_invitations')
        .delete()
        .eq('team_id', selectedTeamForInvite)
        .eq('invitee_id', selectedStudent.id)
        .in('status', ['expired', 'rejected', 'accepted']);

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
        toast.error('User already has a pending invitation');
        return;
      }

      const { data: membershipData, error: memberCheckError } = await supabase
        .rpc('check_team_membership', {
          team_uuid: selectedTeamForInvite,
          user_uuid: selectedStudent.id
        });

      if (memberCheckError) {
        console.warn('Membership check function failed:', memberCheckError);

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
          toast.error('User is already a team member');
          return;
        }
      } else {
        const activeMembership = membershipData?.find((m: any) => m.membership_status === 'active');
        if (activeMembership) {
          toast.error('User is already a team member');
          return;
        }
      }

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

      toast.success(`Invitation sent to ${selectedStudent.full_name}`);
    } catch (error: any) {
      let errorMessage = 'Failed to send invitation';
      let isExpectedError = false;

      if (error?.message) {
        const message = error.message.toLowerCase();

        if (message.includes('team is already at maximum capacity')) {
          errorMessage = 'Team is currently full';
          isExpectedError = true;
        } else if (message.includes('user has reached the maximum number of teams')) {
          errorMessage = 'User has reached team limit (5)';
          isExpectedError = true;
        } else if (message.includes('user is already a member')) {
          errorMessage = 'User is already a member';
          isExpectedError = true;
        } else if (message.includes('team is not open')) {
          errorMessage = 'Team not accepting members';
          isExpectedError = true;
        } else if (message.includes('access denied')) {
          errorMessage = 'Not authorized to send invitations';
          isExpectedError = true;
        }
      }

      if (!isExpectedError) {
        logger.error('Failed to send invitation:', error);
      }

      toast.error(errorMessage);
    }
  };

  // Memoized Student Card component
  const StudentCard = React.memo(({ student, index }: { student: StudentForTeaming; index: number }) => {
    const isInMyTeam = studentTeamMemberships[student.id];

    return (
      <motion.div
        layout
        initial={isInitialLoad ? { opacity: 0, y: 20 } : false}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{
          duration: 0.3,
          delay: isInitialLoad ? index * 0.05 : 0,
          layout: { duration: 0.2 }
        }}
        className="bg-bg-primary rounded-xl p-6 border border-bg-tertiary hover:border-accent transition-all duration-200 shadow-sm hover:shadow-md"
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
              <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
                <FiUser className="text-accent" />
              </div>
            )}
            <div>
              <h3 className="font-semibold text-text-primary">{student.full_name}</h3>
              <p className="text-sm text-text-secondary">{student.department}</p>
              <p className="text-xs text-accent">
                Semester {student.current_semester}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end space-y-1">
            {isInMyTeam && (
              <span className="px-2 py-1 bg-accent/10 text-accent rounded-full text-xs font-medium">
                In your team: {isInMyTeam.teamName}
              </span>
            )}
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${student.availability === 'available'
                  ? 'bg-status-success-bg text-status-success-text'
                  : student.availability === 'busy'
                    ? 'bg-status-warning-bg text-status-warning-text'
                    : 'bg-status-error-bg text-status-error-text'
                }`}>
                {student.availability}
              </span>
              {student.looking_for_team && (
                <span className="px-2 py-1 bg-accent/10 text-accent rounded-full text-xs font-medium">
                  Looking for team
                </span>
              )}
            </div>
          </div>
        </div>

        {student.bio && (
          <p className="text-text-secondary text-sm mb-4 line-clamp-2">
            {student.bio}
          </p>
        )}

        {student.skills && student.skills.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-text-secondary mb-2">Skills</h4>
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
                <span className="px-2 py-1 bg-bg-tertiary text-text-secondary rounded-full text-xs">
                  +{student.skills.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-bg-tertiary">
          <div className="flex items-center space-x-2">
            {student.github_url && (
              <a
                href={student.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-text-secondary hover:text-text-primary"
              >
                <FiGithub className="text-lg" />
              </a>
            )}
            {student.linkedin_url && (
              <a
                href={student.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-text-secondary hover:text-accent"
              >
                <FiLinkedin className="text-lg" />
              </a>
            )}
            {student.portfolio_url && (
              <a
                href={student.portfolio_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-text-secondary hover:text-accent"
              >
                <FiExternalLink className="text-lg" />
              </a>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleViewProfile(student)}
              className="px-3 py-1 bg-bg-tertiary hover:bg-bg-quaternary text-text-primary rounded-md text-sm transition-colors"
            >
              View Profile
            </button>
            <button
              onClick={() => handleInviteStudent(student)}
              disabled={!!isInMyTeam}
              className={`px-3 py-1 rounded-md text-sm transition-colors ${isInMyTeam
                  ? 'bg-bg-tertiary text-text-midgray cursor-not-allowed'
                  : 'bg-accent hover:bg-accent-hover text-text-tertiary'
                }`}
              title={isInMyTeam ? `Already in your team: ${isInMyTeam.teamName}` : 'Invite to team'}
            >
              {isInMyTeam ? 'In Team' : 'Invite'}
            </button>
          </div>
        </div>
      </motion.div>
    );
  });

  // Fetch data on mount and tab change
  useEffect(() => {
    fetchStudents();
    if (activeTab === 'myTeams') {
      fetchUserTeams();
    }
  }, [fetchStudents, fetchUserTeams, activeTab]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-bg-primary to-bg-tertiary/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center space-x-4">
            <div className="h-6 w-px bg-bg-tertiary"></div>
            <div className="flex items-center space-x-3">
              <div className="bg-accent/10 p-2 rounded-lg">
                <FiUsers className="text-accent text-xl" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-text-primary">Team Management</h1>
                <p className="text-text-secondary">Find teammates and create amazing projects</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Navigation Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-bg-primary rounded-2xl shadow-sm border border-bg-tertiary mb-8"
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
                      ? 'border-accent text-accent'
                      : 'border-transparent text-text-secondary hover:text-text-primary'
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
          className="bg-bg-primary rounded-2xl shadow-sm border border-bg-tertiary min-h-[600px]"
        >
          <div className="p-6 md:p-8">
            {activeTab === 'browse' && (
              <div className="space-y-6">
                {/* Search and Filters */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 max-w-md">
                      <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-midgray" />
                        <input
                          type="text"
                          placeholder="Search students by name, department, or skills..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => setShowFilters(!showFilters)}
                      className="flex items-center space-x-2 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-quaternary transition-colors"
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
                        className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-bg-secondary rounded-lg"
                      >
                        <div>
                          <label className="block text-sm font-medium text-text-secondary mb-2">
                            Department
                          </label>
                          <select
                            value={filterDepartment}
                            onChange={(e) => setFilterDepartment(e.target.value)}
                            className="w-full p-2 border border-bg-tertiary rounded-md bg-bg-primary text-text-primary"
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
                          <label className="block text-sm font-medium text-text-secondary mb-2">
                            Availability
                          </label>
                          <select
                            value={filterAvailability}
                            onChange={(e) => setFilterAvailability(e.target.value)}
                            className="w-full p-2 border border-bg-tertiary rounded-md bg-bg-primary text-text-primary"
                          >
                            <option value="">All Availabilities</option>
                            <option value="available">Available</option>
                            <option value="busy">Busy</option>
                            <option value="not_available">Not Available</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-text-secondary mb-2">
                            Skills
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., React, Python, Node.js"
                            value={filterSkills.join(', ')}
                            onChange={(e) => setFilterSkills(e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                            className="w-full p-2 border border-bg-tertiary rounded-md bg-bg-primary text-text-primary"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Results */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-text-secondary">
                      Found {filteredStudents.length} students
                      {searchTerm && searchTerm !== debouncedSearchTerm && (
                        <span className="text-sm text-text-midgray ml-2">(searching...)</span>
                      )}
                    </p>
                  </div>

                  {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="bg-bg-primary rounded-xl p-6 border border-bg-tertiary animate-pulse">
                          <div className="flex items-center space-x-3 mb-4">
                            <div className="w-12 h-12 bg-bg-tertiary rounded-full"></div>
                            <div className="flex-1">
                              <div className="h-4 bg-bg-tertiary rounded mb-2"></div>
                              <div className="h-3 bg-bg-tertiary rounded w-3/4"></div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="h-3 bg-bg-tertiary rounded"></div>
                            <div className="h-3 bg-bg-tertiary rounded w-5/6"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <AnimatePresence mode="popLayout">
                      <motion.div
                        key="students-grid"
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                        layout
                      >
                        <AnimatePresence>
                          {filteredStudents.map((student, index) => (
                            <StudentCard key={student.id} student={student} index={index} />
                          ))}
                        </AnimatePresence>
                      </motion.div>
                    </AnimatePresence>
                  )}

                  {!loading && filteredStudents.length === 0 && (
                    <div className="text-center py-12">
                      <div className="bg-bg-tertiary rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                        <FiUsers className="text-text-midgray text-2xl" />
                      </div>
                      <p className="text-text-secondary">No students found matching your criteria</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'create' && (
              <div className="max-w-2xl mx-auto">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-text-primary mb-2">
                    {editingTeam ? 'Edit Team' : 'Create New Team'}
                  </h2>
                  <p className="text-text-secondary">
                    {editingTeam ? 'Update your team details' : 'Set up your team and start collaborating'}
                  </p>
                </div>

                <form onSubmit={editingTeam ? handleEditTeam : handleCreateTeam} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      Team Name
                    </label>
                    <input
                      type="text"
                      required
                      value={teamForm.name}
                      onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                      className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      placeholder="Enter a catchy team name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      Description
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={teamForm.description}
                      onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
                      className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      placeholder="Describe your project and what you're looking for in teammates"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-2">
                        Project Type
                      </label>
                      <select
                        value={teamForm.project_type}
                        onChange={(e) => setTeamForm({ ...teamForm, project_type: e.target.value as any })}
                        className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      >
                        <option value="academic">Academic Project</option>
                        <option value="hackathon">Hackathon</option>
                        <option value="research">Research</option>
                        <option value="startup">Startup</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-2">
                        Max Members
                      </label>
                      <input
                        type="number"
                        min="2"
                        max="10"
                        value={teamForm.max_members}
                        onChange={(e) => setTeamForm({ ...teamForm, max_members: parseInt(e.target.value) })}
                        className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      Required Skills
                    </label>
                    <input
                      type="text"
                      value={skillsInput}
                      onChange={(e) => setSkillsInput(e.target.value)}
                      onBlur={() => {
                        const skills = skillsInput.split(',').map(s => s.trim()).filter(s => s.length > 0);
                        setTeamForm({ ...teamForm, required_skills: skills });
                      }}
                      className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      placeholder="e.g., React, Python, UI/UX Design, Machine Learning"
                    />
                    <p className="text-sm text-text-midgray mt-1">
                      Separate skills with commas
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      Tags
                    </label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      onBlur={() => {
                        const tags = tagsInput.split(',').map(s => s.trim()).filter(s => s.length > 0);
                        setTeamForm({ ...teamForm, tags });
                      }}
                      className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      placeholder="e.g., Web Development, Mobile App, AI/ML, Fintech"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-2">
                        Time Commitment
                      </label>
                      <select
                        value={teamForm.time_commitment}
                        onChange={(e) => setTeamForm({ ...teamForm, time_commitment: e.target.value as any })}
                        className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      >
                        <option value="low">Low (1-5 hrs/week)</option>
                        <option value="medium">Medium (5-15 hrs/week)</option>
                        <option value="high">High (15+ hrs/week)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-2">
                        Meeting Frequency
                      </label>
                      <select
                        value={teamForm.meeting_frequency}
                        onChange={(e) => setTeamForm({ ...teamForm, meeting_frequency: e.target.value as any })}
                        className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="bi-weekly">Bi-weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="as-needed">As needed</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-2">
                        Location Preference
                      </label>
                      <select
                        value={teamForm.location_preference}
                        onChange={(e) => setTeamForm({ ...teamForm, location_preference: e.target.value as any })}
                        className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                      >
                        <option value="remote">Remote</option>
                        <option value="hybrid">Hybrid</option>
                        <option value="in-person">In-person</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-text-primary">Communication Links</h3>
                    <p className="text-sm text-text-secondary">Add communication channels for your team (optional)</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                          <FaWhatsapp className="inline mr-2 text-green-600" />
                          WhatsApp Group Link
                        </label>
                        <input
                          type="url"
                          value={teamForm.whatsapp_link || ''}
                          onChange={(e) => setTeamForm({ ...teamForm, whatsapp_link: e.target.value })}
                          className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                          placeholder="https://chat.whatsapp.com/..."
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                          <FaDiscord className="inline mr-2 text-indigo-600" />
                          Discord Server Link
                        </label>
                        <input
                          type="url"
                          value={teamForm.discord_link || ''}
                          onChange={(e) => setTeamForm({ ...teamForm, discord_link: e.target.value })}
                          className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                          placeholder="https://discord.gg/..."
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                          <FaSlack className="inline mr-2 text-purple-600" />
                          Slack Workspace Link
                        </label>
                        <input
                          type="url"
                          value={teamForm.slack_link || ''}
                          onChange={(e) => setTeamForm({ ...teamForm, slack_link: e.target.value })}
                          className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                          placeholder="https://workspace.slack.com/..."
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                          <FiGithub className="inline mr-2 text-gray-700 dark:text-gray-300" />
                          GitHub Repository Link
                        </label>
                        <input
                          type="url"
                          value={teamForm.github_link || ''}
                          onChange={(e) => setTeamForm({ ...teamForm, github_link: e.target.value })}
                          className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
                          placeholder="https://github.com/username/repo"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-4 pt-6">
                    <button
                      type="button"
                      onClick={() => {
                        if (editingTeam) {
                          setEditingTeam(null);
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
                            location_preference: 'hybrid',
                            whatsapp_link: '',
                            discord_link: '',
                            slack_link: '',
                            github_link: ''
                          });
                          setSkillsInput('');
                          setTagsInput('');
                        }
                        setActiveTab('browse');
                      }}
                      className="px-6 py-3 border border-bg-tertiary text-text-primary rounded-lg hover:bg-bg-secondary transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-3 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {loading ? (editingTeam ? 'Updating...' : 'Creating...') : (editingTeam ? 'Update Team' : 'Create Team')}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'myTeams' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-text-primary">
                    My Teams ({userTeams.length})
                  </h3>
                  <button
                    onClick={() => setActiveTab('create')}
                    className="flex items-center space-x-2 px-4 py-2 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover transition-colors"
                  >
                    <FiPlus className="text-sm" />
                    <span>Create New Team</span>
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="bg-bg-primary rounded-xl p-6 border border-bg-tertiary animate-pulse">
                        <div className="h-4 bg-bg-tertiary rounded mb-4"></div>
                        <div className="space-y-2">
                          <div className="h-3 bg-bg-tertiary rounded"></div>
                          <div className="h-3 bg-bg-tertiary rounded w-5/6"></div>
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
                        className="bg-bg-primary rounded-xl p-6 border border-bg-tertiary hover:border-accent transition-all duration-200 shadow-sm hover:shadow-md"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-lg ${team.project_type === 'academic' ? 'bg-accent/10' :
                                team.project_type === 'hackathon' ? 'bg-status-warning-bg/20' :
                                  team.project_type === 'research' ? 'bg-status-success-bg/20' :
                                    team.project_type === 'startup' ? 'bg-status-error-bg/20' :
                                      'bg-bg-tertiary'
                              }`}>
                              {team.project_type === 'academic' && <FaGraduationCap className="text-accent" />}
                              {team.project_type === 'hackathon' && <FaRocket className="text-status-warning-text" />}
                              {team.project_type === 'research' && <FaFlask className="text-status-success-text" />}
                              {team.project_type === 'startup' && <FaLightbulb className="text-status-error-text" />}
                              {team.project_type === 'other' && <FaBuilding className="text-text-secondary" />}
                            </div>
                            <div>
                              <h3 className="font-semibold text-text-primary">{team.name}</h3>
                              <p className="text-sm text-text-secondary capitalize">{team.project_type}</p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end space-y-1">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${team.userRole === 'leader'
                                ? 'bg-accent/10 text-accent'
                                : 'bg-status-success-bg/20 text-status-success-text'
                              }`}>
                              {team.userRole}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs ${team.status === 'open'
                                ? 'bg-status-success-bg/20 text-status-success-text'
                                : 'bg-bg-tertiary text-text-secondary'
                              }`}>
                              {team.status}
                            </span>
                          </div>
                        </div>

                        <p className="text-text-secondary text-sm mb-4 line-clamp-2">
                          {team.description}
                        </p>

                        <div className="flex items-center justify-between text-sm text-text-midgray mb-4">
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

                        <div className="flex items-center justify-between pt-4 border-t border-bg-tertiary">
                          <div className="flex items-center space-x-2">
                            {team.leader && team.leader.avatar_url ? (
                              <img
                                src={team.leader.avatar_url}
                                alt={team.leader.full_name}
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-bg-tertiary flex items-center justify-center">
                                <FiUser className="text-text-midgray text-xs" />
                              </div>
                            )}
                            <span className="text-xs text-text-midgray">
                              {team.leader ? team.leader.full_name : 'Unknown Leader'}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => fetchTeamDetails(team.id)}
                              className="px-3 py-1 bg-bg-tertiary hover:bg-bg-quaternary text-text-primary rounded-md text-sm transition-colors"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="bg-bg-tertiary rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                      <FiUsers className="text-text-midgray text-2xl" />
                    </div>
                    <p className="text-text-secondary mb-4">You haven't joined any teams yet</p>
                    <button
                      onClick={() => setActiveTab('create')}
                      className="px-4 py-2 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover transition-colors"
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
            className="bg-bg-primary rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-bg-tertiary">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-text-primary">
                  Student Profile
                </h2>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="text-text-midgray hover:text-text-primary"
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
                  <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center">
                    <FiUser className="text-accent text-2xl" />
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-semibold text-text-primary">
                    {selectedStudent.full_name}
                  </h3>
                  <p className="text-text-secondary">{selectedStudent.department}</p>
                  <p className="text-sm text-accent">
                    Semester {selectedStudent.current_semester}
                  </p>
                </div>
              </div>

              {selectedStudent.bio && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-text-primary mb-2">Bio</h4>
                  <p className="text-text-secondary">{selectedStudent.bio}</p>
                </div>
              )}

              {selectedStudent.skills && selectedStudent.skills.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-text-primary mb-2">Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedStudent.skills.map((skill, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-accent/10 text-accent rounded-full text-sm"
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedStudent.interests && selectedStudent.interests.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-text-primary mb-2">Interests</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedStudent.interests.map((interest, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-status-success-bg/20 text-status-success-text rounded-full text-sm"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2 mb-6">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${selectedStudent.availability === 'available'
                    ? 'bg-status-success-bg/20 text-status-success-text'
                    : selectedStudent.availability === 'busy'
                      ? 'bg-status-warning-bg/20 text-status-warning-text'
                      : 'bg-status-error-bg/20 text-status-error-text'
                  }`}>
                  {selectedStudent.availability}
                </span>
                {selectedStudent.looking_for_team && (
                  <span className="px-2 py-1 bg-accent/10 text-accent rounded-full text-xs">
                    Looking for team
                  </span>
                )}
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-2 text-text-primary hover:bg-bg-secondary rounded-lg transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => handleInviteStudent(selectedStudent)}
                  className="px-4 py-2 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover transition-colors"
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
            className="bg-bg-primary rounded-2xl shadow-2xl max-w-md w-full"
          >
            <div className="p-6 border-b border-bg-tertiary">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-text-primary">
                  Invite to Team
                </h2>
                <button
                  onClick={() => {
                    setShowInviteModal(false);
                    setInviteMessage('');
                    setSelectedTeamForInvite('');
                  }}
                  className="text-text-midgray hover:text-text-primary"
                >
                  <FiX className="text-xl" />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-text-secondary">
                  Inviting: <span className="font-medium text-text-primary">
                    {selectedStudent.full_name}
                  </span>
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  Select Team
                </label>
                <select
                  value={selectedTeamForInvite}
                  onChange={(e) => setSelectedTeamForInvite(e.target.value)}
                  className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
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
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  Message (Optional)
                </label>
                <textarea
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  rows={3}
                  className="w-full p-3 border border-bg-tertiary rounded-lg bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent resize-none"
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
                  className="px-4 py-2 text-text-primary hover:bg-bg-secondary rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={sendInvitation}
                  disabled={!selectedTeamForInvite}
                  className="px-4 py-2 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
            className="bg-bg-primary rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-bg-tertiary">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-text-primary">
                    {selectedTeamForDetails.name}
                  </h2>
                  <p className="text-text-secondary capitalize">
                    {selectedTeamForDetails.project_type} • {selectedTeamForDetails.status}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  {selectedTeamForDetails.leader_id === user?.id && (
                    <>
                      <button
                        onClick={() => {
                          startEditingTeam(selectedTeamForDetails);
                          setSelectedTeamForDetails(null);
                        }}
                        className="flex items-center space-x-2 px-3 py-2 bg-accent hover:bg-accent-hover text-text-tertiary rounded-lg transition-colors"
                        title="Edit Team"
                      >
                        <FiEdit className="text-sm" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowDeleteConfirm(selectedTeamForDetails.id);
                          setSelectedTeamForDetails(null);
                        }}
                        className="flex items-center space-x-2 px-3 py-2 bg-status-error-text hover:bg-status-error-hover text-text-tertiary rounded-lg transition-colors"
                        title="Delete Team"
                      >
                        <FiTrash2 className="text-sm" />
                        <span className="hidden sm:inline">Delete</span>
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setSelectedTeamForDetails(null)}
                    className="p-2 hover:bg-bg-secondary rounded-full transition-colors"
                  >
                    <FiX className="text-text-midgray" />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Team Information */}
                <div className="lg:col-span-2 space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-text-primary mb-3">
                      Team Description
                    </h3>
                    <p className="text-text-secondary leading-relaxed">
                      {selectedTeamForDetails.description || 'No description provided.'}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-text-primary mb-3">
                      Team Members ({teamMembers.length}/{selectedTeamForDetails.max_members})
                    </h3>
                    <div className="space-y-3">
                      {teamMembers.map((member: any) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between p-4 bg-bg-secondary rounded-lg"
                        >
                          <div className="flex items-center space-x-3">
                            {member.profiles.avatar_url ? (
                              <img
                                src={member.profiles.avatar_url}
                                alt={member.profiles.full_name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                                <FiUser className="text-accent" />
                              </div>
                            )}
                            <div>
                              <h4 className="font-medium text-text-primary">
                                {member.profiles.full_name}
                              </h4>
                              <p className="text-sm text-text-secondary">
                                {member.profiles.department}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${member.role === 'leader'
                                ? 'bg-accent/10 text-accent'
                                : 'bg-status-success-bg/20 text-status-success-text'
                              }`}>
                              {member.role}
                            </span>

                            {selectedTeamForDetails.leader_id === user?.id && member.role !== 'leader' && (
                              <button
                                onClick={() => {
                                  if (confirm(`Remove ${member.profiles.full_name} from the team?`)) {
                                    removeTeamMember(selectedTeamForDetails.id, member.user_id);
                                  }
                                }}
                                className="p-1 text-status-error-text hover:bg-status-error-bg/20 rounded transition-colors"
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
                  <div className="bg-bg-secondary rounded-lg p-4">
                    <h3 className="text-lg font-semibold text-text-primary mb-4">
                      Team Details
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-text-secondary">Project Type</p>
                        <p className="text-text-secondary capitalize">{selectedTeamForDetails.project_type}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-secondary">Duration</p>
                        <p className="text-text-secondary">{selectedTeamForDetails.duration_weeks || 'N/A'} weeks</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-secondary">Meeting Frequency</p>
                        <p className="text-text-secondary capitalize">{selectedTeamForDetails.meeting_frequency || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-secondary">Time Commitment</p>
                        <p className="text-text-secondary capitalize">{selectedTeamForDetails.time_commitment || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-secondary">Location Preference</p>
                        <p className="text-text-secondary capitalize">{selectedTeamForDetails.location_preference || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {selectedTeamForDetails.required_skills && selectedTeamForDetails.required_skills.length > 0 && (
                    <div className="bg-bg-secondary rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-text-primary mb-3">
                        Required Skills
                      </h3>
                      <div className="flex flex-wrap gap-1">
                        {selectedTeamForDetails.required_skills.map((skill: string, index: number) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-accent/10 text-accent rounded-full text-xs flex items-center gap-1"
                          >
                            {skillIcons[skill] || null}
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(selectedTeamForDetails.whatsapp_link || selectedTeamForDetails.discord_link || selectedTeamForDetails.slack_link || selectedTeamForDetails.github_link) && (
                    <div className="bg-bg-secondary rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-text-primary mb-3">
                        Communication Links
                      </h3>
                      <div className="space-y-3">
                        {selectedTeamForDetails.whatsapp_link && (
                          <a
                            href={selectedTeamForDetails.whatsapp_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center space-x-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                          >
                            <FaWhatsapp className="text-green-600 text-xl" />
                            <div className="flex-1">
                              <p className="font-medium text-green-800 dark:text-green-200">WhatsApp Group</p>
                              <p className="text-sm text-green-600 dark:text-green-400">Join team chat</p>
                            </div>
                            <FiExternalLink className="text-green-600 text-sm" />
                          </a>
                        )}
                        {selectedTeamForDetails.discord_link && (
                          <a
                            href={selectedTeamForDetails.discord_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center space-x-3 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors"
                          >
                            <FaDiscord className="text-indigo-600 text-xl" />
                            <div className="flex-1">
                              <p className="font-medium text-indigo-800 dark:text-indigo-200">Discord Server</p>
                              <p className="text-sm text-indigo-600 dark:text-indigo-400">Join voice & text channels</p>
                            </div>
                            <FiExternalLink className="text-indigo-600 text-sm" />
                          </a>
                        )}
                        {selectedTeamForDetails.slack_link && (
                          <a
                            href={selectedTeamForDetails.slack_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center space-x-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                          >
                            <FaSlack className="text-purple-600 text-xl" />
                            <div className="flex-1">
                              <p className="font-medium text-purple-800 dark:text-purple-200">Slack Workspace</p>
                              <p className="text-sm text-purple-600 dark:text-purple-400">Collaborate professionally</p>
                            </div>
                            <FiExternalLink className="text-purple-600 text-sm" />
                          </a>
                        )}
                        {selectedTeamForDetails.github_link && (
                          <a
                            href={selectedTeamForDetails.github_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800/70 transition-colors"
                          >
                            <FiGithub className="text-gray-700 dark:text-gray-300 text-xl" />
                            <div className="flex-1">
                              <p className="font-medium text-gray-800 dark:text-gray-200">GitHub Repository</p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">View project code</p>
                            </div>
                            <FiExternalLink className="text-gray-600 dark:text-gray-400 text-sm" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="bg-bg-secondary rounded-lg p-4">
                    <h3 className="text-lg font-semibold text-text-primary mb-3">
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
                        <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                          <FiUser className="text-accent" />
                        </div>
                      )}
                      <div>
                        <h4 className="font-medium text-text-primary">
                          {selectedTeamForDetails.leader?.full_name || 'Unknown'}
                        </h4>
                        <p className="text-sm text-text-secondary">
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

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-bg-primary rounded-2xl shadow-2xl max-w-md w-full"
          >
            <div className="p-6 border-b border-bg-tertiary">
              <h2 className="text-xl font-semibold text-text-primary">
                Delete Team
              </h2>
            </div>

            <div className="p-6">
              <p className="text-text-secondary mb-6">
                Are you sure you want to delete this team? This action cannot be undone. All team members will be removed and any pending invitations will be cancelled.
              </p>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className="px-4 py-2 text-text-primary hover:bg-bg-secondary rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteTeam(showDeleteConfirm)}
                  disabled={loading}
                  className="px-4 py-2 bg-status-error-text text-text-tertiary rounded-lg hover:bg-status-error-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Deleting...' : 'Delete Team'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default TeamManagementPage;