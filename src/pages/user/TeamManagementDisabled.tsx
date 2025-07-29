import React from 'react';
import ComingSoon from '../../components/ComingSoon';
import { FiUsers } from 'react-icons/fi';

const TeamManagementDisabled: React.FC = () => {
  return (
    <ComingSoon
      feature="Team Management"
      description="Connect with fellow students, form project teams, and collaborate on amazing projects together. This feature is currently under development and will be available soon with advanced team formation, skill matching, and project management capabilities."
      icon={<FiUsers className="text-4xl" />}
    />
  );
};

export default TeamManagementDisabled;
