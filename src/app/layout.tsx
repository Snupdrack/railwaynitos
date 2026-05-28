import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "@/lib/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nito's Pizza - Pizza Artesanal en Oaxaca | Menu Digital y Pedidos",
  description: "La mejor pizza artesanal de Oaxaca. Menu digital, pedidos en linea y reservaciones. Pizzas, hamburguesas, snacks y mas. Delivery y en local.",
  keywords: ["Nito's Pizza", "pizza Oaxaca", "menu digital", "pedidos pizza", "pizzeria", "delivery pizza", "reservaciones restaurante"],
  authors: [{ name: "Nito's Pizza" }],
  openGraph: {
    title: "Nito's Pizza - Pizza Artesanal en Oaxaca",
    description: "La pizza artesanal que conquisto Oaxaca. Pide en linea o reserva tu mesa.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
