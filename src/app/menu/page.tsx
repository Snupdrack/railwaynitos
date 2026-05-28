'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DigitalMenuSection from '@/components/digital-menu';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Home, Phone } from 'lucide-react';
import Link from 'next/link';

const queryClient = new QueryClient();

export default function MenuPage() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-[#FFF8F3] flex flex-col">
        {/* Customer Menu Header - NO POS/Admin links */}
        <header className="bg-white shadow-sm sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link href="/">
                  <Button variant="ghost" size="icon" className="shrink-0">
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                </Link>
                <div>
                  <h1 className="font-bold text-lg text-[#FE4F04]">Nito&apos;s Pizza</h1>
                  <p className="text-xs text-muted-foreground">Menu Digital</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href="tel:+529517250827">
                  <Button variant="outline" size="sm" className="rounded-full">
                    <Phone className="w-4 h-4 mr-1" />
                    Llamar
                  </Button>
                </a>
                <a href="https://wa.me/5219514618850" target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white rounded-full">
                    WhatsApp
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </header>

        {/* Digital Menu */}
        <main className="flex-1">
          <DigitalMenuSection />
        </main>

        {/* Footer */}
        <footer className="bg-gray-900 text-gray-400 py-6 mt-auto">
          <div className="max-w-7xl mx-auto px-4 text-center space-y-2">
            <p className="text-sm">
              &copy; 2026 Nito&apos;s Pizza. Todos los derechos reservados. Hecho con amor en Oaxaca, México.
            </p>
            <p className="text-sm">
              Diseño y Software por{' '}
              <a
                href="https://synkdata.online"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#FE4F04] hover:text-[#C73D00] font-semibold transition-colors"
              >
                SynkData
              </a>
            </p>
          </div>
        </footer>
      </div>
    </QueryClientProvider>
  );
}
