import {
  ConsolidatedGroceryItem,
  IngredientCategory,
  PlannedMeal,
  Recipe,
} from '../types';
import { DAYS } from './nutrition';

export const CATEGORY_ORDER: IngredientCategory[] = [
  'Produce',
  'Protein & Meat',
  'Dairy & Eggs',
  'Pantry & Grains',
  'Spices & Oils',
  'Other',
];

function normalizeUnit(unit: string): string {
  const u = unit.trim().toLowerCase();
  if (u === 'grams' || u === 'gram') return 'g';
  if (u === 'kilogram' || u === 'kilograms') return 'kg';
  if (u === 'milliliters' || u === 'milliliter') return 'ml';
  if (u === 'tablespoon' || u === 'tablespoons') return 'tbsp';
  if (u === 'teaspoon' || u === 'teaspoons') return 'tsp';
  if (u === 'piece' || u === 'pieces' || u === 'whole') return 'pcs';
  if (u === 'cloves') return 'clove';
  if (u === 'slices') return 'slice';
  return u;
}

/**
 * Converts convertible units into a common base so duplicates combine cleanly.
 */
function toBaseUnit(amount: number, unit: string): { amount: number; unit: string } {
  const u = normalizeUnit(unit);
  if (u === 'kg') return { amount: amount * 1000, unit: 'g' };
  if (u === 'l') return { amount: amount * 1000, unit: 'ml' };
  if (u === 'tbsp') return { amount: amount * 3, unit: 'tsp' }; // combine tbsp & tsp cleanly
  return { amount, unit: u };
}

export function formatGroceryAmount(amount: number, unit: string): string {
  if (unit === 'g' && amount >= 1000) {
    const kg = amount / 1000;
    return `${formatNumber(kg)} kg`;
  }
  if (unit === 'ml' && amount >= 1000) {
    const liters = amount / 1000;
    return `${formatNumber(liters)} L`;
  }
  if (unit === 'tsp' && amount >= 3) {
    const tbsp = amount / 3;
    return `${formatNumber(tbsp)} tbsp`;
  }
  if (unit === 'pcs') {
    return `${formatNumber(amount)}`;
  }
  if (unit === 'clove') {
    return `${formatNumber(amount)} ${amount === 1 ? 'clove' : 'cloves'}`;
  }
  if (unit === 'slice') {
    return `${formatNumber(amount)} ${amount === 1 ? 'slice' : 'slices'}`;
  }
  return `${formatNumber(amount)} ${unit}`.trim();
}

function formatNumber(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.01) {
    return String(Math.round(rounded));
  }
  if (Math.abs(rounded - 0.25) < 0.02) return '¼';
  if (Math.abs(rounded - 0.5) < 0.02) return '½';
  if (Math.abs(rounded - 0.75) < 0.02) return '¾';
  return String(Math.round(rounded * 10) / 10);
}

export function normalizeIngredientName(name: string): string {
  return name.trim().toLowerCase();
}

export function buildConsolidatedGroceries(params: {
  weekStart: string;
  meals: PlannedMeal[];
  recipeMap: Map<string, Recipe>;
  groceryChecked: Record<string, boolean>;
  pantryItems: Record<string, boolean>;
}): ConsolidatedGroceryItem[] {
  const { weekStart, meals, recipeMap, groceryChecked, pantryItems } = params;

  const map = new Map<
    string,
    {
      name: string;
      amount: number;
      unit: string;
      category: IngredientCategory;
      sources: Set<string>;
    }
  >();

  for (const meal of meals) {
    const recipe = recipeMap.get(meal.recipeId);
    if (!recipe) continue;

    const dayLabel = DAYS.find((d) => d.key === meal.day)?.short ?? meal.day;
    const sourceLabel = `${dayLabel} · ${recipe.title}`;

    for (const ing of recipe.ingredients) {
      const scaledAmount = ing.amount * meal.servings;
      const base = toBaseUnit(scaledAmount, ing.unit);
      const normName = normalizeIngredientName(ing.name);
      const key = `${normName}__${base.unit}`;

      const existing = map.get(key);
      if (existing) {
        existing.amount += base.amount;
        existing.sources.add(sourceLabel);
      } else {
        map.set(key, {
          name: ing.name.trim(),
          amount: base.amount,
          unit: base.unit,
          category: ing.category,
          sources: new Set([sourceLabel]),
        });
      }
    }
  }

  const list: ConsolidatedGroceryItem[] = [];
  for (const [key, entry] of map.entries()) {
    const normName = normalizeIngredientName(entry.name);
    list.push({
      key,
      name: entry.name,
      amount: entry.amount,
      unit: entry.unit,
      displayAmount: formatGroceryAmount(entry.amount, entry.unit),
      category: entry.category,
      sources: Array.from(entry.sources),
      checked: Boolean(groceryChecked[`${weekStart}:${key}`]),
      inPantry: Boolean(pantryItems[normName]),
    });
  }

  return list.sort((a, b) => {
    const catDiff = CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category);
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name);
  });
}

export function formatGroceryListForClipboard(
  items: ConsolidatedGroceryItem[],
  weekLabel: string
): string {
  const toBuy = items.filter((i) => !i.inPantry);
  const grouped = new Map<IngredientCategory, ConsolidatedGroceryItem[]>();
  for (const item of toBuy) {
    const arr = grouped.get(item.category) ?? [];
    arr.push(item);
    grouped.set(item.category, arr);
  }

  const lines: string[] = [`🛒 Grocery List (${weekLabel})`, ''];
  for (const cat of CATEGORY_ORDER) {
    const arr = grouped.get(cat);
    if (!arr || arr.length === 0) continue;
    lines.push(`— ${cat} —`);
    for (const item of arr) {
      const mark = item.checked ? '[x]' : '[ ]';
      lines.push(`${mark} ${item.name} — ${item.displayAmount}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}
