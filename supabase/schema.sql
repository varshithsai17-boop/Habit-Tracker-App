-- ========================================
-- TRACKER APP - FULL DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- GLOBAL TAGS SYSTEM
-- ========================================
CREATE TABLE tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#5B5FEF',
  tracker_type TEXT, -- 'fitness'/'nofap'/'diet'/'gmat'/NULL (global)
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- WORKOUT TYPES (Fitness)
-- ========================================
CREATE TABLE workout_types (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  icon TEXT DEFAULT '🏋️',
  color TEXT DEFAULT '#5B5FEF',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- FITNESS LOG
-- ========================================
CREATE TABLE fitness_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  rest_day BOOLEAN DEFAULT false,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

CREATE TABLE fitness_entry_workouts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entry_id UUID REFERENCES fitness_entries(id) ON DELETE CASCADE NOT NULL,
  workout_type_id UUID REFERENCES workout_types(id) ON DELETE CASCADE NOT NULL,
  notes TEXT
);

CREATE TABLE fitness_entry_tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entry_id UUID REFERENCES fitness_entries(id) ON DELETE CASCADE NOT NULL,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE NOT NULL
);

-- ========================================
-- NO FAP LOG
-- ========================================
CREATE TABLE nofap_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  count INTEGER DEFAULT 0,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

CREATE TABLE nofap_entry_tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entry_id UUID REFERENCES nofap_entries(id) ON DELETE CASCADE NOT NULL,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE NOT NULL
);

-- ========================================
-- INGREDIENTS (Diet)
-- ========================================
CREATE TABLE ingredients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  protein DECIMAL(8,2) DEFAULT 0,
  carbs DECIMAL(8,2) DEFAULT 0,
  fat DECIMAL(8,2) DEFAULT 0,
  calories DECIMAL(8,2) DEFAULT 0,
  serving_unit TEXT DEFAULT 'g',
  serving_size DECIMAL(8,2) DEFAULT 100,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- MEAL TEMPLATES (Diet)
-- ========================================
CREATE TABLE meal_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE meal_template_ingredients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  meal_template_id UUID REFERENCES meal_templates(id) ON DELETE CASCADE NOT NULL,
  ingredient_id UUID REFERENCES ingredients(id) ON DELETE CASCADE NOT NULL,
  quantity DECIMAL(8,2) NOT NULL DEFAULT 1,
  unit TEXT DEFAULT 'serving'
);

-- ========================================
-- DAILY DIET LOG
-- ========================================
CREATE TABLE diet_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  water_ml INTEGER DEFAULT 0,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

CREATE TABLE diet_entry_meals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  diet_entry_id UUID REFERENCES diet_entries(id) ON DELETE CASCADE NOT NULL,
  meal_template_id UUID REFERENCES meal_templates(id) ON DELETE SET NULL,
  meal_name TEXT NOT NULL,
  meal_type TEXT DEFAULT 'other',
  is_custom BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE diet_entry_meal_ingredients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  diet_entry_meal_id UUID REFERENCES diet_entry_meals(id) ON DELETE CASCADE NOT NULL,
  ingredient_id UUID REFERENCES ingredients(id) ON DELETE SET NULL,
  ingredient_name TEXT NOT NULL,
  quantity DECIMAL(8,2) NOT NULL DEFAULT 1,
  unit TEXT DEFAULT 'serving',
  protein DECIMAL(8,2) DEFAULT 0,
  carbs DECIMAL(8,2) DEFAULT 0,
  fat DECIMAL(8,2) DEFAULT 0,
  calories DECIMAL(8,2) DEFAULT 0
);

CREATE TABLE diet_entry_tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entry_id UUID REFERENCES diet_entries(id) ON DELETE CASCADE NOT NULL,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE NOT NULL
);

-- ========================================
-- GMAT CATEGORIES
-- ========================================
CREATE TABLE gmat_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#FF9500',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- GMAT LOG
-- ========================================
CREATE TABLE gmat_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  hours_studied DECIMAL(4,2) DEFAULT 0,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

CREATE TABLE gmat_entry_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entry_id UUID REFERENCES gmat_entries(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES gmat_categories(id) ON DELETE CASCADE NOT NULL,
  hours DECIMAL(4,2) DEFAULT 0,
  notes TEXT
);

CREATE TABLE gmat_entry_tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entry_id UUID REFERENCES gmat_entries(id) ON DELETE CASCADE NOT NULL,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE NOT NULL
);

