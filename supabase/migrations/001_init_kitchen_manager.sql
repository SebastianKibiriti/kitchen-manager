-- Kitchen Manager Database Schema
-- Complete setup with tables, indexes, and RLS policies

-- ============================================================================
-- TABLE 1: food_items
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.food_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR NOT NULL,
  category VARCHAR NOT NULL,
  quantity DECIMAL NOT NULL,
  unit VARCHAR NOT NULL,
  purchase_date DATE,
  expiration_date DATE,
  location VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_food_items_user_id ON public.food_items(user_id);
CREATE INDEX IF NOT EXISTS idx_food_items_expiration ON public.food_items(expiration_date);

-- Enable RLS on food_items
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for food_items
CREATE POLICY "Users can view their own food items"
  ON public.food_items
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own food items"
  ON public.food_items
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own food items"
  ON public.food_items
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own food items"
  ON public.food_items
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- TABLE 2: meals
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR NOT NULL,
  description TEXT,
  servings INT DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meals_user_id ON public.meals(user_id);

-- Enable RLS on meals
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for meals
CREATE POLICY "Users can view their own meals"
  ON public.meals
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own meals"
  ON public.meals
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own meals"
  ON public.meals
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own meals"
  ON public.meals
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- TABLE 3: meal_ingredients
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.meal_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id UUID NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE,
  food_item_id UUID NOT NULL REFERENCES public.food_items(id) ON DELETE CASCADE,
  quantity_needed DECIMAL NOT NULL,
  unit VARCHAR NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meal_ingredients_meal_id ON public.meal_ingredients(meal_id);
CREATE INDEX IF NOT EXISTS idx_meal_ingredients_food_item_id ON public.meal_ingredients(food_item_id);

-- Enable RLS on meal_ingredients
ALTER TABLE public.meal_ingredients ENABLE ROW LEVEL SECURITY;

-- RLS Policies for meal_ingredients (cross-table ownership check)
CREATE POLICY "Users can view ingredients for their meals"
  ON public.meal_ingredients
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE public.meals.id = public.meal_ingredients.meal_id
      AND public.meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert ingredients for their meals"
  ON public.meal_ingredients
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE public.meals.id = public.meal_ingredients.meal_id
      AND public.meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update ingredients for their meals"
  ON public.meal_ingredients
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE public.meals.id = public.meal_ingredients.meal_id
      AND public.meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete ingredients from their meals"
  ON public.meal_ingredients
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE public.meals.id = public.meal_ingredients.meal_id
      AND public.meals.user_id = auth.uid()
    )
  );

-- ============================================================================
-- TABLE 4: consumption_logs
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.consumption_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE,
  servings_consumed DECIMAL NOT NULL,
  consumed_at TIMESTAMP NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consumption_logs_user_id ON public.consumption_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_consumption_logs_meal_id ON public.consumption_logs(meal_id);
CREATE INDEX IF NOT EXISTS idx_consumption_logs_consumed_at ON public.consumption_logs(consumed_at);

-- Enable RLS on consumption_logs
ALTER TABLE public.consumption_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for consumption_logs
CREATE POLICY "Users can view their own consumption logs"
  ON public.consumption_logs
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own consumption logs"
  ON public.consumption_logs
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own consumption logs"
  ON public.consumption_logs
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own consumption logs"
  ON public.consumption_logs
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- TABLE 5: shopping_list
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.shopping_list (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_item_id UUID REFERENCES public.food_items(id) ON DELETE CASCADE,
  item_name VARCHAR NOT NULL,
  quantity_needed DECIMAL NOT NULL,
  unit VARCHAR,
  priority VARCHAR DEFAULT 'medium',
  purchased BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shopping_list_user_id ON public.shopping_list(user_id);
CREATE INDEX IF NOT EXISTS idx_shopping_list_priority ON public.shopping_list(priority);
CREATE INDEX IF NOT EXISTS idx_shopping_list_purchased ON public.shopping_list(purchased);

-- Enable RLS on shopping_list
ALTER TABLE public.shopping_list ENABLE ROW LEVEL SECURITY;

-- RLS Policies for shopping_list
CREATE POLICY "Users can view their own shopping list"
  ON public.shopping_list
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert into their own shopping list"
  ON public.shopping_list
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own shopping list"
  ON public.shopping_list
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete from their own shopping list"
  ON public.shopping_list
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================================
-- Schema created successfully!
-- ============================================================================
