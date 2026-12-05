import { ActivityLevel, BiologicalSex, DayKey, GoalType, MealSlot, Nutrition, UserProfile } from '../types';

export const DAYS: { key: DayKey; short: string; label: string }[] = [
  { key: 'mon', short: 'Mon', label: 'Monday' },
  { key: 'tue', short: 'Tue', label: 'Tuesday' },
  { key: 'wed', short: 'Wed', label: 'Wednesday' },
  { key: 'thu', short: 'Thu', label: 'Thursday' },
  { key: 'fri', short: 'Fri', label: 'Friday' },
  { key: 'sat', short: 'Sat', label: 'Saturday' },
  { key: 'sun', short: 'Sun', label: 'Sunday' },
];

export const MEAL_SLOTS: { key: MealSlot; label: string; targetPct: number }[] = [
  { key: 'breakfast', label: 'Breakfast', targetPct: 0.24 },
  { key: 'lunch', label: 'Lunch', targetPct: 0.30 },
  { key: 'dinner', label: 'Dinner', targetPct: 0.34 },
  { key: 'snack', label: 'Snack', targetPct: 0.12 },
];

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, { label: string; desc: string; factor: number }> = {
  sedentary: { label: 'Sedentary', desc: 'Desk job, little exercise', factor: 1.2 },
  light: { label: 'Lightly Active', desc: 'Light exercise 1–3 days/wk', factor: 1.375 },
  moderate: { label: 'Moderately Active', desc: 'Moderate workouts 3–5 days/wk', factor: 1.55 },
  active: { label: 'Very Active', desc: 'Hard exercise 6–7 days/wk', factor: 1.725 },
  very_active: { label: 'Athlete', desc: 'Physical job or 2x/day training', factor: 1.9 },
};

export const GOAL_ADJUSTMENTS: Record<GoalType, { label: string; deltaKcal: number; paceText: string }> = {
  lose_fast: { label: 'Lose Weight (Faster)', deltaKcal: -550, paceText: '~0.5 kg / week' },
  lose_steady: { label: 'Lose Weight (Steady)', deltaKcal: -350, paceText: '~0.3 kg / week' },
  maintain: { label: 'Maintain Weight', deltaKcal: 0, paceText: 'Steady weight & energy' },
  gain_lean: { label: 'Build Lean Muscle', deltaKcal: 250, paceText: '~0.2 kg / week' },
};

/**
 * Mifflin-St Jeor equation for BMR & TDEE.
 */
export function calculateRecommendedCalories(params: {
  sex: BiologicalSex;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
}): { bmr: number; tdee: number; recommendedCalories: number } {
  const { sex, age, heightCm, currentWeightKg, activityLevel, goalType } = params;
  const base = 10 * currentWeightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(sex === 'male' ? base + 5 : base - 161);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel].factor);
  const adjusted = tdee + GOAL_ADJUSTMENTS[goalType].deltaKcal;
  // Safe minimum floor
  const floor = sex === 'male' ? 1500 : 1200;
  const recommendedCalories = Math.max(floor, Math.round(adjusted / 10) * 10);
  return { bmr, tdee, recommendedCalories };
}

export function getMacroTargetsGrams(profile: UserProfile): { protein: number; carbs: number; fat: number } {
  const cal = profile.dailyCalorieTarget;
  return {
    protein: Math.round((cal * (profile.macroSplit.proteinPct / 100)) / 4),
    carbs: Math.round((cal * (profile.macroSplit.carbsPct / 100)) / 4),
    fat: Math.round((cal * (profile.macroSplit.fatPct / 100)) / 9),
  };
}

export function scaleNutrition(n: Nutrition, servings: number): Nutrition {
  return {
    calories: Math.round(n.calories * servings),
    protein: Math.round(n.protein * servings),
    carbs: Math.round(n.carbs * servings),
    fat: Math.round(n.fat * servings),
  };
}

export function sumNutrition(items: Nutrition[]): Nutrition {
  return items.reduce(
    (acc, n) => ({
      calories: acc.calories + n.calories,
      protein: acc.protein + n.protein,
      carbs: acc.carbs + n.carbs,
      fat: acc.fat + n.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

/**
 * Returns YYYY-MM-DD for the Monday of the week containing `date`.
 */
export function getMondayOfWeek(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun, 1=Mon...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatISODate(d);
}

export function shiftWeek(weekStart: string, deltaWeeks: number): string {
  const [y, m, d] = weekStart.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaWeeks * 7);
  return formatISODate(dt);
}

export function formatISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayDayKey(): DayKey {
  const jsDay = new Date().getDay(); // 0=Sun, 1=Mon...
  const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay];
}

export function formatWeekRange(weekStart: string): string {
  const [y, m, d] = weekStart.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const end = new Date(y, m - 1, d + 6);
  const fmt = (dt: Date) =>
    dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export function getDateForDay(weekStart: string, day: DayKey): string {
  const idx = DAYS.findIndex((d) => d.key === day);
  const [y, m, d] = weekStart.split('-').map(Number);
  const dt = new Date(y, m - 1, d + idx);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
