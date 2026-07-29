'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input } from '@/components/FormInputs';
import { signIn } from '@/lib/auth';

export default function LoginPage() {
  const [codename, setCodename] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await signIn(codename, password);
      if (result.error) {
        setError(result.error);
      } else {
        router.push('/inventory');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-6xl flex gap-8 items-center justify-center">
        {/* Image - hidden on mobile, shown on lg */}
        <div className="hidden lg:flex lg:w-1/2 justify-center">
          <div className="relative w-full max-w-sm">
            <img 
              src="/a-nocturnal-scene-of-a-woman-standing-by_hAIuU0EsTlyxAPYHPR20Kg_S7GTIFkASQeE0upx7yb_sQ.jpeg"
              alt="Inspiration"
              className="rounded-2xl shadow-2xl w-full object-cover h-96"
            />
          </div>
        </div>

        {/* Form with arched top */}
        <div className="w-full lg:w-1/2 max-w-md">
          {/* Centered image on mobile */}
          <div className="lg:hidden mb-6 flex justify-center">
            <img 
              src="/a-nocturnal-scene-of-a-woman-standing-by_hAIuU0EsTlyxAPYHPR20Kg_S7GTIFkASQeE0upx7yb_sQ.jpeg"
              alt="Inspiration"
              className="rounded-2xl shadow-lg w-32 h-40 object-cover"
            />
          </div>

          {/* Form container with arched top */}
          <div className="relative">
            {/* Arched top decoration */}
            <div className="hidden md:block absolute -top-4 left-1/2 transform -translate-x-1/2 w-32 h-8 bg-gradient-to-b from-primary-500 to-transparent rounded-full"></div>

            {/* Form */}
            <div className="bg-white rounded-2xl md:rounded-t-3xl shadow-lg p-8 pt-8">
              <h1 className="text-3xl font-bold text-center text-black mb-2">
                Kitchen Manager
              </h1>
              <p className="text-center text-gray-600 mb-6">Login to your account</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {error}
                  </div>
                )}

                <Input
                  label="Codename"
                  type="text"
                  value={codename}
                  onChange={(e) => setCodename(e.target.value)}
                  placeholder="Your codename"
                  required
                  disabled={loading}
                />

                <Input
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>

              <p className="text-center text-gray-600 mt-6">
                Don't have an account?{' '}
                <Link href="/auth/signup" className="text-primary-700 font-semibold hover:underline">
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
