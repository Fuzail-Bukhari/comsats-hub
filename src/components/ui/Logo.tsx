import Image2 from '/images/circleLogo.png'
interface LogoProps {
    className?: string;
}

const Logo: React.FC<LogoProps> = ({ className }) => {
    return (
        <div className={`${className} flex justify-center items-center gap-2`}>
            <img src={Image2} alt="CH" className="w-12 h-12" />
            <span className="text-2xl font-bold text-textPrimary">
                Comsats<span className="text-textSecondary rounded-md p-1 text-xl">hub</span>
            </span>
        </div>
    )
}

export default Logo;
