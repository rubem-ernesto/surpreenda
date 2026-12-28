import * as React from 'react';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  size?: 'default' | 'sm' | 'icon';
};

const variants = {
  default: 'bg-forest-600 text-white hover:bg-forest-700',
  outline: 'border border-border-subtle bg-surface text-ink hover:bg-forest-50',
  secondary: 'bg-forest-50 text-forest-800 hover:bg-forest-100',
  ghost: 'text-ink hover:bg-forest-50',
};

const sizes = {
  default: 'h-11 px-5',
  sm: 'h-9 px-3',
  icon: 'size-10',
};

export function buttonVariants(variant: keyof typeof variants = 'default', size: keyof typeof sizes = 'default') {
  return `inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sizes[size]}`;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'default', size = 'default', type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      data-slot="button"
      type={type}
      className={buttonVariants(variant, size) + ' ' + className}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
