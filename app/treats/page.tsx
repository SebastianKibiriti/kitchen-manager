'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getTreatCount } from '@/lib/database';

export default function TreatsPage() {
  const [count, setCount] = useState<number | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setUser(data.session.user);
        const cnt = await getTreatCount(data.session.user.id);
        setCount(cnt);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-6">Treats / Ate Out</h1>
      <p className="text-lg">You have treated yourself <span className="font-semibold">{count ?? 0}</span> times.</p>
      <p className="text-sm text-gray-600 mt-4">This counts "I ate out" registrations.</p>
    </div>
  );
}
