'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  getMeals,
  addMeal,
  updateMeal,
  deleteMeal,
  getMealIngredients,
  addMealIngredient,
  deleteMealIngredient,
  getFoodItems,
  addFoodItem,
} from '@/lib/database';
import { Dialog } from '@/components/Dialog';
import ReceiptScanner from '@/components/ReceiptScanner';
import { logAteOut, logConsumption } from '@/lib/database';
import { Input, Select, TextArea } from '@/components/FormInputs';
import VoiceInput from '@/components/VoiceInput';
import useScanFeature from '@/lib/hooks/useScanFeature';
import { v4 as uuidv4 } from 'uuid';

interface Meal {
  id: string;
  user_id: string;
  name: string;
  description: string;
  servings: number;
  created_at: string;
}

interface MealIngredient {
  id: string;
  meal_id: string;
  food_item_id: string;
  quantity_needed: number;
  unit: string;
  created_at: string;
}

interface FoodItem {
  id: string;
  name: string;
  unit: string;
}

export default function MealsPage() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showMealDialog, setShowMealDialog] = useState(false);
  const [showIngredientDialog, setShowIngredientDialog] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [mealIngredients, setMealIngredients] = useState<MealIngredient[]>([]);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'manual'|'voice'|'scanner'>('manual');
  const [scanEnabled, setScanEnabled] = useScanFeature();
  const [voiceSuggestedIngredients, setVoiceSuggestedIngredients] = useState<any[]>([]);

  // New: Ate dialogs
  const [showAteDialog, setShowAteDialog] = useState(false);
  const [showAteOutProcessing, setShowAteOutProcessing] = useState(false);
  const [ateMealId, setAteMealId] = useState<string | null>(null);
  const [ateServings, setAteServings] = useState<number>(1);

  const [mealFormData, setMealFormData] = useState({
    name: '',
    description: '',
    servings: 1,
  });

  const [ingredientFormData, setIngredientFormData] = useState({
    food_item_id: '',
    quantity_needed: 0,
    unit: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setUser(data.session.user);
        const mealsData = await getMeals(data.session.user.id);
        setMeals(mealsData);
        const foodItemsData = await getFoodItems(data.session.user.id);
        setFoodItems(foodItemsData.map(f => ({ id: f.id, name: f.name, unit: f.unit })));
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleOpenMealDialog = (meal?: Meal) => {
    if (meal) {
      setEditingMeal(meal);
      setMealFormData({
        name: meal.name,
        description: meal.description,
        servings: meal.servings,
      });
    } else {
      setEditingMeal(null);
      setMealFormData({ name: '', description: '', servings: 1 });
    }
    setActiveTab('manual');
    setShowMealDialog(true);
  };

  const handleVoiceMealParsed = (parsedItem: any) => {
    setMealFormData({
      name: parsedItem.name || parsedItem.item_name || '',
      description: parsedItem.description || '',
      servings: parsedItem.servings || 1,
    });
    
    // Normalize and store suggested ingredients to add after meal creation
    if (parsedItem.suggested_ingredients) {
      const normalized = parsedItem.suggested_ingredients.map((ing: any) => ({
        name: ing.name || ing.item || '',
        quantity_per_serving: ing.quantity_per_serving || ing.quantity || ing.qty || 1,
        unit: ing.unit || 'pieces',
        notes: ing.notes || '',
        confidence: ing.confidence || null,
      }));
      setVoiceSuggestedIngredients(normalized);
    }
    
    setActiveTab('manual');
  };

  const handleSubmitMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) return;

    try {
      // If user didn't provide parsed ingredients (manual entry), ask AI to generate them
      if (voiceSuggestedIngredients.length === 0) {
        try {
          const payload = `${mealFormData.name}. ${mealFormData.description || ''}`.trim();
          const resp = await fetch('/api/voice/parse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transcription: payload, context: 'meal' }),
          });

          if (resp.ok) {
            const parsed = await resp.json();
            console.log('AI-generated meal ingredients:', parsed);
            const rawList = parsed && (parsed.suggested_ingredients || parsed.suggestedIngredients) ? (parsed.suggested_ingredients || parsed.suggestedIngredients) : [];
            if (Array.isArray(rawList) && rawList.length > 0) {
              const normalized = rawList.map((ing: any) => ({
                name: ing.name || ing.item || '',
                quantity_per_serving: ing.quantity_per_serving || ing.quantity || ing.qty || 1,
                unit: ing.unit || 'pieces',
                notes: ing.notes || '',
                confidence: ing.confidence || null,
              }));
              setVoiceSuggestedIngredients(normalized);
            }
          } else {
            console.warn('Meal parse API returned non-OK', await resp.text());
          }
        } catch (parseErr) {
          console.error('Error generating ingredients from AI', parseErr);
        }
      }

      let mealId: string;
      
      if (editingMeal) {
        await updateMeal(editingMeal.id, mealFormData);
        mealId = editingMeal.id;
      } else {
        const newMeal = await addMeal({
          user_id: user.id,
          ...mealFormData,
        } as any);
        mealId = newMeal.id || ''; // Get the meal ID from response
      }

      // Add suggested ingredients if they exist
      if (voiceSuggestedIngredients.length > 0 && mealId) {
        // Helper: find best match by token overlap
        const findBestMatch = (ingredientName: string) => {
          const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
          const ingTokens = clean(ingredientName).split(/\s+/).filter(Boolean);
          let best: { score: number; item: any | null } = { score: 0, item: null };
          for (const f of foodItems) {
            const fTokens = clean(f.name).split(/\s+/).filter(Boolean);
            const intersection = ingTokens.filter(t => fTokens.includes(t));
            const score = intersection.length / Math.max(ingTokens.length, 1);
            if (score > best.score) best = { score, item: f };
          }
          // require at least one token match or 40% overlap
          if (best.item && best.score >= 0.4) return best.item;
          return null;
        };

        for (const ingredient of voiceSuggestedIngredients) {
          let matchingFood = findBestMatch(ingredient.name || ingredient.item || '');

          // fallback: try simple includes
          if (!matchingFood) {
            matchingFood = foodItems.find(f =>
              f.name.toLowerCase().includes((ingredient.name || '').toLowerCase()) ||
              ((ingredient.name || '').toLowerCase()).includes(f.name.toLowerCase())
            ) || null;
          }

          // If still no match, create a placeholder food item (quantity 0) so ingredients can be tracked and deducted later
          if (!matchingFood) {
            try {
              const created = await addFoodItem({
                user_id: user.id,
                name: ingredient.name || ingredient.item || 'Unknown Ingredient',
                category: 'pantry',
                quantity: 0,
                unit: ingredient.unit || 'pieces',
                location: 'pantry',
                expiration_date: '',
              } as any);
              matchingFood = { id: created.id, name: created.name, unit: created.unit };
            } catch (err) {
              console.warn('Failed to create placeholder food item for ingredient', ingredient, err);
            }
          }

          if (matchingFood) {
            await addMealIngredient({
              meal_id: mealId,
              food_item_id: matchingFood.id,
              quantity_needed: ingredient.quantity_per_serving || ingredient.quantity || 1,
              unit: ingredient.unit || matchingFood.unit || 'pieces',
            } as any);
          }
        }
        setVoiceSuggestedIngredients([]);
      }

      const updatedMeals = await getMeals(user.id);
      setMeals(updatedMeals);
      setShowMealDialog(false);
    } catch (err) {
      setError('Failed to save meal');
    }
  };

  const handleDeleteMeal = async (id: string) => {
    if (!user) return;
    try {
      await deleteMeal(id);
      const updatedMeals = await getMeals(user.id);
      setMeals(updatedMeals);
    } catch (err) {
      setError('Failed to delete meal');
    }
  };

  const handleSelectMeal = async (mealId: string) => {
    setSelectedMealId(mealId);
    const ingredients = await getMealIngredients(mealId);
    setMealIngredients(ingredients);
  };

  // Handle "I ate" submission
  const handleAteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user || !ateMealId) return;
    try {
      const now = new Date().toISOString();
      await logConsumption(user.id, ateMealId, ateServings, now, 'Ate via quick action');
      // refresh meals/consumption as needed
      setShowAteDialog(false);
    } catch (err) {
      console.error('Failed to log consumption', err);
      setError('Failed to log consumption');
    }
  };

  const handleAddIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedMealId) return;

    try {
      await addMealIngredient({
        meal_id: selectedMealId,
        food_item_id: ingredientFormData.food_item_id,
        quantity_needed: parseFloat(String(ingredientFormData.quantity_needed)),
        unit: ingredientFormData.unit,
      } as any);

      const ingredients = await getMealIngredients(selectedMealId);
      setMealIngredients(ingredients);
      setIngredientFormData({ food_item_id: '', quantity_needed: 0, unit: '' });
      setShowIngredientDialog(false);
    } catch (err) {
      setError('Failed to add ingredient');
    }
  };

  const handleDeleteIngredient = async (id: string) => {
    if (!selectedMealId) return;
    try {
      await deleteMealIngredient(id);
      const ingredients = await getMealIngredients(selectedMealId);
      setMealIngredients(ingredients);
    } catch (err) {
      setError('Failed to delete ingredient');
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-black">Meals</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAteDialog(true)}
            className="px-4 py-2 bg-green-500 text-black rounded-lg hover:bg-green-600 transition"
          >
            I ate
          </button>
          <button
            onClick={async () => {
              // Handle "I ate out"
              if (!user) return;
              setShowAteOutProcessing(true);
              try {
                const now = new Date().toISOString();
                await logAteOut(user.id, now, 'Ate out');
                // navigate to treats page
                window.location.href = '/treats';
              } catch (err) {
                console.error('Ate out logging failed', err);
              } finally {
                setShowAteOutProcessing(false);
              }
            }}
            className="px-4 py-2 bg-yellow-400 text-black rounded-lg hover:bg-yellow-500 transition"
          >
            {showAteOutProcessing ? 'Registering...' : 'I ate out'}
          </button>
          <button
            onClick={() => handleOpenMealDialog()}
            className="fixed bottom-8 right-8 w-16 h-16 bg-primary-500 text-black rounded-full shadow-lg hover:bg-primary-600 hover:scale-110 transition transform flex items-center justify-center text-3xl font-bold"
          >
            +
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Meals List */}
        <div>
          <h2 className="text-2xl font-bold text-black mb-6">Meals</h2>
          {meals.length === 0 ? (
            <p className="text-gray-600">No meals created yet.</p>
          ) : (
            <div className="space-y-4">
              {meals.map(meal => (
                <div
                  key={meal.id}
                  onClick={() => handleSelectMeal(meal.id)}
                  className={`p-4 rounded-lg cursor-pointer transition ${
                    selectedMealId === meal.id
                      ? 'bg-primary-100 border-2 border-primary-500'
                      : 'bg-white border border-gray-200 hover:shadow-md'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-black">{meal.name}</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenMealDialog(meal);
                        }}
                        className="text-blue-500 hover:text-blue-700 text-sm font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteMeal(meal.id);
                        }}
                        className="text-red-500 hover:text-red-700 text-sm font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-600 text-sm mb-2">{meal.description}</p>
                  <p className="text-gray-700 text-sm"><span className="font-semibold">Servings:</span> {meal.servings}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ingredients for Selected Meal */}
        <div>
          <h2 className="text-2xl font-bold text-black mb-6">
            {selectedMealId ? 'Ingredients' : 'Select a meal to manage ingredients'}
          </h2>
          {selectedMealId && (
            <>
              <button
                onClick={() => setShowIngredientDialog(true)}
                className="mb-4 px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition"
              >
                Add Ingredient
              </button>
              {mealIngredients.length === 0 ? (
                <p className="text-gray-600">No ingredients added yet.</p>
              ) : (
                <div className="space-y-3">
                  {mealIngredients.map(ingredient => {
                    const foodItem = foodItems.find(f => f.id === ingredient.food_item_id);
                    return (
                      <div key={ingredient.id} className="p-4 bg-white border border-gray-200 rounded-lg flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-black">{foodItem?.name || 'Unknown Item'}</p>
                          <p className="text-gray-600 text-sm">{ingredient.quantity_needed} {ingredient.unit}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteIngredient(ingredient.id)}
                          className="text-red-500 hover:text-red-700 text-sm font-semibold"
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Meal Dialog with Voice */}
      <Dialog
        isOpen={showMealDialog}
        onClose={() => setShowMealDialog(false)}
        title={editingMeal ? 'Edit Meal' : 'Add New Meal'}
      >
        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('manual')}
            className={`px-4 py-2 font-medium transition ${
              activeTab === 'manual' ? 'text-primary-500 border-b-2 border-primary-500' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Manual
          </button>
          <button
            onClick={() => setActiveTab('voice')}
            className={`px-4 py-2 font-medium transition flex items-center gap-2 ${
              activeTab === 'voice' ? 'text-primary-500 border-b-2 border-primary-500' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            🎤 Voice
          </button>
          {scanEnabled && (
            <button
              onClick={() => setActiveTab('scanner')}
              className={`px-4 py-2 font-medium transition flex items-center gap-2 ${
                activeTab === 'scanner' ? 'text-primary-500 border-b-2 border-primary-500' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              📷 Scan
            </button>
          )}
        </div>

        {activeTab === 'voice' ? (
          <VoiceInput onItemParsed={handleVoiceMealParsed} context="meal" />
        ) : (activeTab === 'scanner' && scanEnabled) ? (
          <div>
            <ReceiptScanner onItemParsed={(parsed) => { handleVoiceMealParsed(parsed); }} />
            <p className="text-sm text-gray-500 mt-2">Scan will try to extract meal or item info; review before saving.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmitMeal} className="space-y-4">
            <Input
              label="Meal Name"
              type="text"
              value={mealFormData.name}
              onChange={(e) => setMealFormData({ ...mealFormData, name: e.target.value })}
              placeholder="e.g., Chicken Pasta"
              required
            />

            <TextArea
              label="Description"
              value={mealFormData.description}
              onChange={(e) => setMealFormData({ ...mealFormData, description: e.target.value })}
              placeholder="Describe your meal..."
            />

            <Input
              label="Default Servings"
              type="number"
              value={mealFormData.servings}
              onChange={(e) => setMealFormData({ ...mealFormData, servings: parseInt(e.target.value) })}
              min="1"
              required
            />

            {/* Generated ingredients from AI (per serving) */}
            {voiceSuggestedIngredients.length > 0 && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <h4 className="font-semibold mb-2">Generated ingredients (per serving)</h4>
                <div className="space-y-2">
                  {voiceSuggestedIngredients.map((ing, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="flex-1">
                        <div className="font-medium text-black">{ing.name}</div>
                        <div className="text-sm text-gray-600">{ing.notes}</div>
                      </div>
                      <input
                        type="number"
                        value={ing.quantity_per_serving}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value || '0');
                          const copy = [...voiceSuggestedIngredients];
                          copy[idx] = { ...copy[idx], quantity_per_serving: v };
                          setVoiceSuggestedIngredients(copy);
                        }}
                        className="w-24 px-2 py-1 border rounded"
                      />
                      <input
                        type="text"
                        value={ing.unit}
                        onChange={(e) => {
                          const v = e.target.value;
                          const copy = [...voiceSuggestedIngredients];
                          copy[idx] = { ...copy[idx], unit: v };
                          setVoiceSuggestedIngredients(copy);
                        }}
                        className="w-20 px-2 py-1 border rounded"
                      />
                      <button
                        onClick={() => {
                          const copy = [...voiceSuggestedIngredients];
                          copy.splice(idx, 1);
                          setVoiceSuggestedIngredients(copy);
                        }}
                        className="text-sm text-red-500 ml-2"
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-4 pt-6">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-primary-500 text-black rounded-lg font-semibold hover:bg-primary-600 transition"
              >
                {editingMeal ? 'Update' : 'Add'}
              </button>
              <button
                type="button"
                onClick={() => setShowMealDialog(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-black rounded-lg font-semibold hover:bg-gray-200 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Ingredient Dialog */}
      <Dialog
        isOpen={showIngredientDialog}
        onClose={() => setShowIngredientDialog(false)}
        title="Add Ingredient"
      >
        <form onSubmit={handleAddIngredient} className="space-y-4">
          <Select
            label="Food Item"
            value={ingredientFormData.food_item_id}
            onChange={(e) => setIngredientFormData({ ...ingredientFormData, food_item_id: e.target.value })}
            options={foodItems.map(f => ({ value: f.id, label: f.name }))}
            required
          />

          <Input
            label="Quantity Needed"
            type="number"
            value={ingredientFormData.quantity_needed}
            onChange={(e) => setIngredientFormData({ ...ingredientFormData, quantity_needed: parseFloat(e.target.value) })}
            step="0.01"
            required
          />

          <Input
            label="Unit"
            type="text"
            value={ingredientFormData.unit}
            onChange={(e) => setIngredientFormData({ ...ingredientFormData, unit: e.target.value })}
            placeholder="e.g., kg, g, pieces"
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
              onClick={() => setShowIngredientDialog(false)}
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
