ALTER TABLE public.meal_plan ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public delete meal plan" ON public.meal_plan;
DROP POLICY IF EXISTS "Public insert meal plan" ON public.meal_plan;
DROP POLICY IF EXISTS "Public read meal plan" ON public.meal_plan;
DROP POLICY IF EXISTS "Public update meal plan" ON public.meal_plan;
REVOKE ALL PRIVILEGES ON TABLE public.meal_plan FROM PUBLIC, anon, authenticated;