import { supabase } from './supabase';
import { Database } from './supabase';

type FoodItem = Database['public']['Tables']['food_items']['Row'];
type Meal = Database['public']['Tables']['meals']['Row'];
type MealIngredient = Database['public']['Tables']['meal_ingredients']['Row'];
type ConsumptionLog = Database['public']['Tables']['consumption_logs']['Row'];
type ShoppingItem = Database['public']['Tables']['shopping_list']['Row'];

// ============ FOOD ITEMS ============
export async function getFoodItems(userId: string) {
  const { data, error } = await supabase
    .from('food_items')
    .select('*')
    .eq('user_id', userId)
    .order('expiration_date', { ascending: true });
  
  if (error) throw error;
  return data as FoodItem[];
}

export async function addFoodItem(item: Omit<FoodItem, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('food_items')
    .insert([item])
    .select()
    .single();
  
  if (error) throw error;
  return data as FoodItem;
}

export async function updateFoodItem(id: string, updates: Partial<Omit<FoodItem, 'id' | 'created_at'>>) {
  const { data, error } = await supabase
    .from('food_items')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data as FoodItem;
}

export async function deleteFoodItem(id: string) {
  const { error } = await supabase
    .from('food_items')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// ============ MEALS ============
export async function getMeals(userId: string) {
  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data as Meal[];
}

export async function addMeal(meal: Omit<Meal, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('meals')
    .insert([meal])
    .select()
    .single();
  
  if (error) throw error;
  return data as Meal;
}

export async function updateMeal(id: string, updates: Partial<Omit<Meal, 'id' | 'created_at'>>) {
  const { data, error } = await supabase
    .from('meals')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data as Meal;
}

export async function deleteMeal(id: string) {
  const { error } = await supabase
    .from('meals')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// ============ MEAL INGREDIENTS ============
export async function getMealIngredients(mealId: string) {
  const { data, error } = await supabase
    .from('meal_ingredients')
    .select('*')
    .eq('meal_id', mealId);
  
  if (error) throw error;
  return data as MealIngredient[];
}

export async function addMealIngredient(ingredient: Omit<MealIngredient, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('meal_ingredients')
    .insert([ingredient])
    .select()
    .single();
  
  if (error) throw error;
  return data as MealIngredient;
}

export async function updateMealIngredient(id: string, updates: Partial<Omit<MealIngredient, 'id' | 'created_at'>>) {
  const { data, error } = await supabase
    .from('meal_ingredients')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data as MealIngredient;
}

export async function deleteMealIngredient(id: string) {
  const { error } = await supabase
    .from('meal_ingredients')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// ============ CONSUMPTION LOGS ============
export async function getConsumptionLogs(userId: string, limit: number = 50) {
  const { data, error } = await supabase
    .from('consumption_logs')
    .select('*')
    .eq('user_id', userId)
    .order('consumed_at', { ascending: false })
    .limit(limit);
  
  if (error) throw error;
  return data as ConsumptionLog[];
}

export async function logConsumption(
  userId: string,
  mealId: string,
  servingsConsumed: number,
  consumedAt: string,
  notes?: string
) {
  // Add consumption log
  const { data: logData, error: logError } = await supabase
    .from('consumption_logs')
    .insert([{
      user_id: userId,
      meal_id: mealId,
      servings_consumed: servingsConsumed,
      consumed_at: consumedAt,
      notes: notes || null,
    }])
    .select()
    .single();

  if (logError) throw logError;

  // Get meal ingredients
  const ingredients = await getMealIngredients(mealId);

  // Deduct ingredients from inventory
  for (const ingredient of ingredients) {
    const quantityToDeduct = ingredient.quantity_needed * servingsConsumed;
    
    // Get current food item
    const { data: foodItem, error: fetchError } = await supabase
      .from('food_items')
      .select('quantity')
      .eq('id', ingredient.food_item_id)
      .single();

    if (fetchError) continue;

    // Update quantity
    const newQuantity = Math.max(0, (foodItem?.quantity || 0) - quantityToDeduct);
    await updateFoodItem(ingredient.food_item_id, { quantity: newQuantity });
  }

  return logData as ConsumptionLog;
}

// ============ SHOPPING LIST ============
export async function getShoppingList(userId: string) {
  const { data, error } = await supabase
    .from('shopping_list')
    .select('*')
    .eq('user_id', userId)
    .eq('purchased', false)
    .order('priority', { ascending: false })
    .order('created_at', { ascending: true });
  
  if (error) throw error;
  return data as ShoppingItem[];
}

export async function addToShoppingList(item: Omit<ShoppingItem, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('shopping_list')
    .insert([item])
    .select()
    .single();
  
  if (error) throw error;
  return data as ShoppingItem;
}

export async function markAsPurchased(shoppingItemId: string, foodItemId: string, quantity: number, unit: string) {
  // Add back to inventory or update existing item
  const { data: existing } = await supabase
    .from('food_items')
    .select('*')
    .eq('id', foodItemId)
    .single();

  if (existing) {
    // Update existing food item
    await updateFoodItem(foodItemId, {
      quantity: existing.quantity + quantity,
      purchase_date: new Date().toISOString(),
    });
  }

  // Mark shopping item as purchased
  const { error } = await supabase
    .from('shopping_list')
    .update({ purchased: true })
    .eq('id', shoppingItemId);

  if (error) throw error;
}

export async function removeFromShoppingList(id: string) {
  const { error } = await supabase
    .from('shopping_list')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// ============ TREATS / ATE OUT ============
export async function logAteOut(userId: string, consumedAt: string, notes?: string) {
  try {
    const { data, error } = await supabase
      .from('treats')
      .insert([{ user_id: userId, occurred_at: consumedAt, notes: notes || null }])
      .select()
      .single();
    if (error) throw error;
    return data;
  } catch (err) {
    console.warn('logAteOut: treats table may not exist, falling back to localStorage', err);
    // fallback: use localStorage via a REST call is not possible from server; return sentinel
    return null;
  }
}

export async function getTreatCount(userId: string) {
  try {
    const { data, error } = await supabase
      .from('treats')
      .select('id', { count: 'estimated' })
      .eq('user_id', userId);
    if (error) throw error;
    // If count metadata available, return it, else return length
    // Supabase returns data and count separately with .select, but here we keep it simple
    return Array.isArray(data) ? data.length : 0;
  } catch (err) {
    console.warn('getTreatCount: treats table may not exist, fallback to 0', err);
    return 0;
  }
}

// ============ EXPIRING ITEMS ============
export async function getExpiringItems(userId: string, daysAhead: number = 7) {
  const today = new Date();
  const futureDate = new Date(today.getTime() + daysAhead * 24 * 60 * 60 * 1000);

  const { data, error } = await supabase
    .from('food_items')
    .select('*')
    .eq('user_id', userId)
    .gt('quantity', 0)
    .gte('expiration_date', today.toISOString().split('T')[0])
    .lte('expiration_date', futureDate.toISOString().split('T')[0])
    .order('expiration_date', { ascending: true });
  
  if (error) throw error;
  return data as FoodItem[];
}
