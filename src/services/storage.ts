import { AppState, UserProfile } from '../types';
import { calculateRecommendedCalories, formatISODate, getMondayOfWeek } from '../utils/nutrition';

const STORAGE_KEY = 'nourishly_state_v2';
const LEGACY_KEY = 'nourish_week_state_v1';

/**
 * StorageAdapter abstraction so a cloud backend (e.g., Supabase, Firebase)
 * can replace LocalStorageAdapter without touching UI or business logic.
 */
export interface StorageAdapter {
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
  clear(): Promise<void>;
}

export class LocalStorageAdapter implements StorageAdapter {
  async load(): Promise<AppState | null> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as AppState;

      // Migrate user profile & custom recipes from v1 while refreshing starter meals to localized catalog
      const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as AppState;
        const fresh = createDefaultState();
        return {
          ...fresh,
          profile: legacy.profile ?? fresh.profile,
          customRecipes: legacy.customRecipes ?? [],
          quickLogs: legacy.quickLogs ?? [],
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  async save(state: AppState): Promise<void> {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Failed to persist state to localStorage:', err);
    }
  }

  async clear(): Promise<void> {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export const storage: StorageAdapter = new LocalStorageAdapter();

export function createDefaultState(): AppState {
  const today = formatISODate(new Date());
  const weekStart = getMondayOfWeek(new Date());

  const baseProfile: Omit<UserProfile, 'dailyCalorieTarget'> = {
    name: 'My Plan',
    sex: 'female',
    age: 30,
    heightCm: 165,
    currentWeightKg: 66,
    targetWeightKg: 60,
    activityLevel: 'moderate',
    goalType: 'lose_steady',
    useCustomCalories: false,
    macroSplit: { proteinPct: 30, carbsPct: 40, fatPct: 30 },
    dietaryPreferences: [],
    weightHistory: [
      { date: today, weightKg: 66.0 },
    ],
  };

  const { recommendedCalories } = calculateRecommendedCalories(baseProfile);

  return {
    profile: {
      ...baseProfile,
      dailyCalorieTarget: recommendedCalories,
    },
    customRecipes: [],
    favoriteRecipeIds: [
      'hainanese-chicken-rice-lean',
      'thunder-tea-rice-bowl',
      'steamed-ginger-soy-seabass',
    ],
    weekPlans: {
      [weekStart]: {
        weekStart,
        meals: [
          { id: 'seed-1', recipeId: 'sg-kaya-toast-eggs', day: 'mon', slot: 'breakfast', servings: 1, eaten: true },
          { id: 'seed-2', recipeId: 'hainanese-chicken-rice-lean', day: 'mon', slot: 'lunch', servings: 1, eaten: true },
          { id: 'seed-3', recipeId: 'steamed-ginger-soy-seabass', day: 'mon', slot: 'dinner', servings: 1, eaten: false },
          { id: 'seed-4', recipeId: 'chilled-tau-huay', day: 'mon', slot: 'snack', servings: 1, eaten: false },
          { id: 'seed-5', recipeId: 'milo-banana-protein-oats', day: 'tue', slot: 'breakfast', servings: 1, eaten: false },
          { id: 'seed-6', recipeId: 'thunder-tea-rice-bowl', day: 'tue', slot: 'lunch', servings: 1, eaten: false },
          { id: 'seed-7', recipeId: 'airfryer-sambal-salmon', day: 'tue', slot: 'dinner', servings: 1, eaten: false },
          { id: 'seed-8', recipeId: 'chicken-mushroom-congee', day: 'wed', slot: 'breakfast', servings: 1, eaten: false },
          { id: 'seed-9', recipeId: 'teochew-sliced-fish-soup', day: 'wed', slot: 'lunch', servings: 1, eaten: false },
          { id: 'seed-10', recipeId: 'pad-kra-pao-chicken', day: 'wed', slot: 'dinner', servings: 1, eaten: false },
        ],
      },
    },
    quickLogs: [],
    groceryChecked: {},
    pantryItems: {
      'light soy sauce': true,
      'sesame oil': true,
      'white pepper': true,
      'chili flakes': true,
    },
    manualGroceries: {},
  };
}
