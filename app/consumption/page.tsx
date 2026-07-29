'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  getMeals,
  getConsumptionLogs,
  logConsumption,
} from '@/lib/database';
import { Dialog } from '@/components/Dialog';
import { Input, Select } from '@/components/FormInputs';

interface Meal {
  id: string;
  user_id: string;
  name: string;
  description: string;
  servings: number;
  created_at: string;
}

interface ConsumptionLog {
  id: string;
  user_id: string;
  meal_id: string;
  servings_consumed: number;
  consumed_at: string;
  notes?: string;
  created_at: string;
}

export default function ConsumptionPage() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [consumptionLogs, setConsumptionLogs] = useState<ConsumptionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    meal_id: '',
    servings_consumed: 1,
    consumed_at: new Date().toISOString().split('T')[0],
    notes: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setUser(data.session.user);
        const mealsData = await getMeals(data.session.user.id);
        setMeals(mealsData);
        const logsData = await getConsumptionLogs(data.session.user.id);
        setConsumptionLogs(logsData);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!user) return;

    try {
      await logConsumption(
        user.id,
        formData.meal_id,
        formData.servings_consumed,
        formData.consumed_at,
        formData.notes
      );

      setSuccess('Meal logged successfully! Ingredients have been deducted from inventory.');
      const logsData = await getConsumptionLogs(user.id);
      setConsumptionLogs(logsData);
      setShowDialog(false);
      setFormData({
        meal_id: '',
        servings_consumed: 1,
        consumed_at: new Date().toISOString().split('T')[0],
        notes: '',
      });

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to log consumption');
    }
  };

  const getMealName = (mealId: string) => {
    return meals.find(m => m.id === mealId)?.name || 'Unknown Meal';
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-black">Consumption Log</h1>
        <button
          onClick={() => setShowDialog(true)}
          className="fixed bottom-8 right-8 w-16 h-16 bg-primary-500 text-black rounded-full shadow-lg hover:bg-primary-600 hover:scale-110 transition transform flex items-center justify-center text-3xl font-bold"
        >
          +
        </button>
      </div>

      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 mb-6 bg-green-50 border border-green-200 rounded-lg text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Log Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h2 className="text-2xl font-bold text-black mb-4">Summary</h2>
            <div className="space-y-4">
              <div>
                <p className="text-gray-600 text-sm">Total Logs</p>
                <p className="text-3xl font-bold text-primary-500">{consumptionLogs.length}</p>
              </div>
              <div>
                <p className="text-gray-600 text-sm">This Month</p>
                <p className="text-3xl font-bold text-black">
                  {consumptionLogs.filter(log => {
                    const logDate = new Date(log.consumed_at);
                    const now = new Date();
                    return logDate.getMonth() === now.getMonth() && logDate.getFullYear() === now.getFullYear();
                  }).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Consumption History */}
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-bold text-black mb-6">Recent Consumption (Last 50)</h2>
          {consumptionLogs.length === 0 ? (
            <p className="text-gray-600">No consumption logs yet. Start logging meals!</p>
          ) : (
            <div className="space-y-4">
              {consumptionLogs.map(log => (
                <div key={log.id} className="bg-white rounded-lg shadow-md p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-black">{getMealName(log.meal_id)}</h3>
                    <span className="text-sm text-gray-500">{new Date(log.consumed_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-gray-700 mb-2"><span className="font-semibold">Servings:</span> {log.servings_consumed}</p>
                  {log.notes && <p className="text-gray-600 text-sm italic">Notes: {log.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Log Consumption Dialog */}
      <Dialog
        isOpen={showDialog}
        onClose={() => setShowDialog(false)}
        title="Log a Meal"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Select Meal"
            value={formData.meal_id}
            onChange={(e) => setFormData({ ...formData, meal_id: e.target.value })}
            options={meals.map(m => ({ value: m.id, label: m.name }))}
            required
          />

          <Input
            label="Servings Consumed"
            type="number"
            value={formData.servings_consumed}
            onChange={(e) => setFormData({ ...formData, servings_consumed: parseFloat(e.target.value) })}
            min="0.5"
            step="0.5"
            required
          />

          <Input
            label="Date Consumed"
            type="date"
            value={formData.consumed_at}
            onChange={(e) => setFormData({ ...formData, consumed_at: e.target.value })}
            required
          />

          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Optional notes..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-black bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition"
            rows={3}
          />

          <div className="flex gap-4 pt-6">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition"
            >
              Log Meal
            </button>
            <button
              type="button"
              onClick={() => setShowDialog(false)}
              className="flex-1 px-4 py-2 border border-gray-300 text-black rounded-lg font-semibold hover:bg-gray-200 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
