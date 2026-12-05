import { DayKey, MealSlot, PlannedMeal, Recipe } from '../types';
import { DAYS, MEAL_SLOTS } from './nutrition';

/**
 * Generates a balanced 7-day meal plan tailored to the user's daily calorie target
 * and optional dietary preferences, avoiding consecutive repeats.
 */
export function generateBalancedWeek(params: {
  recipes: Recipe[];
  dailyCalorieTarget: number;
  dietaryPreferences: string[];
  existingMeals?: PlannedMeal[];
  onlyFillEmpty?: boolean;
}): PlannedMeal[] {
  const { recipes, dailyCalorieTarget, dietaryPreferences, existingMeals = [], onlyFillEmpty = false } = params;

  // Filter recipes by dietary preferences if any match; fallback to all if too strict
  const filterByPrefs = (list: Recipe[]) => {
    if (dietaryPreferences.length === 0) return list;
    const matched = list.filter((r) =>
      dietaryPreferences.every((pref) => r.tags.includes(pref))
    );
    return matched.length >= 2 ? matched : list;
  };

  const result: PlannedMeal[] = onlyFillEmpty ? [...existingMeals] : [];
  const usedCounts = new Map<string, number>();
  const lastDayUsed = new Map<string, number>();

  for (const m of result) {
    usedCounts.set(m.recipeId, (usedCounts.get(m.recipeId) ?? 0) + 1);
  }

  DAYS.forEach((dayObj, dayIndex) => {
    const dayKey: DayKey = dayObj.key;
    let dayCalories = result
      .filter((m) => m.day === dayKey)
      .reduce((sum, m) => {
        const rec = recipes.find((r) => r.id === m.recipeId);
        return sum + (rec ? rec.nutritionPerServing.calories * m.servings : 0);
      }, 0);

    for (const slotObj of MEAL_SLOTS) {
      const slot: MealSlot = slotObj.key;
      const alreadyHasSlot = result.some((m) => m.day === dayKey && m.slot === slot);
      if (alreadyHasSlot) continue;

      const slotTarget = Math.round(dailyCalorieTarget * slotObj.targetPct);
      const candidates = filterByPrefs(
        recipes.filter((r) => r.mealTypes.includes(slot))
      );
      if (candidates.length === 0) continue;

      // Score candidates by calorie proximity + variety bonus + slight randomness
      const scored = candidates.map((r) => {
        const calDiff = Math.abs(r.nutritionPerServing.calories - slotTarget);
        const countPenalty = (usedCounts.get(r.id) ?? 0) * 140;
        const recentPenalty = lastDayUsed.get(r.id) === dayIndex - 1 ? 350 : 0;
        const jitter = Math.random() * 75;
        return {
          recipe: r,
          score: calDiff + countPenalty + recentPenalty + jitter,
        };
      });

      scored.sort((a, b) => a.score - b.score);
      const chosen = scored[0].recipe;

      // Pick a clean serving multiplier (1 or 1.5) if user has a higher calorie target
      let servings = 1;
      if (
        dailyCalorieTarget >= 2200 &&
        slot !== 'snack' &&
        chosen.nutritionPerServing.calories * 1.5 <= slotTarget + 130
      ) {
        servings = 1.5;
      }

      // Skip snack if day is already over target
      if (slot === 'snack' && dayCalories >= dailyCalorieTarget - 60) {
        continue;
      }

      result.push({
        id: `auto-${dayKey}-${slot}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        recipeId: chosen.id,
        day: dayKey,
        slot,
        servings,
        eaten: false,
      });

      dayCalories += chosen.nutritionPerServing.calories * servings;
      usedCounts.set(chosen.id, (usedCounts.get(chosen.id) ?? 0) + 1);
      lastDayUsed.set(chosen.id, dayIndex);
    }
  });

  return result;
}
