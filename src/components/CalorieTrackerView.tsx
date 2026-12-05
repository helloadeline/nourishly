import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Circle,
  Plus,
  Sparkles,
  Trash2,
  TrendingDown,
  Flame,
  Calendar,
  X,
  KeyRound,
  Loader2,
} from 'lucide-react';
import {
  DayKey,
  MealSlot,
  PlannedMeal,
  QuickFoodLog,
  Recipe,
  UserProfile,
} from '../types';
import {
  DAYS,
  formatWeekRange,
  getMacroTargetsGrams,
  MEAL_SLOTS,
  scaleNutrition,
  sumNutrition,
} from '../utils/nutrition';
import {
  analyzeFoodPhotoWithGemini,
  compressImageFile,
  estimateNutritionFromName,
  searchFoodSuggestions,
} from '../utils/foodEstimator';

interface CalorieTrackerViewProps {
  weekStart: string;
  selectedDay: DayKey;
  onSelectDay: (day: DayKey) => void;
  meals: PlannedMeal[];
  quickLogs: QuickFoodLog[];
  recipeMap: Map<string, Recipe>;
  profile: UserProfile;
  onToggleEaten: (mealId: string) => void;
  onAddQuickLog: (log: Omit<QuickFoodLog, 'id'>) => void;
  onRemoveQuickLog: (id: string) => void;
  onUpdateProfile: (next: UserProfile) => void;
  onGoToGoals: () => void;
}

