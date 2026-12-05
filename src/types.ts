export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type IngredientCategory =
  | 'Produce'
  | 'Protein & Meat'
  | 'Dairy & Eggs'
  | 'Pantry & Grains'
  | 'Spices & Oils'
  | 'Other';

export interface Ingredient {
  name: string;
  amount: number;
  unit: string; // e.g., 'g', 'ml', 'tbsp', 'tsp', 'cup', 'pcs', 'clove', 'slice'
  category: IngredientCategory;
}

export interface Nutrition {
  calories: number;
  protein: number; // grams
  carbs: number;   // grams
  fat: number;     // grams
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  mealTypes: MealSlot[];
  cuisine: string;
  tags: string[];
  prepMinutes: number;
  servings: number; // base recipe servings
  nutritionPerServing: Nutrition;
  ingredients: Ingredient[]; // per 1 serving for clean scaling
  instructions: string[];
  accentColor: string;
  emoji: string;
  imageUrl?: string;
  isCustom?: boolean;
}

export interface PlannedMeal {
  id: string;
  recipeId: string;
  day: DayKey;
  slot: MealSlot;
  servings: number; // e.g. 1, 1.5, 2
  eaten: boolean;
}

export interface QuickFoodLog {
  id: string;
  weekStart: string; // YYYY-MM-DD (Monday of the week)
  day: DayKey;
  slot: MealSlot;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  photoDataUrl?: string;
  estimatedBy?: 'name' | 'photo' | 'manual';
}

export interface WeekPlan {
  weekStart: string; // YYYY-MM-DD (Monday)
  meals: PlannedMeal[];
}

export interface ManualGroceryItem {
  id: string;
  name: string;
  quantityText: string;
  category: IngredientCategory;
  checked: boolean;
}

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType = 'lose_fast' | 'lose_steady' | 'maintain' | 'gain_lean';
export type BiologicalSex = 'female' | 'male';

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface UserProfile {
  name: string;
  sex: BiologicalSex;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
  useCustomCalories: boolean;
  dailyCalorieTarget: number;
  macroSplit: {
    proteinPct: number;
    carbsPct: number;
    fatPct: number;
  };
  dietaryPreferences: string[];
  weightHistory: WeightEntry[];
  geminiApiKey?: string;
}

export interface AppState {
  profile: UserProfile;
  customRecipes: Recipe[];
  favoriteRecipeIds: string[];
  weekPlans: Record<string, WeekPlan>; // keyed by weekStart YYYY-MM-DD
  quickLogs: QuickFoodLog[];
  groceryChecked: Record<string, boolean>; // keyed by `${weekStart}:${normalizedKey}`
  pantryItems: Record<string, boolean>;    // keyed by normalized ingredient name
  manualGroceries: Record<string, ManualGroceryItem[]>; // keyed by weekStart
}

export interface ConsolidatedGroceryItem {
  key: string;
  name: string;
  amount: number;
  unit: string;
  displayAmount: string;
  category: IngredientCategory;
  sources: string[];
  checked: boolean;
  inPantry: boolean;
}
