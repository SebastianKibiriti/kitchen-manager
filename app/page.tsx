'use client';

import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div 
      className="min-h-screen flex items-center justify-center px-4 bg-cover bg-center"
      style={{
        backgroundImage: 'url(/a-photo-of-a-breathtaking-winter-landsca_Ni4nC0x7Rv6S_NpQD3W8bA_VP7-sDl4Q8injn4m5jC33Q.jpeg)'
      }}
    >
      {/* Glass morphism overlay */}
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm"></div>
      
      {/* Content */}
      <div className="relative z-10 text-center max-w-md">
        {/* Glass morphism message box */}
        <div className="bg-white/20 backdrop-blur-xl rounded-3xl border border-white/30 shadow-2xl p-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Welcome to Kitchen Manager
          </h1>
          <p className="text-white/90 mb-8 text-lg">
            Organize your ingredients, plan meals, and track consumption in one place.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/auth/login"
              className="px-6 py-3 bg-white/30 text-white rounded-lg font-semibold hover:bg-white/40 transition backdrop-blur border border-white/20"
            >
              Login
            </Link>
            <Link
              href="/auth/signup"
              className="px-6 py-3 border-2 border-white/50 text-white rounded-lg font-semibold hover:bg-white/20 transition backdrop-blur"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
