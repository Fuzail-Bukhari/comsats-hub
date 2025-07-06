import React, { useEffect, useState } from 'react';

interface LogoProps {
    className?: string;
}

const Logo: React.FC<LogoProps> = ({ className }) => {
    const [darkMode] = useState(localStorage.getItem("theme") === "dark");

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add("dark");
            localStorage.setItem("theme", "dark");
        } else {
            document.documentElement.classList.remove("dark");
            localStorage.setItem("theme", "light");
        }
    }, [darkMode]);
    return (
        <div className={`${className} flex justify-center items-center gap-2`}>
            <img
                src={darkMode ? '/images/DarkLogo.png' : '/images/circleLogo.png'}
                alt="Logo"
                className="w-12 h-12 rounded-full"
            />
            <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                ComsatsHub
            </span>
        </div>
    )
}

export default Logo;
