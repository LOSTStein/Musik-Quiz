import React from 'react';

type ButtonVariant = 'light' | 'primary';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  light: 'bg-white text-[#18d860] hover:bg-gray-200',
  primary: 'bg-[#18d860] text-white hover:bg-[#18d860]/80',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const Button: React.FC<ButtonProps> = ({ variant = 'light', className = '', children, ...rest }) => (
  <button
    className={`${VARIANT_CLASSES[variant]} px-4 py-2 rounded-full font-medium transition ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export default Button;
