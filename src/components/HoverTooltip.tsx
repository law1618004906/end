import React, { useState, useRef, useEffect, ReactNode } from 'react';

interface HoverTooltipProps {
  children: ReactNode;
  content: ReactNode | string;
  delay?: number; // ms
}

export default function HoverTooltip({ children, content, delay = 2000 }: HoverTooltipProps) {
  const [visible, setVisible] = useState(false);
  const timer = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const handleMouseEnter = () => {
    // start timer
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(true), delay);
  };

  const handleMouseLeave = () => {
    // cancel timer and hide tooltip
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
