# Supabase Setup Instructions for Kitchen Manager

## Step 1: Create a Supabase Project

1. Go to https://app.supabase.com
2. Sign in with: **skibiriti163@gmail.com**
3. Click "New Project"
4. Fill in details:
   - **Project Name:** kitchen-manager
   - **Database Password:** (Choose a strong password and save it)
   - **Region:** (Select closest to you)
5. Click "Create new project"
6. Wait for the project to initialize (2-3 minutes)

---

## Step 2: Get Your API Keys

Once the project is ready:

1. Go to Settings → API
2. Copy these values:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon (public)** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

3. Update your `.env.local` file with these values:
```
NEXT_PUBLIC_SUPABASE_URL=<your-project-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

---

## Step 3: Create Database Tables

Copy and paste each SQL query into the SQL Editor (Settings → SQL Editor → New Query):

### Table 1: food_items
```sql
CREATE TABLE IF NOT EXISTS food_items (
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

CREATE INDEX idx_food_items_user_id ON food_items(user_id);
```

### Table 2: meals
```sql
CREATE TABLE IF NOT EXISTS meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR NOT NULL,
  description TEXT,
  servings INT DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_meals_user_id ON meals(user_id);
```

### Table 3: meal_ingredients
```sql
CREATE TABLE IF NOT EXISTS meal_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  food_item_id UUID NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  quantity_needed DECIMAL NOT NULL,
  unit VARCHAR NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_meal_ingredients_meal_id ON meal_ingredients(meal_id);
CREATE INDEX idx_meal_ingredients_food_item_id ON meal_ingredients(food_item_id);
```

### Table 4: consumption_logs
```sql
CREATE TABLE IF NOT EXISTS consumption_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  servings_consumed DECIMAL NOT NULL,
  consumed_at TIMESTAMP NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_consumption_logs_user_id ON consumption_logs(user_id);
CREATE INDEX idx_consumption_logs_meal_id ON consumption_logs(meal_id);
```

### Table 5: shopping_list
```sql
CREATE TABLE IF NOT EXISTS shopping_list (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_item_id UUID REFERENCES food_items(id) ON DELETE CASCADE,
  item_name VARCHAR NOT NULL,
  quantity_needed DECIMAL NOT NULL,
  unit VARCHAR,
  priority VARCHAR DEFAULT 'medium',
  purchased BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_shopping_list_user_id ON shopping_list(user_id);
```

### Table 6: treats (ate out)
```sql
CREATE TABLE IF NOT EXISTS treats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  occurred_at TIMESTAMP NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_treats_user_id ON treats(user_id);
```

### RLS Policies for `treats`
Enable Row Level Security and create policies so users can only view/insert their own treats:

```sql
-- Enable RLS
ALTER TABLE treats ENABLE ROW LEVEL SECURITY;

-- Allow users to SELECT their own treats
CREATE POLICY "Users can view their own treats"
  ON treats
  FOR SELECT
  USING (auth.uid() = user_id);

-- Allow users to INSERT their own treats
CREATE POLICY "Users can insert their own treats"
  ON treats
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- (Optional) Allow users to DELETE their own treats
CREATE POLICY "Users can delete their own treats"
  ON treats
  FOR DELETE
  USING (auth.uid() = user_id);
```

Run the above SQL in the Supabase SQL editor (Project → SQL Editor → New Query) and execute.
```sql
CREATE TABLE IF NOT EXISTS shopping_list (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_item_id UUID REFERENCES food_items(id) ON DELETE CASCADE,
  item_name VARCHAR NOT NULL,
  quantity_needed DECIMAL NOT NULL,
  unit VARCHAR,
  priority VARCHAR DEFAULT 'medium',
  purchased BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_shopping_list_user_id ON shopping_list(user_id);
```

---

## Step 4: Enable Row Level Security (RLS)

For each table, go to **Settings → RLS** and enable it:

1. Click on the table name
2. Toggle "Enable RLS"
3. Click "Create policy" for each operation

### For food_items table:

**SELECT Policy:**
```sql
CREATE POLICY "Users can view their own food items"
  ON food_items
  FOR SELECT
  USING (auth.uid() = user_id);
```

**INSERT Policy:**
```sql
CREATE POLICY "Users can insert their own food items"
  ON food_items
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

**UPDATE Policy:**
```sql
CREATE POLICY "Users can update their own food items"
  ON food_items
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

**DELETE Policy:**
```sql
CREATE POLICY "Users can delete their own food items"
  ON food_items
  FOR DELETE
  USING (auth.uid() = user_id);
```

### For meals table:
(Same policies as food_items, but using `meals` table)

### For meal_ingredients table:
```sql
CREATE POLICY "Users can manage ingredients for their meals"
  ON meal_ingredients
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM meals
      WHERE meals.id = meal_ingredients.meal_id
      AND meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert ingredients for their meals"
  ON meal_ingredients
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM meals
      WHERE meals.id = meal_ingredients.meal_id
      AND meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update ingredients for their meals"
  ON meal_ingredients
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM meals
      WHERE meals.id = meal_ingredients.meal_id
      AND meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete ingredients from their meals"
  ON meal_ingredients
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM meals
      WHERE meals.id = meal_ingredients.meal_id
      AND meals.user_id = auth.uid()
    )
  );
```

### For consumption_logs table:
(Same as food_items, using consumption_logs table)

### For shopping_list table:
(Same as food_items, using shopping_list table)

---

## Step 5: Enable Email Authentication

1. Go to **Settings → Authentication**
2. Enable "Email" provider
3. Optional: Add other providers (Google, GitHub, etc.)

---

## Step 6: Update Environment Variables

Update your `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url-here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

---

## Step 7: Test the Setup

1. Restart your dev server:
```bash
cd /Users/apple/Documents/Dev\ Challenges/kitchen-manager
npm run dev
```

2. Visit http://localhost:3000
3. Try signing up with an account
4. Try adding a food item
5. Check Supabase to verify data was inserted

---

## Troubleshooting

**Tables not appearing:**
- Refresh the page
- Check for SQL errors in the SQL Editor

**RLS errors:**
- Make sure all policies are created
- Verify `auth.uid()` is working
- Check that user_id matches auth user

**Connection refused:**
- Double-check API keys in .env.local
- Make sure you're using the correct project
- Restart dev server after updating .env.local

**Columns missing:**
- Run the CREATE TABLE statements again
- Check the schema in the Data Editor

---

## Quick Summary

✅ Create Supabase project  
✅ Get API keys  
✅ Create 5 tables with SQL  
✅ Enable RLS on all tables  
✅ Create RLS policies  
✅ Update .env.local  
✅ Restart dev server  
✅ Test the app  

---

For help: https://supabase.io/docs

Last Updated: February 12, 2026
