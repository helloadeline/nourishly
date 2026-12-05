import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DayKey, MealSlot, PlannedMeal, Recipe } from '../types';
import {
  DAYS,
  formatWeekRange,
  getDateForDay,
  MEAL_SLOTS,
  scaleNutrition,
} from '../utils/nutrition';

interface WeekPlannerViewProps {
  weekStart: string;
  meals: PlannedMeal[];
  recipes: Recipe[];
  recipeMap: Map<string, Recipe>;
  dailyCalorieTarget: number;
  onChangeWeek: (delta: number) => void;
  onAutoFillWeek: (onlyFillEmpty: boolean) => void;
  onClearWeek: () => void;
  onAddMeal: (recipeId: string, day: DayKey, slot: MealSlot, servings: number) => void;
  onUpdateServings: (mealId: string, servings: number) => void;
  onToggleEaten: (mealId: string) => void;
  onRemoveMeal: (mealId: string) => void;
  onGoToGroceries: () => void;
}

export const WeekPlannerView: React.FC<WeekPlannerViewProps> = ({
  weekStart,
  meals,
  recipes,
  recipeMap,
  dailyCalorieTarget,
  onChangeWeek,
  onAutoFillWeek,
  onClearWeek,
  onAddMeal,
  onUpdateServings,
  onToggleEaten,
  onRemoveMeal,
  onGoToGroceries,
}) => {
  const [pickerTarget, setPickerTarget] = useState<{ day: DayKey; slot: MealSlot } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  const weeklyStats = useMemo(() => {
    let totalCal = 0;
    let totalProtein = 0;
    const daysPlanned = new Set<DayKey>();
    for (const m of meals) {
      const r = recipeMap.get(m.recipeId);
      if (!r) continue;
      const n = scaleNutrition(r.nutritionPerServing, m.servings);
      totalCal += n.calories;
      totalProtein += n.protein;
      daysPlanned.add(m.day);
    }
    const avgCal = daysPlanned.size > 0 ? Math.round(totalCal / daysPlanned.size) : 0;
    const avgProtein = daysPlanned.size > 0 ? Math.round(totalProtein / daysPlanned.size) : 0;
    return { totalCal, avgCal, avgProtein, daysCount: daysPlanned.size };
  }, [meals, recipeMap]);

  const pickerRecipes = useMemo(() => {
    if (!pickerTarget) return [];
    const q = pickerSearch.trim().toLowerCase();
    return recipes
      .filter((r) => {
        if (q) {
          return (
            r.title.toLowerCase().includes(q) ||
            r.cuisine.toLowerCase().includes(q) ||
            r.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        const aMatch = a.mealTypes.includes(pickerTarget.slot) ? 0 : 1;
        const bMatch = b.mealTypes.includes(pickerTarget.slot) ? 0 : 1;
        return aMatch - bMatch;
      });
  }, [recipes, pickerTarget, pickerSearch]);

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <p className="eyebrow">Weekly Schedule</p>
          <div className="week-nav-row">
            <h1 className="page-title">{formatWeekRange(weekStart)}</h1>
            <div className="week-arrows">
              <button
                className="icon-btn"
                onClick={() => onChangeWeek(-1)}
                aria-label="Previous week"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="icon-btn"
                onClick={() => onChangeWeek(1)}
                aria-label="Next week"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          <p className="page-subtitle">
            {weeklyStats.daysCount > 0
              ? `Avg ${weeklyStats.avgCal} kcal/day · ${weeklyStats.avgProtein}g protein/day across ${weeklyStats.daysCount} planned days (Target: ${dailyCalorieTarget} kcal)`
              : `Plan meals for the week ahead or auto-fill to match your ${dailyCalorieTarget} kcal goal.`}
          </p>
        </div>

        <div className="header-actions">
          <button
            className="btn btn-primary"
            onClick={() => onAutoFillWeek(meals.length > 0)}
            title="Automatically fills open slots to match your daily calorie target"
          >
            <Sparkles size={16} />
            {meals.length > 0 ? 'Fill Open Slots' : 'Auto-Fill Week'}
          </button>
          <button className="btn btn-secondary" onClick={onGoToGroceries}>
            <ShoppingBasket size={16} />
            Grocery List
          </button>
          {meals.length > 0 && (
            <button
              className="btn btn-ghost-danger"
              onClick={onClearWeek}
              title="Clear all meals this week"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* 7-Day Planner Grid */}
      <div className="week-grid">
        {DAYS.map((dayObj) => {
          const dayMeals = meals.filter((m) => m.day === dayObj.key);
          const dayCal = dayMeals.reduce((sum, m) => {
            const r = recipeMap.get(m.recipeId);
            return sum + (r ? Math.round(r.nutritionPerServing.calories * m.servings) : 0);
          }, 0);
          const dayProtein = dayMeals.reduce((sum, m) => {
            const r = recipeMap.get(m.recipeId);
            return sum + (r ? Math.round(r.nutritionPerServing.protein * m.servings) : 0);
          }, 0);

          const pct = Math.min(100, Math.round((dayCal / dailyCalorieTarget) * 100));
          const status =
            dayCal === 0
              ? 'empty'
              : dayCal > dailyCalorieTarget + 120
              ? 'over'
              : dayCal >= dailyCalorieTarget - 200
              ? 'ontarget'
              : 'under';

          return (
            <div key={dayObj.key} className="day-column">
              <div className="day-col-header">
                <div className="day-title-row">
                  <span className="day-name">{dayObj.short}</span>
                  <span className="day-date">{getDateForDay(weekStart, dayObj.key)}</span>
                </div>
                <div className="day-cal-summary">
                  <span className={`day-cal-num ${status}`}>{dayCal} kcal</span>
                  <span className="day-protein-num">{dayProtein}g P</span>
                </div>
                <div className="day-progress-track">
                  <div
                    className={`day-progress-fill ${status}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="day-slots">
                {MEAL_SLOTS.map((slotObj) => {
                  const slotMeals = dayMeals.filter((m) => m.slot === slotObj.key);
                  return (
                    <div key={slotObj.key} className="slot-group">
                      <div className="slot-header">
                        <span className="slot-label">{slotObj.label}</span>
                        <button
                          className="slot-add-btn"
                          onClick={() => {
                            setPickerTarget({ day: dayObj.key, slot: slotObj.key });
                            setPickerSearch('');
                          }}
                          aria-label={`Add ${slotObj.label} on ${dayObj.label}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      {slotMeals.length === 0 ? (
                        <button
                          className="empty-slot-btn"
                          onClick={() => {
                            setPickerTarget({ day: dayObj.key, slot: slotObj.key });
                            setPickerSearch('');
                          }}
                        >
                          + Add {slotObj.label.toLowerCase()}
                        </button>
                      ) : (
                        slotMeals.map((meal) => {
                          const r = recipeMap.get(meal.recipeId);
                          if (!r) return null;
                          const cals = Math.round(r.nutritionPerServing.calories * meal.servings);
                          return (
                            <div
                              key={meal.id}
                              className={`planned-meal-card ${meal.eaten ? 'eaten' : ''}`}
                            >
                              <div className="pm-top">
                                <button
                                  className="eaten-toggle"
                                  onClick={() => onToggleEaten(meal.id)}
                                  title={meal.eaten ? 'Logged as eaten' : 'Mark as eaten'}
                                >
                                  {meal.eaten ? (
                                    <CheckCircle2 size={16} className="eaten-icon" />
                                  ) : (
                                    <Circle size={16} />
                                  )}
                                </button>
                                <span className="pm-emoji">{r.emoji}</span>
                                <span className="pm-title">{r.title}</span>
                                <button
                                  className="pm-remove"
                                  onClick={() => onRemoveMeal(meal.id)}
                                  aria-label="Remove meal"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                              <div className="pm-bottom">
                                <span className="pm-cals">{cals} kcal</span>
                                <div className="serving-stepper">
                                  <button
                                    onClick={() =>
                                      onUpdateServings(
                                        meal.id,
                                        Math.max(0.5, meal.servings - 0.5)
                                      )
                                    }
                                    aria-label="Decrease servings"
                                  >
                                    −
                                  </button>
                                  <span>{meal.servings}×</span>
                                  <button
                                    onClick={() =>
                                      onUpdateServings(meal.id, meal.servings + 0.5)
                                    }
                                    aria-label="Increase servings"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Recipe Picker Modal */}
      {pickerTarget && (
        <div className="modal-backdrop" onClick={() => setPickerTarget(null)}>
          <div className="modal-sheet modal-compact" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setPickerTarget(null)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <div className="modal-content">
              <h2 className="modal-simple-title">
                Pick a {pickerTarget.slot} for{' '}
                {DAYS.find((d) => d.key === pickerTarget.day)?.label}
              </h2>

              <div className="search-input-wrap" style={{ marginBottom: '1rem' }}>
                <Search size={16} className="search-icon" />
                <input
                  autoFocus
                  placeholder="Filter recipes..."
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                />
              </div>

              <div className="picker-list">
                {pickerRecipes.map((r) => {
                  const isIdealSlot = r.mealTypes.includes(pickerTarget.slot);
                  return (
                    <button
                      key={r.id}
                      className="picker-item"
                      onClick={() => {
                        onAddMeal(r.id, pickerTarget.day, pickerTarget.slot, 1);
                        setPickerTarget(null);
                      }}
                    >
                      <span className="picker-emoji">{r.emoji}</span>
                      <div className="picker-info">
                        <div className="picker-title">
                          {r.title}
                          {isIdealSlot && <span className="ideal-dot">Recommended</span>}
                        </div>
                        <div className="picker-meta">
                          {r.nutritionPerServing.calories} kcal · P {r.nutritionPerServing.protein}g ·{' '}
                          {r.prepMinutes}m
                        </div>
                      </div>
                      <Plus size={16} className="picker-plus" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
