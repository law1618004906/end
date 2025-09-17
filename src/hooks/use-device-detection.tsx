import React, { useState, useEffect } from 'react';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';

interface DeviceInfo {
  type: DeviceType;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  screenWidth: number;
  screenHeight: number;
  orientation: 'portrait' | 'landscape';
  touchCapable: boolean;
  userAgent: string;
}

const getDeviceType = (width: number, height: number, touchCapable: boolean, userAgent: string): DeviceType => {
  // Check user agent for mobile devices
  const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
  const tabletRegex = /iPad|Android(?=.*Tablet)|Tablet/i;
  
  if (tabletRegex.test(userAgent)) {
    return 'tablet';
  }
  
  if (mobileRegex.test(userAgent) || (touchCapable && width < 768)) {
    return 'mobile';
  }
  
  // Check screen size
  if (width < 640) {
    return 'mobile';
  } else if (width >= 640 && width < 1024) {
    return 'tablet';
  } else {
    return 'desktop';
  }
};

export const useDeviceDetection = (): DeviceInfo => {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>({
    type: 'desktop',
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    screenWidth: 1024,
    screenHeight: 768,
    orientation: 'landscape',
    touchCapable: false,
    userAgent: '',
  });

  useEffect(() => {
    const updateDeviceInfo = () => {
      if (typeof window === 'undefined') return;

      const width = window.innerWidth;
      const height = window.innerHeight;
      const touchCapable = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const userAgent = navigator.userAgent;
      const orientation = height > width ? 'portrait' : 'landscape';
      
      const type = getDeviceType(width, height, touchCapable, userAgent);
      
      setDeviceInfo({
        type,
        isMobile: type === 'mobile',
        isTablet: type === 'tablet',
        isDesktop: type === 'desktop',
        screenWidth: width,
        screenHeight: height,
        orientation,
        touchCapable,
        userAgent,
      });
    };

    // Initial detection
    updateDeviceInfo();

    // Listen for resize and orientation changes
    window.addEventListener('resize', updateDeviceInfo);
    window.addEventListener('orientationchange', updateDeviceInfo);

    return () => {
      window.removeEventListener('resize', updateDeviceInfo);
      window.removeEventListener('orientationchange', updateDeviceInfo);
    };
  }, []);

  return deviceInfo;
};

// Helper hook for specific device checks
export const useIsMobile = () => {
  const { isMobile } = useDeviceDetection();
  return isMobile;
};

export const useIsTablet = () => {
  const { isTablet } = useDeviceDetection();
  return isTablet;
};

export const useIsDesktop = () => {
  const { isDesktop } = useDeviceDetection();
  return isDesktop;
};

export const useOrientation = () => {
  const { orientation } = useDeviceDetection();
  return orientation;
};

// Component to show different content based on device
export const DeviceSpecific = ({ 
  mobile, 
  tablet, 
  desktop, 
  children 
}: { 
  mobile?: React.ReactNode;
  tablet?: React.ReactNode;
  desktop?: React.ReactNode;
  children?: React.ReactNode;
}) => {
  const { type } = useDeviceDetection();
  
  if (type === 'mobile' && mobile) return <>{mobile}</>;
  if (type === 'tablet' && tablet) return <>{tablet}</>;
  if (type === 'desktop' && desktop) return <>{desktop}</>;
  
  return <>{children}</>;
};
