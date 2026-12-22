import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-[#06B6D4] text-black hover:bg-[#22D3EE] border border-transparent',
  secondary: 'bg-[#1A1A1A] text-white border border-[#262626] hover:bg-[#262626] hover:border-[#3A3A3A]',
  ghost: 'bg-transparent text-[#A1A1AA] border border-transparent hover:bg-[#262626] hover:text-white',
  danger: 'bg-transparent text-red-300 border border-transparent hover:bg-red-500/15 hover:text-red-200',
};

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-8 rounded-lg px-2.5 text-xs',
  md: 'min-h-10 rounded-xl px-3 text-sm',
  lg: 'min-h-11 rounded-xl px-4 text-sm',
  icon: 'h-11 w-11 shrink-0 rounded-full p-0',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${sizes[size]} ${className}`}
    {...props}
  >
    {children}
  </button>
);
