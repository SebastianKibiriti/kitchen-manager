import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      food_items: {
        Row: {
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
        };
      };
      meals: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string;
          servings: number;
          created_at: string;
        };
      };
      meal_ingredients: {
        Row: {
          id: string;
          meal_id: string;
          food_item_id: string;
          quantity_needed: number;
          unit: string;
          created_at: string;
        };
      };
      consumption_logs: {
        Row: {
          id: string;
          user_id: string;
          meal_id: string;
          servings_consumed: number;
          consumed_at: string;
          notes?: string;
          created_at: string;
        };
      };
      shopping_list: {
        Row: {
          id: string;
          user_id: string;
          food_item_id: string;
          quantity_needed: number;
          priority: 'low' | 'medium' | 'high';
          purchased: boolean;
          created_at: string;
        };
      };
    };
  };
};