export const CalorieTrackerView: React.FC<CalorieTrackerViewProps> = ({
  weekStart,
  selectedDay,
  onSelectDay,
  meals,
  quickLogs,
  recipeMap,
  profile,
  onToggleEaten,
  onAddQuickLog,
  onRemoveQuickLog,
  onUpdateProfile,
  onGoToGoals,
}) => {
  const [foodName, setFoodName] = useState('');
  const [foodCalories, setFoodCalories] = useState('');
  const [foodProtein, setFoodProtein] = useState('');
  const [foodCarbs, setFoodCarbs] = useState('');
  const [foodFat, setFoodFat] = useState('');
  const [foodSlot, setFoodSlot] = useState<MealSlot>('lunch');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [estimatedBy, setEstimatedBy] = useState<'name' | 'photo' | 'manual'>('manual');
  const [estimateNote, setEstimateNote] = useState<string | null>(null);
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);
  const [showApiKeyBox, setShowApiKeyBox] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(profile.geminiApiKey ?? '');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const suggestions = useMemo(() => searchFoodSuggestions(foodName, 4), [foodName]);

  const macroTargets = useMemo(() => getMacroTargetsGrams(profile), [profile]);

  const dayMeals = useMemo(
    () => meals.filter((m) => m.day === selectedDay),
    [meals, selectedDay]
  );

  const dayQuickLogs = useMemo(
    () => quickLogs.filter((q) => q.weekStart === weekStart && q.day === selectedDay),
    [quickLogs, weekStart, selectedDay]
  );

  const eatenNutrition = useMemo(() => {
    const mealNutr = dayMeals
      .filter((m) => m.eaten)
      .map((m) => {
        const r = recipeMap.get(m.recipeId);
        return r
          ? scaleNutrition(r.nutritionPerServing, m.servings)
          : { calories: 0, protein: 0, carbs: 0, fat: 0 };
      });
    const quickNutr = dayQuickLogs.map((q) => ({
      calories: q.calories,
      protein: q.protein,
      carbs: q.carbs,
      fat: q.fat,
    }));
    return sumNutrition([...mealNutr, ...quickNutr]);
  }, [dayMeals, dayQuickLogs, recipeMap]);

  const plannedTotalCalories = useMemo(() => {
    const plannedMealsCal = dayMeals.reduce((sum, m) => {
      const r = recipeMap.get(m.recipeId);
      return sum + (r ? Math.round(r.nutritionPerServing.calories * m.servings) : 0);
    }, 0);
    const quickCal = dayQuickLogs.reduce((sum, q) => sum + q.calories, 0);
    return plannedMealsCal + quickCal;
  }, [dayMeals, dayQuickLogs, recipeMap]);

  const weekSeries = useMemo(() => {
    return DAYS.map((d) => {
      const dm = meals.filter((m) => m.day === d.key);
      const dq = quickLogs.filter((q) => q.weekStart === weekStart && q.day === d.key);
      const eaten =
        dm
          .filter((m) => m.eaten)
          .reduce((s, m) => {
            const r = recipeMap.get(m.recipeId);
            return s + (r ? Math.round(r.nutritionPerServing.calories * m.servings) : 0);
          }, 0) + dq.reduce((s, q) => s + q.calories, 0);

      const planned =
        dm.reduce((s, m) => {
          const r = recipeMap.get(m.recipeId);
          return s + (r ? Math.round(r.nutritionPerServing.calories * m.servings) : 0);
        }, 0) + dq.reduce((s, q) => s + q.calories, 0);

      return { day: d.key, label: d.short, eaten, planned };
    });
  }, [meals, quickLogs, weekStart, recipeMap]);

  const target = profile.dailyCalorieTarget;
  const remaining = target - eatenNutrition.calories;
  const pct = Math.min(100, Math.round((eatenNutrition.calories / target) * 100));
  const isOver = eatenNutrition.calories > target;

  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const handleEstimateFromName = (overrideName?: string) => {
    const query = (overrideName ?? foodName).trim();
    if (!query) return;
    const est = estimateNutritionFromName(query);
    if (overrideName) setFoodName(overrideName);
    setFoodCalories(String(est.nutrition.calories));
    setFoodProtein(String(est.nutrition.protein));
    setFoodCarbs(String(est.nutrition.carbs));
    setFoodFat(String(est.nutrition.fat));
    setEstimatedBy(photoDataUrl ? 'photo' : 'name');
    setEstimateNote(
      `${est.note} (${est.confidence === 'high' ? 'Local SG reference' : est.confidence === 'medium' ? 'Close match' : 'Rough estimate — feel free to adjust'})`
    );
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed);

      // If user configured a Gemini API key, run real AI vision estimation!
      if (profile.geminiApiKey?.trim()) {
        setIsAnalyzingPhoto(true);
        setEstimateNote('Analyzing your food photo with Gemini Vision...');
        try {
          const aiRes = await analyzeFoodPhotoWithGemini(
            compressed,
            profile.geminiApiKey.trim()
          );
          setFoodName(aiRes.name);
          setFoodCalories(String(aiRes.nutrition.calories));
          setFoodProtein(String(aiRes.nutrition.protein));
          setFoodCarbs(String(aiRes.nutrition.carbs));
          setFoodFat(String(aiRes.nutrition.fat));
          setEstimatedBy('photo');
          setEstimateNote(`AI Photo Estimate: ${aiRes.note}`);
        } catch (err) {
          setEstimateNote(
            'Photo saved! AI scan failed (check API key) — type the dish name below and tap Estimate.'
          );
        } finally {
          setIsAnalyzingPhoto(false);
        }
      } else {
        setEstimateNote(
          'Photo attached! Type what you ate below (e.g. "Chicken rice less rice") and tap Estimate — or connect a Gemini API key for automatic photo recognition.'
        );
      }
    } catch {
      setEstimateNote('Could not read that image. Try another photo.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveApiKey = () => {
    onUpdateProfile({
      ...profile,
      geminiApiKey: apiKeyDraft.trim() || undefined,
    });
    setShowApiKeyBox(false);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim()) return;

    // Auto-estimate if user hit Enter without filling calories yet!
    let cals = Number(foodCalories);
    let prot = Number(foodProtein);
    let carbs = Number(foodCarbs);
    let fat = Number(foodFat);
    let source = estimatedBy;

    if (!foodCalories) {
      const est = estimateNutritionFromName(foodName);
      cals = est.nutrition.calories;
      prot = est.nutrition.protein;
      carbs = est.nutrition.carbs;
      fat = est.nutrition.fat;
      source = photoDataUrl ? 'photo' : 'name';
    }

    onAddQuickLog({
      weekStart,
      day: selectedDay,
      slot: foodSlot,
      name: foodName.trim(),
      calories: cals || 0,
      protein: prot || 0,
      carbs: carbs || 0,
      fat: fat || 0,
      photoDataUrl: photoDataUrl ?? undefined,
      estimatedBy: source,
    });

    setFoodName('');
    setFoodCalories('');
    setFoodProtein('');
    setFoodCarbs('');
    setFoodFat('');
    setPhotoDataUrl(null);
    setEstimateNote(null);
    setEstimatedBy('manual');
  };

  const chartMax = Math.max(
    target * 1.2,
    ...weekSeries.map((s) => Math.max(s.eaten, s.planned, 1))
  );

  const weightDelta = +(profile.currentWeightKg - profile.targetWeightKg).toFixed(1);

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <p className="eyebrow">Calorie & Macro Tracker</p>
          <h1 className="page-title">Daily Nutrition Log</h1>
          <p className="page-subtitle">
            Week of {formatWeekRange(weekStart)} · Check off planned meals, or log off-plan food by photo or name.
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={onGoToGoals}>
            <TrendingDown size={16} />
            Goal: {profile.currentWeightKg} kg → {profile.targetWeightKg} kg
            {weightDelta > 0 ? ` (−${weightDelta} kg)` : ''}
          </button>
        </div>
      </div>

      {/* Day Switcher */}
      <div className="day-pill-bar">
        {DAYS.map((d) => {
          const stat = weekSeries.find((s) => s.day === d.key);
          return (
            <button
              key={d.key}
              className={`day-pill ${selectedDay === d.key ? 'active' : ''}`}
              onClick={() => onSelectDay(d.key)}
            >
              <span className="day-pill-name">{d.short}</span>
              <span className="day-pill-kcal">{stat?.eaten ?? 0} kcal</span>
            </button>
          );
        })}
      </div>

      {/* Top Dashboard Grid */}
      <div className="tracker-grid">
        {/* Calorie Ring Card */}
        <div className="card ring-card">
          <div className="ring-visual">
            <svg width="164" height="164" viewBox="0 0 164 164">
              <circle
                cx="82"
                cy="82"
                r={radius}
                fill="none"
                stroke="#EFEAE2"
                strokeWidth="14"
              />
              <circle
                cx="82"
                cy="82"
                r={radius}
                fill="none"
                stroke={isOver ? '#D4653E' : '#2D5A3D'}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 82 82)"
                style={{ transition: 'stroke-dashoffset 0.45s ease' }}
              />
            </svg>
            <div className="ring-center">
              <span className="ring-big">{eatenNutrition.calories}</span>
              <span className="ring-sub">of {target} kcal</span>
            </div>
          </div>

          <div className="ring-stats">
            <div className="ring-stat-row">
              <span>{remaining >= 0 ? 'Remaining' : 'Over target'}</span>
              <strong className={remaining < 0 ? 'text-warn' : 'text-sage'}>
                {Math.abs(remaining)} kcal
              </strong>
            </div>
            <div className="ring-stat-row">
              <span>Planned for day</span>
              <strong>{plannedTotalCalories} kcal</strong>
            </div>
          </div>
        </div>

        {/* Macros Card */}
        <div className="card macros-card">
          <h3 className="card-title">Macronutrients</h3>
          <div className="macro-bars">
            <MacroBar
              label="Protein"
              current={eatenNutrition.protein}
              target={macroTargets.protein}
              color="#3A6EA5"
            />
            <MacroBar
              label="Carbs"
              current={eatenNutrition.carbs}
              target={macroTargets.carbs}
              color="#E09F3E"
            />
            <MacroBar
              label="Fat"
              current={eatenNutrition.fat}
              target={macroTargets.fat}
              color="#9E4770"
            />
          </div>
          <p className="macro-footnote">
            Split: {profile.macroSplit.proteinPct}% P · {profile.macroSplit.carbsPct}% C ·{' '}
            {profile.macroSplit.fatPct}% F (customize in Health Goals)
          </p>
        </div>

        {/* 7-Day Trend Card */}
        <div className="card trend-card">
          <div className="card-head-row">
            <h3 className="card-title">Weekly Calorie Trend</h3>
            <div className="chart-legend">
              <span>
                <i className="dot-eaten" /> Eaten
              </span>
              <span>
                <i className="dot-planned" /> Planned
              </span>
            </div>
          </div>

          <div className="bar-chart-wrap">
            <div
              className="target-line"
              style={{ bottom: `${Math.min(95, (target / chartMax) * 100)}%` }}
            >
              <span>Target {target}</span>
            </div>
            <div className="bar-chart-cols">
              {weekSeries.map((s) => {
                const plannedH = Math.round((s.planned / chartMax) * 100);
                const eatenH = Math.round((s.eaten / chartMax) * 100);
                const isSelected = s.day === selectedDay;
                return (
                  <button
                    key={s.day}
                    className={`bar-col ${isSelected ? 'selected' : ''}`}
                    onClick={() => onSelectDay(s.day)}
                    title={`${s.label}: ${s.eaten} eaten / ${s.planned} planned`}
                  >
                    <div className="bar-track">
                      <div className="bar-planned" style={{ height: `${plannedH}%` }} />
                      <div
                        className={`bar-eaten ${s.eaten > target ? 'over' : ''}`}
                        style={{ height: `${eatenH}%` }}
                      />
                    </div>
                    <span className="bar-lbl">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Two Columns: Planned Meals Checklist + Smart Off-Plan Logger */}
      <div className="tracker-bottom-grid">
        <div className="card">
          <div className="card-head-row">
            <h3 className="card-title">
              <Calendar size={17} /> Planned Meals ({DAYS.find((d) => d.key === selectedDay)?.label})
            </h3>
            <span className="muted-sm">Tap if eaten · Leave unticked if skipped</span>
          </div>

          {dayMeals.length === 0 ? (
            <div className="empty-inline">
              No planned meals for this day yet. Add recipes in the Week Plan tab!
            </div>
          ) : (
            <div className="check-meal-list">
              {dayMeals.map((meal) => {
                const r = recipeMap.get(meal.recipeId);
                if (!r) return null;
                const n = scaleNutrition(r.nutritionPerServing, meal.servings);
                return (
                  <button
                    key={meal.id}
                    className={`check-meal-row ${meal.eaten ? 'eaten' : ''}`}
                    onClick={() => onToggleEaten(meal.id)}
                  >
                    <span className="check-icon">
                      {meal.eaten ? (
                        <CheckCircle2 size={20} className="eaten-icon" />
                      ) : (
                        <Circle size={20} />
                      )}
                    </span>
                    <span className="check-emoji">{r.emoji}</span>
                    <div className="check-info">
                      <div className="check-title">{r.title}</div>
                      <div className="check-meta">
                        <span className="slot-tag">{meal.slot}</span> · {meal.servings}× · P{' '}
                        {n.protein}g · C {n.carbs}g · F {n.fat}g
                      </div>
                    </div>
                    <div className="check-cals">
                      <Flame size={14} /> {n.calories}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Smart Off-Plan Food Logger (Photo + Name Estimator) */}
        <div className="card">
          <div className="card-head-row">
            <h3 className="card-title">Ate Something Else?</h3>
            <button
              type="button"
              className="btn-link-muted"
              onClick={() => setShowApiKeyBox((v) => !v)}
              title="Optional: Add a Gemini API key for automatic AI food photo recognition"
            >
              <KeyRound size={13} />
              {profile.geminiApiKey ? 'AI Photo On' : 'AI Photo Setup'}
            </button>
          </div>
          <p className="muted-sm" style={{ marginBottom: '0.85rem' }}>
            Snap a photo or type any dish (e.g. <em>“Chicken rice less rice”</em>,{' '}
            <em>“Kopi C kosong”</em>, <em>“Yong tau foo soup”</em>) to auto-estimate calories.
          </p>

          {showApiKeyBox && (
            <div className="api-key-box">
              <p>
                <strong>Optional Gemini Vision Key:</strong> Paste a Google AI Studio key to
                auto-identify dishes from photos (stored only in your browser). Without a key, photo
                logging still saves your photo and estimates from the dish name.
              </p>
              <div className="api-key-row">
                <input
                  type="password"
                  placeholder="AIza..."
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                />
                <button type="button" className="btn btn-primary" onClick={handleSaveApiKey}>
                  Save
                </button>
              </div>
            </div>
          )}

          {/* Photo Capture Bar */}
          <div className="photo-log-bar">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelected}
              style={{ display: 'none' }}
            />
            {photoDataUrl ? (
              <div className="photo-preview-wrap">
                <img src={photoDataUrl} alt="Meal preview" className="photo-preview-img" />
                <button
                  type="button"
                  className="photo-remove-btn"
                  onClick={() => setPhotoDataUrl(null)}
                  aria-label="Remove photo"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="photo-upload-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={17} />
                <span>Take / Upload Food Photo</span>
              </button>
            )}
          </div>

          <form onSubmit={handleQuickAdd} className="quick-log-form">
            <div className="ql-name-estimate-row">
              <input
                required
                placeholder="Type dish name (e.g. Laksa, Kopi O kosong, Ban mian)..."
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary estimate-btn"
                onClick={() => handleEstimateFromName()}
                disabled={!foodName.trim() || isAnalyzingPhoto}
              >
                {isAnalyzingPhoto ? (
                  <Loader2 size={15} className="spin" />
                ) : (
                  <Sparkles size={15} />
                )}
                Estimate
              </button>
            </div>

            {/* Live SG food suggestions */}
            {suggestions.length > 0 && !foodCalories && (
              <div className="suggestion-chips">
                {suggestions.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    className="suggestion-chip"
                    onClick={() => handleEstimateFromName(s.label)}
                  >
                    <span>{s.label}</span>
                    <strong>{s.nutrition.calories} kcal</strong>
                  </button>
                ))}
              </div>
            )}

            {estimateNote && <div className="estimate-banner">{estimateNote}</div>}

            <div className="ql-row-main">
              <select
                value={foodSlot}
                onChange={(e) => setFoodSlot(e.target.value as MealSlot)}
              >
                {MEAL_SLOTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                placeholder="kcal (auto if blank)"
                value={foodCalories}
                onChange={(e) => {
                  setFoodCalories(e.target.value);
                  setEstimatedBy('manual');
                }}
              />
            </div>

            <div className="ql-row-nums-3">
              <input
                type="number"
                min={0}
                placeholder="Protein (g)"
                value={foodProtein}
                onChange={(e) => setFoodProtein(e.target.value)}
              />
              <input
                type="number"
                min={0}
                placeholder="Carbs (g)"
                value={foodCarbs}
                onChange={(e) => setFoodCarbs(e.target.value)}
              />
              <input
                type="number"
                min={0}
                placeholder="Fat (g)"
                value={foodFat}
                onChange={(e) => setFoodFat(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary full-width">
              <Plus size={16} /> Log to {DAYS.find((d) => d.key === selectedDay)?.short}
            </button>
          </form>

          {dayQuickLogs.length > 0 && (
            <div className="quick-log-list">
              <h4>Logged Off-Plan Meals & Snacks</h4>
              {dayQuickLogs.map((q) => (
                <div key={q.id} className="quick-log-item">
                  <div className="ql-item-left">
                    {q.photoDataUrl && (
                      <img src={q.photoDataUrl} alt={q.name} className="ql-thumb" />
                    )}
                    <div>
                      <div className="ql-name">{q.name}</div>
                      <div className="ql-meta">
                        {q.slot} · <strong>{q.calories} kcal</strong> (P {q.protein}g · C {q.carbs}g ·
                        F {q.fat}g)
                      </div>
                    </div>
                  </div>
                  <button
                    className="icon-btn-sm"
                    onClick={() => onRemoveQuickLog(q.id)}
                    aria-label="Delete log"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MacroBar: React.FC<{
  label: string;
  current: number;
  target: number;
  color: string;
}> = ({ label, current, target, color }) => {
  const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
  return (
    <div className="macro-bar-item">
      <div className="macro-bar-head">
        <span>{label}</span>
        <span>
          <strong>{current}g</strong> / {target}g
        </span>
      </div>
      <div className="macro-track">
        <div className="macro-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
};
