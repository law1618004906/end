import React, { useState, useRef, useEffect, ReactNode, forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

interface HoverTooltipProps {
  children: ReactNode;
  content: ReactNode | string;
  delay?: number; // ms
}

function HoverTooltip({ children, content, delay = 2000 }: HoverTooltipProps) {
  const [visible, setVisible] = useState(false);
  const timer = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(true), delay);
  };

  const handleMouseLeave = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    setVisible(false);
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative inline-block"
    >
      {children}

      {visible && (
        <div
          role="tooltip"
          className="absolute z-50 -top-2 left-1/2 transform -translate-x-1/2 -translate-y-full whitespace-nowrap bg-gray-900 text-white text-sm rounded-md px-3 py-2 shadow-lg"
          style={{ minWidth: 140 }}
        >
          {content}
        </div>
      )}
    </div>
  );
}

// Simple buttonVariants helper and Button component to match project imports
type ButtonVariant = 'default' | 'outline' | 'ghost' | 'destructive';
type ButtonSize = 'default' | 'sm' | 'lg';

export function buttonVariants(variant: ButtonVariant = 'default', size: ButtonSize = 'default') {
  const base = 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none';
  const variants: Record<ButtonVariant, string> = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2',
    outline: 'border border-input bg-background px-3 py-1',
    ghost: 'bg-transparent px-2 py-1',
    destructive: 'bg-destructive text-destructive-foreground px-3 py-1'
  };
  const sizes: Record<ButtonSize, string> = {
    default: 'h-9',
    sm: 'h-8 px-2 text-sm',
    lg: 'h-11 px-4 text-base'
  };

  return cn(base, variants[variant] || variants.default, sizes[size] || sizes.default);
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
};

export const Button = forwardRef<any, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp: any = asChild ? Slot : 'button'

    return (
      <Comp ref={ref} className={cn(buttonVariants(variant, size), className)} {...props} />
    )
  }
)

// Keep original HoverTooltip as default export for compatibility
export default HoverTooltip;
