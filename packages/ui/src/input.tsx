import React from 'react';

interface InputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'onChange' | 'size'
  > {
  value: string;
  onChange: (value: string) => void;
  size?: 'sm' | 'md' | 'lg';
}

export const Input: React.FC<InputProps> = ({
  value,
  onChange,
  type = 'text',
  size = 'md',
  className = '',
  ...props
}) => {
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3 py-2 text-sm',
    lg: 'px-3.5 py-2.5 text-base',
  }[size];

  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`${sizes} input ${className}`}
      {...props}
    />
  );
};