-- ========================================
-- GOALS SYSTEM
-- ========================================
CREATE TABLE goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  tracker_type TEXT NOT NULL, -- 'fitness'/'nofap'/'diet'/'gmat'/'overall'
  goal_period TEXT NOT NULL, -- 'weekly'/'monthly'/'yearly'/'custom'
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  metric_type TEXT NOT NULL, -- 'count'/'hours'/'streak'/'consistency'/'macro'/'water'
  metric_field TEXT,
  target_value DECIMAL(10,2) NOT NULL,
  current_value DECIMAL(10,2) DEFAULT 0,
  status TEXT DEFAULT 'active', -- 'active'/'completed'/'failed'/'expired'
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- POINTS SYSTEM
-- ========================================
CREATE TABLE points_rules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  rule_name TEXT NOT NULL,
  tracker_type TEXT,
  event_type TEXT NOT NULL,
  points INTEGER NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE points_ledger (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  tracker_type TEXT,
  event_type TEXT NOT NULL,
  points INTEGER NOT NULL,
  description TEXT,
  rule_id UUID REFERENCES points_rules(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- REMINDER SETTINGS
-- ========================================
CREATE TABLE reminder_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tracker_type TEXT NOT NULL,
  enabled BOOLEAN DEFAULT true,
  reminder_time TIME NOT NULL DEFAULT '20:00',
  followup_enabled BOOLEAN DEFAULT false,
  followup_delay_minutes INTEGER DEFAULT 60,
  cutoff_time TIME DEFAULT '23:00',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, tracker_type)
);

-- ========================================
-- AI ANALYSIS LOG
-- ========================================
CREATE TABLE ai_analyses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  tone TEXT DEFAULT 'normal',
  analysis_text TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- USER SETTINGS
-- ========================================
CREATE TABLE user_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  telegram_chat_id TEXT,
  brutal_mode_enabled BOOLEAN DEFAULT false,
  timezone TEXT DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- ROW LEVEL SECURITY POLICIES
-- ========================================
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE fitness_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE fitness_entry_workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE fitness_entry_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE nofap_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE nofap_entry_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_template_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_entry_meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_entry_meal_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_entry_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE gmat_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE gmat_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE gmat_entry_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE gmat_entry_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for all tables (user can only access their own data)
-- Using a function to generate for each table with user_id column
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'tags', 'workout_types', 'fitness_entries', 'nofap_entries',
    'ingredients', 'meal_templates', 'diet_entries',
    'gmat_categories', 'gmat_entries', 'goals', 'points_rules', 
    'points_ledger', 'reminder_settings', 'ai_analyses', 'user_settings'
  ])
  LOOP
    EXECUTE format('
      CREATE POLICY "Users can manage own %I" ON %I
        FOR ALL USING (auth.uid() = user_id)
        WITH CHECK (auth.uid() = user_id);
    ', tbl, tbl);
  END LOOP;
END $$;

-- Junction tables need policies based on parent entry ownership
CREATE POLICY "Users can manage own fitness_entry_workouts" ON fitness_entry_workouts
  FOR ALL USING (
    EXISTS (SELECT 1 FROM fitness_entries WHERE id = entry_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM fitness_entries WHERE id = entry_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage own fitness_entry_tags" ON fitness_entry_tags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM fitness_entries WHERE id = entry_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM fitness_entries WHERE id = entry_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage own nofap_entry_tags" ON nofap_entry_tags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM nofap_entries WHERE id = entry_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM nofap_entries WHERE id = entry_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage own meal_template_ingredients" ON meal_template_ingredients
  FOR ALL USING (
    EXISTS (SELECT 1 FROM meal_templates WHERE id = meal_template_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM meal_templates WHERE id = meal_template_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage own diet_entry_meals" ON diet_entry_meals
  FOR ALL USING (
    EXISTS (SELECT 1 FROM diet_entries WHERE id = diet_entry_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM diet_entries WHERE id = diet_entry_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage own diet_entry_meal_ingredients" ON diet_entry_meal_ingredients
  FOR ALL USING (
    EXISTS (SELECT 1 FROM diet_entry_meals dem 
      JOIN diet_entries de ON de.id = dem.diet_entry_id 
      WHERE dem.id = diet_entry_meal_id AND de.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM diet_entry_meals dem 
      JOIN diet_entries de ON de.id = dem.diet_entry_id 
      WHERE dem.id = diet_entry_meal_id AND de.user_id = auth.uid())
  );

CREATE POLICY "Users can manage own diet_entry_tags" ON diet_entry_tags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM diet_entries WHERE id = entry_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM diet_entries WHERE id = entry_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage own gmat_entry_categories" ON gmat_entry_categories
  FOR ALL USING (
    EXISTS (SELECT 1 FROM gmat_entries WHERE id = entry_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM gmat_entries WHERE id = entry_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage own gmat_entry_tags" ON gmat_entry_tags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM gmat_entries WHERE id = entry_id AND user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM gmat_entries WHERE id = entry_id AND user_id = auth.uid())
  );
