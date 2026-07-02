import React from 'react';

interface RoundIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Background/text color classes; defaults to the Spotify green. */
  colorClassName?: string;
}

const RoundIconButton: React.FC<RoundIconButtonProps> = ({
  colorClassName = 'bg-[#18d860] hover:bg-[#18d860]/80 text-white',
  children,
  ...rest
}) => (
  <button
    className={`${colorClassName} h-14 w-14 flex items-center justify-center rounded-full transition-all transform hover:scale-105 disabled:opacity-50`}
    {...rest}
  >
    {children}
  </button>
);

export default RoundIconButton;
