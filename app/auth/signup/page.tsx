'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input } from '@/components/FormInputs';
import { signUp, generateCodename } from '@/lib/auth';

export default function SignupPage() {
  const [codename, setCodename] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatingCodename, setGeneratingCodename] = useState(false);
  const router = useRouter();

  const handleGenerateCodename = async () => {
    setGeneratingCodename(true);
    try {
      const newCodename = await generateCodename();
      setCodename(newCodename);
    } catch (err) {
      setError('Failed to generate codename');
    } finally {
      setGeneratingCodename(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!codename.trim()) {
      setError('Codename is required');
      return;
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(codename)) {
      setError('Codename can only contain letters, numbers, hyphens, and underscores');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const result = await signUp(codename, password);
      if (result.error) {
        setError(result.error);
      } else {
        router.push('/auth/login');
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
              <p className="text-center text-gray-600 mb-6">Create your account</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-black mb-2">Codename</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={codename}
                      onChange={(e) => setCodename(e.target.value)}
                      placeholder="Your codename"
                      required
                      disabled={loading}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-black bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition"
                    />
                    <button
                      type="button"
                      onClick={handleGenerateCodename}
                      disabled={loading || generatingCodename}
                      className="px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50"
                    >
                      {generatingCodename ? 'Generating...' : 'Generate'}
                    </button>
                  </div>
                </div>

                <Input
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  required
                  disabled={loading}
                />

                <Input
                  label="Confirm Password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  required
                  disabled={loading}
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50"
                >
                  {loading ? 'Creating account...' : 'Sign Up'}
                </button>
              </form>

              <p className="text-center text-gray-600 mt-6">
                Already have an account?{' '}
                <Link href="/auth/login" className="text-primary-700 font-semibold hover:underline">
                  Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
