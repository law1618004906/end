'use client';

import { useAuth } from './use-auth';

export function usePermissions() {
  const { user } = useAuth();

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
  if (user.role === 'مدير') return true; // مدير always has all permissions

    // Check if the user has the specific permission
    return user.permissions.includes(permission);
  };

  const hasRole = (role: string): boolean => {
    if (!user) return false;
  return user.role === role || user.role === 'مدير';
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(permission => hasPermission(permission));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(permission => hasPermission(permission));
  };

  return {
    hasPermission,
    has: hasPermission, // إضافة alias للتوافق مع الكود الموجود
    hasRole,
    hasAnyPermission,
    hasAllPermissions,
    userRole: user?.role,
  isAdmin: user?.role === 'مدير',
    isAuthenticated: !!user,
    loading: false, // إضافة loading property
  };
}
