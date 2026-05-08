'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    // Bypass authentication check - directly allow access to dashboard
    setCheckingAuth(false);

    // Original auth check (commented out):
    // const token = localStorage.getItem('accessToken');
    // if (!token) {
    //   router.replace('/login');
    // } else {
    //   setCheckingAuth(false);
    // }
  }, []);

  if (checkingAuth) {
    return null;
  }

  return <>{children}</>;
}
