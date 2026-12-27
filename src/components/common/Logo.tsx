import React from 'react';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ variant = 'light', size = 'md' }) => {
  const textClass =
    size === 'lg' ? 'text-2xl sm:text-3xl' : size === 'sm' ? 'text-lg' : 'text-xl sm:text-2xl';
  const mainColor = variant === 'light' ? 'text-white' : 'text-[#131921]';

  return (
    <span className="inline-flex flex-col leading-none select-none" dir="ltr">
      <span className={`${textClass} font-extrabold tracking-tight flex items-baseline`}>
        <span className={mainColor}>my</span>
        <span className="text-[#FF9900]">souk</span>
        <span
          className={`text-[10px] font-bold ms-0.5 ${
            variant === 'light' ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          .com
        </span>
      </span>
      <svg
        viewBox="0 0 110 14"
        className="w-full h-2.5 -mt-0.5 overflow-visible"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 3C30 13 76 13 102 3"
          stroke="#FF9900"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M95 1.5L103.5 3.2L99 10.5"
          stroke="#FF9900"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};
