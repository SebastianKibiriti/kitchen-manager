'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  getExpiringItems,
  getShoppingList,
  addToShoppingList,
  markAsPurchased,
  removeFromShoppingList,
  getFoodItems,
} from '@/lib/database';
import { Dialog } from '@/components/Dialog';
import { Input, Select } from '@/components/FormInputs';
import { PriorityBadge, CategoryBadge } from '@/components/Badges';
import { v4 as uuidv4 } from 'uuid';

interface FoodItem {
  id: string;
  user_id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  purchase_date: string;
  expiration_date: string;
  location: string;
  created_at: string;
}

interface ShoppingItem {
  id: string;
  user_id: string;
  food_item_id: string;
  quantity_needed: number;
  priority: 'low' | 'medium' | 'high';
  purchased: boolean;
  created_at: string;
}

export default function RemindersPage() {
  const [expiringItems, setExpiringItems] = useState<FoodItem[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [allFoodItems, setAllFoodItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    food_item_id: '',
    quantity_needed: 0,
    priority: 'medium' as 'low' | 'medium' | 'high',
  });

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setUser(data.session.user);
        const expiring = await getExpiringItems(data.session.user.id);
        const shopping = await getShoppingList(data.session.user.id);
        const foodItems = await getFoodItems(data.session.user.id);
        setExpiringItems(expiring);
        setShoppingList(shopping);
        setAllFoodItems(foodItems);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleAddToShoppingList = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) return;

    try {
      await addToShoppingList({
        user_id: user.id,
        food_item_id: formData.food_item_id,
        quantity_needed: parseFloat(String(formData.quantity_needed)),
        priority: formData.priority,
        purchased: false,
      } as any);

      const shopping = await getShoppingList(user.id);
      setShoppingList(shopping);
      setShowDialog(false);
      setFormData({ food_item_id: '', quantity_needed: 0, priority: 'medium' });
    } catch (err) {
      setError('Failed to add to shopping list');
    }
  };

  const handleMarkAsPurchased = async (shoppingItemId: string, foodItemId: string, quantity: number) => {
    if (!user) return;
    try {
      const foodItem = allFoodItems.find(f => f.id === foodItemId);
      if (foodItem) {
        await markAsPurchased(shoppingItemId, foodItemId, quantity, foodItem.unit);
      }
      const shopping = await getShoppingList(user.id);
      setShoppingList(shopping);
    } catch (err) {
      setError('Failed to mark as purchased');
    }
  };

  const handleRemoveFromShoppingList = async (id: string) => {
    try {
      await removeFromShoppingList(id);
      const shopping = await getShoppingList(user?.id!);
      setShoppingList(shopping);
    } catch (err) {
      setError('Failed to remove from shopping list');
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const daysUntilExpiry = (expirationDate: string) => {
    const today = new Date();
    const expiry = new Date(expirationDate);
    return Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-4xl font-bold text-black mb-8">Reminders & Shopping</h1>

      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Expiring Items */}
        <div>
          <h2 className="text-2xl font-bold text-black mb-6">Expiring Soon (Next 7 Days)</h2>
          {expiringItems.length === 0 ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
              <p className="text-green-700 font-semibold">✓ No items expiring soon!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {expiringItems.sort((a, b) => 
                new Date(a.expiration_date).getTime() - new Date(b.expiration_date).getTime()
              ).map(item => {
                const daysLeft = daysUntilExpiry(item.expiration_date);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-lg shadow-md p-4 border-l-4 border-red-500"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold text-black">{item.name}</h3>
                      <CategoryBadge category={item.category} />
                    </div>
                    <div className="space-y-2 text-sm text-gray-700">
                      <p><span className="font-semibold">Quantity:</span> {item.quantity} {item.unit}</p>
                      <p><span className="font-semibold">Location:</span> {item.location}</p>
                      <p className={daysLeft <= 1 ? 'text-red-600 font-semibold' : 'text-orange-600'}>
                        Expires in {daysLeft} day{daysLeft !== 1 ? 's' : ''} ({new Date(item.expiration_date).toLocaleDateString()})
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Shopping List */}
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-black">Shopping List</h2>
            <button
              onClick={() => setShowDialog(true)}
              className="px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition text-sm"
            >
              Add Item
            </button>
          </div>

          {shoppingList.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
              <p className="text-gray-600">Shopping list is empty. Add items below!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {shoppingList.sort((a, b) => {
                const priorityOrder = { high: 0, medium: 1, low: 2 };
                return priorityOrder[a.priority] - priorityOrder[b.priority];
              }).map(item => {
                const foodItem = allFoodItems.find(f => f.id === item.food_item_id);
                return (
                  <div key={item.id} className="bg-white rounded-lg shadow-md p-4 border border-gray-200">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-lg font-bold text-black">{foodItem?.name || 'Unknown Item'}</h3>
                        <p className="text-gray-600 text-sm">{item.quantity_needed} {foodItem?.unit || ''}</p>
                      </div>
                      <PriorityBadge priority={item.priority} />
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-gray-200">
                      <button
                        onClick={() => handleMarkAsPurchased(item.id, item.food_item_id, item.quantity_needed)}
                        className="flex-1 px-3 py-2 bg-green-500 text-black rounded-lg font-semibold hover:bg-green-600 transition text-sm"
                      >
                        Mark Purchased
                      </button>
                      <button
                        onClick={() => handleRemoveFromShoppingList(item.id)}
                        className="flex-1 px-3 py-2 bg-red-500 text-black rounded-lg font-semibold hover:bg-red-600 transition text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add to Shopping List Dialog */}
      <Dialog
        isOpen={showDialog}
        onClose={() => setShowDialog(false)}
        title="Add to Shopping List"
      >
        <form onSubmit={handleAddToShoppingList} className="space-y-4">
          <Select
            label="Food Item"
            value={formData.food_item_id}
            onChange={(e) => setFormData({ ...formData, food_item_id: e.target.value })}
            options={allFoodItems.map(f => ({ value: f.id, label: f.name }))}
            required
          />

          <Input
            label="Quantity Needed"
            type="number"
            value={formData.quantity_needed}
            onChange={(e) => setFormData({ ...formData, quantity_needed: parseFloat(e.target.value) })}
            step="0.01"
            required
          />

          <Select
            label="Priority"
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'low' | 'medium' | 'high' })}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
            required
          />

          <div className="flex gap-4 pt-6">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition"
            >
              Add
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
