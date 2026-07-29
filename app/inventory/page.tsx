'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { getFoodItems, addFoodItem, updateFoodItem, deleteFoodItem } from '@/lib/database';
import { Dialog } from '@/components/Dialog';
import { Input, Select } from '@/components/FormInputs';
import { CategoryBadge } from '@/components/Badges';
import VoiceInput from '@/components/VoiceInput';
import useScanFeature from '@/lib/hooks/useScanFeature';
import ReceiptScanner from '@/components/ReceiptScanner';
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

export default function InventoryPage() {
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'manual'|'voice'|'scanner'>('manual');
  const [scanEnabled, setScanEnabled] = useScanFeature();
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    category: 'vegetables',
    quantity: 0,
    unit: 'kg',
    location: 'fridge',
    expiration_date: '',
  });

  const categories = [
    { value: 'vegetables', label: 'Vegetables' },
    { value: 'fruits', label: 'Fruits' },
    { value: 'dairy', label: 'Dairy' },
    { value: 'meat', label: 'Meat' },
    { value: 'grains', label: 'Grains' },
    { value: 'pantry', label: 'Pantry' },
    { value: 'frozen', label: 'Frozen' },
    { value: 'beverages', label: 'Beverages' },
  ];

  const units = [
    { value: 'kg', label: 'Kilogram (kg)' },
    { value: 'g', label: 'Gram (g)' },
    { value: 'l', label: 'Liter (l)' },
    { value: 'ml', label: 'Milliliter (ml)' },
    { value: 'pieces', label: 'Pieces' },
  ];

  const locations = [
    { value: 'fridge', label: 'Fridge' },
    { value: 'freezer', label: 'Freezer' },
    { value: 'pantry', label: 'Pantry' },
    { value: 'counter', label: 'Counter' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setUser(data.session.user);
        const items = await getFoodItems(data.session.user.id);
        setItems(items);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleOpenDialog = (item?: FoodItem) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        location: item.location,
        expiration_date: item.expiration_date,
      });
    } else {
      setEditingItem(null);
      setFormData({
        name: '',
        category: 'vegetables',
        quantity: 0,
        unit: 'kg',
        location: 'fridge',
        expiration_date: '',
      });
    }
    setActiveTab('manual');
    setShowDialog(true);
  };

  const handleVoiceItemParsed = (parsedItem: any) => {
    // Map categories to lowercase for the form
    const categoryMap: { [key: string]: string } = {
      'Vegetables': 'vegetables',
      'Fruits': 'fruits',
      'Dairy': 'dairy',
      'Meat': 'meat',
      'Grains': 'grains',
      'Pantry': 'pantry',
      'Frozen': 'frozen',
      'Beverages': 'beverages',
    };

    setFormData({
      name: parsedItem.name,
      category: categoryMap[parsedItem.category] || 'vegetables',
      quantity: parsedItem.quantity,
      unit: parsedItem.unit,
      location: parsedItem.location || 'fridge',
      expiration_date: parsedItem.expiration_date || '',
    });
    setActiveTab('manual');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) return;

    try {
      if (editingItem) {
        await updateFoodItem(editingItem.id, {
          ...formData,
          quantity: parseFloat(String(formData.quantity)),
          user_id: user.id,
        });
      } else {
        await addFoodItem({
          user_id: user.id,
          ...formData,
          quantity: parseFloat(String(formData.quantity)),
        } as any);
      }

      const updatedItems = await getFoodItems(user.id);
      setItems(updatedItems);
      setShowDialog(false);
    } catch (err) {
      setError('Failed to save item');
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteFoodItem(id);
      const updatedItems = await getFoodItems(user.id);
      setItems(updatedItems);
    } catch (err) {
      setError('Failed to delete item');
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const isExpired = (date: string) => new Date(date) < new Date();
  const isExpiringSoon = (date: string) => {
    const daysUntilExpiry = Math.floor((new Date(date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-black">Inventory</h1>
        <button
          onClick={() => handleOpenDialog()}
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

      {items.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600 text-lg">No items in inventory. Add one to get started!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map(item => (
            <div
              key={item.id}
              className={`bg-white rounded-lg shadow-md p-6 transition hover:shadow-lg ${
                isExpired(item.expiration_date) ? 'border-2 border-red-300' : 
                isExpiringSoon(item.expiration_date) ? 'border-2 border-yellow-300' : 'border border-gray-200'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-black">{item.name}</h3>
                <CategoryBadge category={item.category} />
              </div>

              <div className="space-y-2 mb-4 text-sm text-gray-700">
                <p><span className="font-semibold">Quantity:</span> {item.quantity} {item.unit}</p>
                <p><span className="font-semibold">Location:</span> {item.location}</p>
                <p className={isExpired(item.expiration_date) ? 'text-red-600' : 'text-gray-700'}>
                  <span className="font-semibold">Expires:</span> {new Date(item.expiration_date).toLocaleDateString()}
                </p>
              </div>

              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <button
                  onClick={() => handleOpenDialog(item)}
                  className="flex-1 px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="flex-1 px-4 py-2 bg-red-500 text-black rounded-lg font-semibold hover:bg-red-600 transition text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        isOpen={showDialog}
        onClose={() => setShowDialog(false)}
        title={editingItem ? 'Edit Item' : 'Add New Item'}
      >
        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('manual')}
            className={`px-4 py-2 font-medium transition ${
              activeTab === 'manual'
                ? 'text-primary-500 border-b-2 border-primary-500'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Manual
          </button>
          <button
            onClick={() => setActiveTab('voice')}
            className={`px-4 py-2 font-medium transition flex items-center gap-2 ${
              activeTab === 'voice'
                ? 'text-primary-500 border-b-2 border-primary-500'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            🎤 Voice
          </button>
          {scanEnabled && (
            <button
              onClick={() => setActiveTab('scanner')}
              className={`px-4 py-2 font-medium transition flex items-center gap-2 ${
                activeTab === 'scanner'
                  ? 'text-primary-500 border-b-2 border-primary-500'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              📷 Scan
            </button>
          )}
        </div>

        {activeTab === 'voice' ? (
          <VoiceInput onItemParsed={handleVoiceItemParsed} />
        ) : (activeTab === 'scanner' && scanEnabled) ? (
          <ReceiptScanner onItemParsed={handleVoiceItemParsed} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Item Name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Chicken Breast"
              required
            />

            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={categories}
              required
            />

            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  label="Quantity"
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) })}
                  step="0.01"
                  required
                />
              </div>
              <div className="flex-1">
                <Select
                  label="Unit"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  options={units}
                  required
                />
              </div>
            </div>

            <Select
              label="Location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              options={locations}
              required
            />

            <Input
              label="Expiration Date"
              type="date"
              value={formData.expiration_date}
              onChange={(e) => setFormData({ ...formData, expiration_date: e.target.value })}
              required
            />

            <div className="flex gap-4 pt-6">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition"
              >
                {editingItem ? 'Update' : 'Add'}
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
        )}
      </Dialog>
    </div>
  );
}
