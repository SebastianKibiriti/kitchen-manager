'use client';

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { signOut } from "@/lib/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  // Debug: show auth state and pathname in the browser console
  console.log('Layout auth:', { user, pathname, loading });

  useEffect(() => {
    // Check authentication status
    const checkAuth = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setUser(data.session.user);
      } else if (!pathname.includes('/auth') && pathname !== '/') {
        router.push('/');
      }
      setLoading(false);
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user);
        } else {
          setUser(null);
        }
      }
    );

    return () => subscription?.unsubscribe();
  }, [pathname, router]);

  const handleLogout = async () => {
    await signOut();
    router.push('/auth/login');
  };

  const isAuthPage = pathname.includes('/auth');
  const navLinks = [
    { href: '/inventory', label: 'Inventory' },
    { href: '/meals', label: 'Meals' },
    { href: '/consumption', label: 'Consumption' },
    { href: '/reminders', label: 'Reminders' },
    { href: '/settings', label: 'Settings' },
  ];

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased text-black`} style={{ backgroundColor: '#E8E5E0' }}>
        {!isAuthPage && !loading && (
          <nav className="border-b border-gray-300 sticky top-0 z-40" style={{ backgroundColor: '#E8E5E0' }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <Link href="/" className="flex items-center gap-2">
                  <img 
                    src="/a-modern-circular-logo-design-featuring-_rRjXXlpjR7-FfqGkHl44ig_RLbILa8pSE-11XwTLbXcdA.jpeg"
                    alt="Kitchen Manager"
                    className="h-10 w-10"
                  />
                </Link>
                <div className="flex items-center gap-8">
                  {navLinks.map(link => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`transition font-medium ${
                        pathname === link.href
                          ? 'text-primary-500 border-b-2 border-primary-500'
                          : 'text-gray-600 hover:text-black'
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 bg-primary-500 text-black rounded-lg hover:bg-primary-600 transition"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </nav>
        )}
        {children}
      </body>
    </html>
  );
}
