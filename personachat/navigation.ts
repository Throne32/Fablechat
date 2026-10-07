'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback } from 'react';

export const useAppLocation = () => {
  const pathname = usePathname();
  const router = useRouter();
  const navigate = useCallback((to: string) => router.push(to), [router]);
  return [pathname, navigate] as const;
};
