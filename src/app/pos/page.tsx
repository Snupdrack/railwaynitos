'use client';

import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PossSystemSection from '@/components/pos-system';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface AuthUser {
  userId: string;
  email: string;
  name: string;
  role: string;
}

const queryClient = new QueryClient();

export default function PosPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check auth from localStorage
    const stored = localStorage.getItem('nitopos_user');
    if (!stored) {
      router.replace('/login');
      return;
    }
    try {
      const parsed = JSON.parse(stored);
      if (!parsed.role || !parsed.userId) {
        localStorage.removeItem('nitopos_user');
        router.replace('/login');
        return;
      }
      setUser(parsed);
    } catch {
      localStorage.removeItem('nitopos_user');
      router.replace('/login');
    }
    setLoading(false);
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1a1a2e] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#FE4F04] mx-auto mb-3" />
          <p className="text-gray-400">Verificando acceso...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <PossSystemSection userRole={user.role} userName={user.name} />
    </QueryClientProvider>
  );
}
