'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import LandingSection from '@/components/landing';
import {
  Home as HomeIcon,
  UtensilsCrossed,
  Phone,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';

// Customer-facing navigation ONLY - NO POS, NO Admin
const customerNavItems = [
  { id: 'inicio', label: 'Inicio', icon: HomeIcon, href: '/' },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed, href: '/menu' },
  { id: 'contacto', label: 'Contacto', icon: PhoneIcon, href: 'tel:+529517250827' },
];

function PhoneIcon({ className }: { className?: string }) {
  return <Phone className={className} />;
}

const queryClient = new QueryClient();

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen flex flex-col">
        {/* Customer Navigation - NO access to POS or Admin */}
        <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b shadow-sm">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center justify-between h-14">
              {/* Logo */}
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <img src="/nitos-logo.png" alt="Nito's Pizza" className="w-8 h-8 rounded-lg" />
                <div className="flex items-baseline gap-1">
                  <span className="font-extrabold text-lg text-[#FE4F04]">Nito&apos;s</span>
                  <span className="font-bold text-xs text-gray-500">Pizza</span>
                </div>
              </Link>

              {/* Desktop Nav */}
              <nav className="hidden md:flex items-center gap-1">
                <Link href="/">
                  <Button variant="ghost" size="sm" className="rounded-xl gap-2 text-gray-600 hover:text-gray-900">
                    <HomeIcon className="w-4 h-4" />
                    Inicio
                  </Button>
                </Link>
                <Link href="/menu">
                  <Button variant="ghost" size="sm" className="rounded-xl gap-2 text-gray-600 hover:text-gray-900">
                    <UtensilsCrossed className="w-4 h-4" />
                    Menu
                  </Button>
                </Link>
                <a href="tel:+529517250827">
                  <Button variant="ghost" size="sm" className="rounded-xl gap-2 text-gray-600 hover:text-gray-900">
                    <Phone className="w-4 h-4" />
                    Llamar
                  </Button>
                </a>
              </nav>

              {/* CTA */}
              <div className="hidden md:flex items-center gap-2">
                <a href="https://wa.me/5219514618850" target="_blank" rel="noopener noreferrer">
                  <Button className="bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-sm mr-2">
                    WhatsApp
                  </Button>
                </a>
                <Link href="/menu">
                  <Button className="bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl text-sm">
                    Ver Menu
                  </Button>
                </Link>
              </div>

              {/* Mobile menu button */}
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
            </div>
          </div>

          {/* Mobile Nav */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t bg-white p-3 space-y-1">
              <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start gap-3 rounded-xl text-gray-600">
                  <HomeIcon className="w-4 h-4" />
                  Inicio
                </Button>
              </Link>
              <Link href="/menu" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start gap-3 rounded-xl text-gray-600">
                  <UtensilsCrossed className="w-4 h-4" />
                  Menu Digital
                </Button>
              </Link>
              <a href="tel:+529517250827" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start gap-3 rounded-xl text-gray-600">
                  <Phone className="w-4 h-4" />
                  Llamar: (951) 725-0827
                </Button>
              </a>
              <a href="https://wa.me/5219514618850" target="_blank" rel="noopener noreferrer" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl mt-2">
                  Pedir por WhatsApp
                </Button>
              </a>
              <Link href="/menu" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl mt-2">
                  Ver Menu Completo
                </Button>
              </Link>
            </div>
          )}
        </header>

        {/* Landing Content */}
        <main className="flex-1">
          <LandingSection />
        </main>

        {/* Mobile Bottom Nav - Customer only */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg z-50 safe-area-bottom">
          <div className="flex items-center justify-around py-1">
            <Link href="/" className="flex flex-col items-center py-2 px-3 rounded-lg text-[#FE4F04]">
              <HomeIcon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5">Inicio</span>
            </Link>
            <Link href="/menu" className="flex flex-col items-center py-2 px-3 rounded-lg text-gray-400 hover:text-gray-600">
              <UtensilsCrossed className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5">Menu</span>
            </Link>
            <a href="tel:+529517250827" className="flex flex-col items-center py-2 px-3 rounded-lg text-gray-400 hover:text-gray-600">
              <Phone className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5">Llamar</span>
            </a>
          </div>
        </div>

        {/* Bottom spacing for mobile nav */}
        <div className="md:hidden h-16" />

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
