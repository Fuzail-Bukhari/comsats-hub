import React from 'react';

interface LogoProps {
    className?: string;
    iconOnly?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className, iconOnly = false }) => {
    return (
        <div className={`${className} flex justify-center items-center gap-2`}>
            <img
                src="/images/circleLogo.png"
                alt="Logo"
                className="w-12 h-12 aspect-square rounded-full max-w-max dark:hidden"
            />
            <img
                src="/images/DarkLogo.png"
                alt="Logo"
                className="w-12 h-12 aspect-square rounded-full max-w-max hidden dark:block"
            />
            {!iconOnly && (
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                    Comsats<span className="text-cyan-500 dark:text-cyan-400 rounded-md p-1 text-xl">hub</span>
                </span>
            )}
        </div>
    )
}

export default Logo;