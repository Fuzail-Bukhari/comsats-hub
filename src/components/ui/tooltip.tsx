// File: src/components/ui/tooltip.tsx
import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TooltipProps {
  children: React.ReactElement;
  content: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  delay?: number;
  className?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  children,
  content,
  side = 'top',
  delay = 0.3,
  className = ''
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2'
  };

  const arrowClasses = {
    top: 'bottom-[-4px] left-1/2 -translate-x-1/2 border-t-text-primary border-t-8 border-x-transparent border-x-8 border-b-0',
    right: 'left-[-4px] top-1/2 -translate-y-1/2 border-r-text-primary border-r-8 border-y-transparent border-y-8 border-l-0',
    bottom: 'top-[-4px] left-1/2 -translate-x-1/2 border-b-text-primary border-b-8 border-x-transparent border-x-8 border-t-0',
    left: 'right-[-4px] top-1/2 -translate-y-1/2 border-l-text-primary border-l-8 border-y-transparent border-y-8 border-r-0'
  };

  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        className="inline-flex"
      >
        {children}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.15, delay: delay }}
            className={`absolute z-50 ${positionClasses[side]} ${className}`}
            role="tooltip"
          >
            <div className="bg-text-primary text-text-tertiary text-xs font-medium px-3 py-1.5 rounded-md shadow-lg whitespace-nowrap">
              {content}
              <div className={`absolute w-0 h-0 ${arrowClasses[side]}`} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};