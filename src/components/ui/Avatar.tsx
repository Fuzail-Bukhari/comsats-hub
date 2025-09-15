import React from 'react';
import { FiUser } from 'react-icons/fi';
import OptimizedImage from './OptimizedImage';
import { cn } from '../../lib/utils';

type AvatarProps = {
  src?: string | null;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showVerified?: boolean;
};

const sizeMap = {
  xs: {
    container: 'w-6 h-6',
    icon: 'w-3 h-3',
    badge: 'w-2 h-2 -bottom-0.5 -right-0.5',
    badgeIcon: 'w-1 h-1'
  },
  sm: {
    container: 'w-8 h-8',
    icon: 'w-4 h-4',
    badge: 'w-3 h-3 -bottom-0.5 -right-0.5',
    badgeIcon: 'w-1.5 h-1.5'
  },
  md: {
    container: 'w-10 h-10',
    icon: 'w-5 h-5',
    badge: 'w-3.5 h-3.5 -bottom-1 -right-1',
    badgeIcon: 'w-2 h-2'
  },
  lg: {
    container: 'w-12 h-12',
    icon: 'w-6 h-6',
    badge: 'w-4 h-4 -bottom-1 -right-1',
    badgeIcon: 'w-2 h-2'
  },
  xl: {
    container: 'w-16 h-16',
    icon: 'w-8 h-8',
    badge: 'w-5 h-5 -bottom-1 -right-1',
    badgeIcon: 'w-2.5 h-2.5'
  }
};

const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = 'User',
  size = 'md',
  className,
  showVerified = false
}) => {
  const sizeClasses = sizeMap[size];
  const dimensions = parseInt(sizeClasses.container.split('w-')[1]);

  return (
    <div className="relative inline-block">
      <div className={cn(
        sizeClasses.container,
        'rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center border border-accent overflow-hidden',
        className
      )}>
        {src ? (
          <OptimizedImage
            src={src}
            alt={alt}
            width={dimensions * 4} // Higher resolution for better quality
            height={dimensions * 4}
            className="w-full h-full object-cover"
            fallback={<FiUser className={cn('text-indigo-600 dark:text-indigo-400', sizeClasses.icon)} />}
          />
        ) : (
          <FiUser className={cn('text-indigo-600 dark:text-indigo-400', sizeClasses.icon)} />
        )}
      </div>
      
      {showVerified && (
        <div className={cn(
          sizeClasses.badge,
          'absolute bg-status-success-bg rounded-full border-2 border-bg-secondary flex items-center justify-center'
        )}>
          <svg 
            className={cn('text-status-success-text', sizeClasses.badgeIcon)} 
            fill="currentColor" 
            viewBox="0 0 8 8"
          >
            <path d="M6.564.75l-3.59 3.612-1.538-1.55L0 4.26 2.974 7.25 8 2.193z" />
          </svg>
        </div>
      )}
    </div>
  );
};

export default Avatar;