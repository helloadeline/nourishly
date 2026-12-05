import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Flame,
  Leaf,
  ShoppingBasket,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  AppState,
  DayKey,
  IngredientCategory,
  MealSlot,
  QuickFoodLog,
  Recipe,
  UserProfile,
} from './types';
import { BUILTIN_RECIPES } from './data/recipes';
import { createDefaultState, storage } from './services/storage';
import {
  getMondayOfWeek,
  getTodayDayKey,
  scaleNutrition,
  shiftWeek,
} from './utils/nutrition';
import { buildConsolidatedGroceries, normalizeIngredientName } from './utils/groceries';
import { generateBalancedWeek } from './utils/planner';
import { DiscoverView } from './components/DiscoverView';
import { WeekPlannerView } from './components/WeekPlannerView';
import { CalorieTrackerView } from './components/CalorieTrackerView';
import { GroceryListView } from './components/GroceryListView';
import { GoalsView } from './components/GoalsView';

type TabId = 'discover' | 'planner' | 'tracker' | 'groceries' | 'goals';

export default function App() {
  const [state, setState] = useState<AppState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('discover');
  const [weekStart, setWeekStart] = useState<string>(() => getMondayOfWeek(new Date()));
  const [selectedDay, setSelectedDay] = useState<DayKey>(() => getTodayDayKey());

  // Load persisted state via StorageAdapter
  useEffect(() => {
    let active = true;
    storage.load().then((loaded) => {
      if (active && loaded) {
        setState(loaded);
      }
      if (active) setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist on changes once hydrated
  useEffect(() => {
    if (!hydrated) return;
    storage.save(state);
  }, [state, hydrated]);

  const allRecipes = useMemo(
    () => [...state.customRecipes, ...BUILTIN_RECIPES],
    [state.customRecipes]
  );

  const recipeMap = useMemo(() => {
    const map = new Map<string, Recipe>();
    for (const r of allRecipes) map.set(r.id, r);
    return map;
  }, [allRecipes]);

  const activeWeekMeals = state.weekPlans[weekStart]?.meals ?? [];

  const consolidatedGroceries = useMemo(
    () =>
      buildConsolidatedGroceries({
        weekStart,
        meals: activeWeekMeals,
        recipeMap,
        groceryChecked: state.groceryChecked,
        pantryItems: state.pantryItems,
      }),
    [weekStart, activeWeekMeals, recipeMap, state.groceryChecked, state.pantryItems]
  );

  const manualGroceries = state.manualGroceries[weekStart] ?? [];

  const remainingGroceryCount = useMemo(
    () =>
      consolidatedGroceries.filter((i) => !i.inPantry && !i.checked).length +
      manualGroceries.filter((m) => !m.checked).length,
    [consolidatedGroceries, manualGroceries]
  );

  // Today's eaten calories for sidebar widget & Discover budget recommendations
  const todayEatenCalories = useMemo(() => {
    const currentWeekKey = getMondayOfWeek(new Date());
    const todayKey = getTodayDayKey();
    const todayMeals = state.weekPlans[currentWeekKey]?.meals.filter(
      (m) => m.day === todayKey && m.eaten
    ) ?? [];
    const mealsCal = todayMeals.reduce((sum, m) => {
      const r = recipeMap.get(m.recipeId);
      return sum + (r ? scaleNutrition(r.nutritionPerServing, m.servings).calories : 0);
    }, 0);
    const quickCal = state.quickLogs
      .filter((q) => q.weekStart === currentWeekKey && q.day === todayKey)
      .reduce((sum, q) => sum + q.calories, 0);
    return mealsCal + quickCal;
  }, [state.weekPlans, state.quickLogs, recipeMap]);

  const todayRemainingCalories = Math.max(
    0,
    state.profile.dailyCalorieTarget - todayEatenCalories
  );

  // === Mutations ===
  const updateWeekMeals = (updater: (meals: AppState['weekPlans'][string]['meals']) => AppState['weekPlans'][string]['meals']) => {
    setState((prev) => {
      const existing = prev.weekPlans[weekStart]?.meals ?? [];
      return {
        ...prev,
        weekPlans: {
          ...prev.weekPlans,
          [weekStart]: {
            weekStart,
            meals: updater(existing),
          },
        },
      };
    });
  };

  const handleToggleFavorite = (recipeId: string) => {
    setState((prev) => ({
      ...prev,
      favoriteRecipeIds: prev.favoriteRecipeIds.includes(recipeId)
        ? prev.favoriteRecipeIds.filter((id) => id !== recipeId)
        : [...prev.favoriteRecipeIds, recipeId],
    }));
  };

  const handleAddToPlan = (
    recipeId: string,
    day: DayKey,
    slot: MealSlot,
    servings: number
  ) => {
    updateWeekMeals((meals) => [
      ...meals,
      {
        id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        recipeId,
        day,
        slot,
        servings,
        eaten: false,
      },
    ]);
  };

  const handleAddCustomRecipe = (recipe: Recipe) => {
    setState((prev) => ({
      ...prev,
      customRecipes: [recipe, ...prev.customRecipes],
    }));
  };

  const handleAutoFillWeek = (onlyFillEmpty: boolean) => {
    updateWeekMeals((existing) =>
      generateBalancedWeek({
        recipes: allRecipes,
        dailyCalorieTarget: state.profile.dailyCalorieTarget,
        dietaryPreferences: state.profile.dietaryPreferences,
        existingMeals: existing,
        onlyFillEmpty,
      })
    );
  };

  const handleClearWeek = () => {
    updateWeekMeals(() => []);
  };

  const handleUpdateServings = (mealId: string, servings: number) => {
    updateWeekMeals((meals) =>
      meals.map((m) => (m.id === mealId ? { ...m, servings } : m))
    );
  };

  const handleToggleEaten = (mealId: string) => {
    updateWeekMeals((meals) =>
      meals.map((m) => (m.id === mealId ? { ...m, eaten: !m.eaten } : m))
    );
  };

  const handleRemoveMeal = (mealId: string) => {
    updateWeekMeals((meals) => meals.filter((m) => m.id !== mealId));
  };

  const handleAddQuickLog = (log: Omit<QuickFoodLog, 'id'>) => {
    setState((prev) => ({
      ...prev,
      quickLogs: [
        ...prev.quickLogs,
        { ...log, id: `ql-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
      ],
    }));
  };

  const handleRemoveQuickLog = (id: string) => {
    setState((prev) => ({
      ...prev,
      quickLogs: prev.quickLogs.filter((q) => q.id !== id),
    }));
  };

  const handleToggleGroceryChecked = (key: string) => {
    const composite = `${weekStart}:${key}`;
    setState((prev) => ({
      ...prev,
      groceryChecked: {
        ...prev.groceryChecked,
        [composite]: !prev.groceryChecked[composite],
      },
    }));
  };

  const handleTogglePantry = (ingredientName: string) => {
    const norm = normalizeIngredientName(ingredientName);
    setState((prev) => ({
      ...prev,
      pantryItems: {
        ...prev.pantryItems,
        [norm]: !prev.pantryItems[norm],
      },
    }));
  };

  const handleAddManualGrocery = (
    name: string,
    quantityText: string,
    category: IngredientCategory
  ) => {
    setState((prev) => {
      const list = prev.manualGroceries[weekStart] ?? [];
      return {
        ...prev,
        manualGroceries: {
          ...prev.manualGroceries,
          [weekStart]: [
            ...list,
            {
              id: `mg-${Date.now()}`,
              name,
              quantityText,
              category,
              checked: false,
            },
          ],
        },
      };
    });
  };

  const handleToggleManualChecked = (id: string) => {
    setState((prev) => ({
      ...prev,
      manualGroceries: {
        ...prev.manualGroceries,
        [weekStart]: (prev.manualGroceries[weekStart] ?? []).map((m) =>
          m.id === id ? { ...m, checked: !m.checked } : m
        ),
      },
    }));
  };

  const handleRemoveManualGrocery = (id: string) => {
    setState((prev) => ({
      ...prev,
      manualGroceries: {
        ...prev.manualGroceries,
        [weekStart]: (prev.manualGroceries[weekStart] ?? []).filter((m) => m.id !== id),
      },
    }));
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setState((prev) => ({ ...prev, profile: next }));
  };

  const navItems: {
    id: TabId;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'discover', label: 'Meal Inspiration', shortLabel: 'Discover', icon: <Sparkles size={19} /> },
    { id: 'planner', label: 'Week Plan', shortLabel: 'Planner', icon: <CalendarDays size={19} /> },
    { id: 'tracker', label: 'Calorie Tracker', shortLabel: 'Tracker', icon: <Flame size={19} /> },
    {
      id: 'groceries',
      label: 'Grocery List',
      shortLabel: 'Groceries',
      icon: <ShoppingBasket size={19} />,
      badge: remainingGroceryCount > 0 ? remainingGroceryCount : undefined,
    },
    { id: 'goals', label: 'Health Goals', shortLabel: 'Goals', icon: <Target size={19} /> },
  ];

  const sidebarPct = Math.min(
    100,
    Math.round((todayEatenCalories / Math.max(1, state.profile.dailyCalorieTarget)) * 100)
  );

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar no-print">
        <div className="brand-block">
          <div className="brand-mark">
            <Leaf size={20} />
          </div>
          <div>
            <div className="brand-name">Nourishly</div>
            <div className="brand-sub">Plan · Track · Shop</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-summary" onClick={() => setActiveTab('tracker')}>
          <div className="ss-head">
            <span>Today’s Calories</span>
            <strong>{sidebarPct}%</strong>
          </div>
          <div className="ss-nums">
            <strong>{todayEatenCalories}</strong> / {state.profile.dailyCalorieTarget} kcal
          </div>
          <div className="day-progress-track">
            <div
              className={`day-progress-fill ${
                todayEatenCalories > state.profile.dailyCalorieTarget ? 'over' : 'ontarget'
              }`}
              style={{ width: `${sidebarPct}%` }}
            />
          </div>
          <div className="ss-foot">
            Goal: {state.profile.currentWeightKg} kg → {state.profile.targetWeightKg} kg
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="mobile-header no-print">
        <div className="brand-inline">
          <span className="brand-mark sm">
            <Leaf size={16} />
          </span>
          <span className="brand-name sm">Nourishly</span>
        </div>
        <button className="mobile-cal-pill" onClick={() => setActiveTab('tracker')}>
          <Flame size={14} />
          {todayEatenCalories} / {state.profile.dailyCalorieTarget} kcal
        </button>
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        {activeTab === 'discover' && (
          <DiscoverView
            recipes={allRecipes}
            favoriteIds={state.favoriteRecipeIds}
            dailyCalorieTarget={state.profile.dailyCalorieTarget}
            todayRemainingCalories={todayRemainingCalories}
            onToggleFavorite={handleToggleFavorite}
            onAddToPlan={handleAddToPlan}
            onAddCustomRecipe={handleAddCustomRecipe}
          />
        )}

        {activeTab === 'planner' && (
          <WeekPlannerView
            weekStart={weekStart}
            meals={activeWeekMeals}
            recipes={allRecipes}
            recipeMap={recipeMap}
            dailyCalorieTarget={state.profile.dailyCalorieTarget}
            onChangeWeek={(delta) => setWeekStart((w) => shiftWeek(w, delta))}
            onAutoFillWeek={handleAutoFillWeek}
            onClearWeek={handleClearWeek}
            onAddMeal={handleAddToPlan}
            onUpdateServings={handleUpdateServings}
            onToggleEaten={handleToggleEaten}
            onRemoveMeal={handleRemoveMeal}
            onGoToGroceries={() => setActiveTab('groceries')}
          />
        )}

        {activeTab === 'tracker' && (
          <CalorieTrackerView
            weekStart={weekStart}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            meals={activeWeekMeals}
            quickLogs={state.quickLogs}
            recipeMap={recipeMap}
            profile={state.profile}
            onToggleEaten={handleToggleEaten}
            onAddQuickLog={handleAddQuickLog}
            onRemoveQuickLog={handleRemoveQuickLog}
            onUpdateProfile={handleUpdateProfile}
            onGoToGoals={() => setActiveTab('goals')}
          />
        )}

        {activeTab === 'groceries' && (
          <GroceryListView
            weekStart={weekStart}
            items={consolidatedGroceries}
            manualItems={manualGroceries}
            plannedMealCount={activeWeekMeals.length}
            onToggleChecked={handleToggleGroceryChecked}
            onTogglePantry={handleTogglePantry}
            onAddManualItem={handleAddManualGrocery}
            onToggleManualChecked={handleToggleManualChecked}
            onRemoveManualItem={handleRemoveManualGrocery}
            onGoToPlanner={() => setActiveTab('planner')}
          />
        )}

        {activeTab === 'goals' && (
          <GoalsView
            profile={state.profile}
            fullState={state}
            onUpdateProfile={handleUpdateProfile}
            onImportState={(imported) => setState(imported)}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav no-print">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`mobile-nav-btn ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            <span className="mobile-icon-wrap">
              {item.icon}
              {item.badge !== undefined && <span className="mobile-badge">{item.badge}</span>}
            </span>
            <span>{item.shortLabel}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
