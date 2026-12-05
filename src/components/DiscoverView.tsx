import React, { useMemo, useState } from 'react';
import {
  Clock,
  Flame,
  Heart,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  X,
  Check,
  ChefHat,
} from 'lucide-react';
import { DayKey, IngredientCategory, MealSlot, Recipe } from '../types';
import { DAYS, MEAL_SLOTS } from '../utils/nutrition';
import { CATEGORY_ORDER } from '../utils/groceries';

interface DiscoverViewProps {
  recipes: Recipe[];
  favoriteIds: string[];
  dailyCalorieTarget: number;
  todayRemainingCalories: number;
  onToggleFavorite: (id: string) => void;
  onAddToPlan: (recipeId: string, day: DayKey, slot: MealSlot, servings: number) => void;
  onAddCustomRecipe: (recipe: Recipe) => void;
}

const ALL_TAGS = ['High-Protein', 'Quick', 'Vegetarian', 'Meal-Prep', 'Low-Carb', 'Gluten-Free', 'Dairy-Free'];

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  recipes,
  favoriteIds,
  dailyCalorieTarget,
  todayRemainingCalories,
  onToggleFavorite,
  onAddToPlan,
  onAddCustomRecipe,
}) => {
  const [search, setSearch] = useState('');
  const [mealFilter, setMealFilter] = useState<MealSlot | 'all' | 'favorites'>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [maxCalories, setMaxCalories] = useState<number>(800);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [planDay, setPlanDay] = useState<DayKey>('mon');
  const [planSlot, setPlanSlot] = useState<MealSlot>('dinner');
  const [planServings, setPlanServings] = useState<number>(1);
  const [justAddedToast, setJustAddedToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markImageFailed = (id: string) =>
    setFailedImages((prev) => ({ ...prev, [id]: true }));

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (mealFilter === 'favorites' && !favoriteIds.includes(r.id)) return false;
      if (mealFilter !== 'all' && mealFilter !== 'favorites' && !r.mealTypes.includes(mealFilter)) {
        return false;
      }
      if (r.nutritionPerServing.calories > maxCalories) return false;
      if (selectedTags.length > 0 && !selectedTags.every((t) => r.tags.includes(t))) {
        return false;
      }
      if (q) {
        const inTitle = r.title.toLowerCase().includes(q);
        const inCuisine = r.cuisine.toLowerCase().includes(q);
        const inIng = r.ingredients.some((i) => i.name.toLowerCase().includes(q));
        if (!inTitle && !inCuisine && !inIng) return false;
      }
      return true;
    });
  }, [recipes, search, mealFilter, selectedTags, maxCalories, favoriteIds]);

  const budgetPicks = useMemo(() => {
    if (todayRemainingCalories <= 120) return [];
    return recipes
      .filter(
        (r) =>
          r.nutritionPerServing.calories <= todayRemainingCalories + 50 &&
          r.nutritionPerServing.calories >= Math.min(250, todayRemainingCalories * 0.4)
      )
      .slice(0, 3);
  }, [recipes, todayRemainingCalories]);

  const handleOpenRecipe = (recipe: Recipe) => {
    setActiveRecipe(recipe);
    setPlanSlot(recipe.mealTypes[0] ?? 'dinner');
    setPlanServings(1);
  };

  const handleSurpriseMe = () => {
    const pool = filtered.length > 0 ? filtered : recipes;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) handleOpenRecipe(pick);
  };

  const handleConfirmAdd = () => {
    if (!activeRecipe) return;
    onAddToPlan(activeRecipe.id, planDay, planSlot, planServings);
    const dayLabel = DAYS.find((d) => d.key === planDay)?.short ?? planDay;
    setJustAddedToast(`Added "${activeRecipe.title}" to ${dayLabel} ${planSlot}`);
    setActiveRecipe(null);
    setTimeout(() => setJustAddedToast(null), 3000);
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <p className="eyebrow">Meal Inspiration · Singapore Edition</p>
          <h1 className="page-title">What sounds good this week?</h1>
          <p className="page-subtitle">
            Local-friendly, nutrition-balanced recipes tailored to your {dailyCalorieTarget} kcal daily goal.
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleSurpriseMe}>
            <Shuffle size={16} />
            Surprise Me
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={16} />
            New Recipe
          </button>
        </div>
      </div>

      {justAddedToast && (
        <div className="toast-banner">
          <Check size={16} />
          <span>{justAddedToast}</span>
        </div>
      )}

      {/* Fits today's remaining budget */}
      {budgetPicks.length > 0 && (
        <section className="inspiration-strip">
          <div className="strip-header">
            <div className="strip-title">
              <Sparkles size={16} className="accent-icon" />
              <span>Fits your remaining budget today</span>
              <span className="pill pill-sage">{todayRemainingCalories} kcal left</span>
            </div>
          </div>
          <div className="strip-cards">
            {budgetPicks.map((r) => (
              <button
                key={r.id}
                className="mini-pick-card"
                onClick={() => handleOpenRecipe(r)}
              >
                {r.imageUrl && !failedImages[r.id] ? (
                  <img
                    src={r.imageUrl}
                    alt={r.title}
                    className="mini-thumb"
                    loading="lazy"
                    onError={() => markImageFailed(r.id)}
                  />
                ) : (
                  <span className="mini-emoji" style={{ background: `${r.accentColor}18` }}>
                    {r.emoji}
                  </span>
                )}
                <div className="mini-info">
                  <div className="mini-title">{r.title}</div>
                  <div className="mini-meta">
                    {r.nutritionPerServing.calories} kcal · {r.nutritionPerServing.protein}g protein · {r.prepMinutes}m
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filters */}
      <div className="filter-panel">
        <div className="search-row">
          <div className="search-input-wrap">
            <Search size={17} className="search-icon" />
            <input
              type="text"
              placeholder="Search local dishes or ingredients (e.g. chicken rice, lei cha, seabass, tofu)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="clear-btn" onClick={() => setSearch('')} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </div>

          <div className="calorie-slider-wrap">
            <label htmlFor="max-cal">Max {maxCalories} kcal</label>
            <input
              id="max-cal"
              type="range"
              min={200}
              max={800}
              step={25}
              value={maxCalories}
              onChange={(e) => setMaxCalories(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="filter-chips-row">
          <div className="segmented-tabs">
            {(
              [
                { id: 'all', label: 'All Meals' },
                { id: 'breakfast', label: 'Breakfast' },
                { id: 'lunch', label: 'Lunch' },
                { id: 'dinner', label: 'Dinner' },
                { id: 'snack', label: 'Snacks' },
                { id: 'favorites', label: `Saved (${favoriteIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                className={`seg-btn ${mealFilter === tab.id ? 'active' : ''}`}
                onClick={() => setMealFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="tag-chips">
            {ALL_TAGS.map((tag) => (
              <button
                key={tag}
                className={`tag-chip ${selectedTags.includes(tag) ? 'active' : ''}`}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recipe Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <ChefHat size={36} />
          <h3>No recipes match those filters</h3>
          <p>Try raising the calorie cap or clearing a dietary tag.</p>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setSearch('');
              setMealFilter('all');
              setSelectedTags([]);
              setMaxCalories(800);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="recipe-grid">
          {filtered.map((recipe) => {
            const isFav = favoriteIds.includes(recipe.id);
            const hasPhoto = Boolean(recipe.imageUrl && !failedImages[recipe.id]);
            return (
              <article
                key={recipe.id}
                className="recipe-card"
                onClick={() => handleOpenRecipe(recipe)}
              >
                <div
                  className={`recipe-card-hero ${hasPhoto ? 'has-photo' : ''}`}
                  style={
                    hasPhoto
                      ? undefined
                      : {
                          background: `linear-gradient(135deg, ${recipe.accentColor}26 0%, ${recipe.accentColor}0F 100%)`,
                        }
                  }
                >
                  {hasPhoto ? (
                    <img
                      src={recipe.imageUrl}
                      alt={recipe.title}
                      className="recipe-hero-img"
                      loading="lazy"
                      onError={() => markImageFailed(recipe.id)}
                    />
                  ) : (
                    <span className="recipe-emoji">{recipe.emoji}</span>
                  )}
                  <div className="hero-overlay-badges">
                    <span className="cuisine-badge">{recipe.cuisine}</span>
                    <button
                      className={`fav-btn ${isFav ? 'active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(recipe.id);
                      }}
                      aria-label="Toggle favorite"
                    >
                      <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>

                <div className="recipe-card-body">
                  <div className="recipe-meta-top">
                    <span className="meta-chip">
                      <Flame size={13} /> {recipe.nutritionPerServing.calories} kcal
                    </span>
                    <span className="meta-chip">
                      <Clock size={13} /> {recipe.prepMinutes} min
                    </span>
                  </div>

                  <h3 className="recipe-title">{recipe.title}</h3>
                  <p className="recipe-desc">{recipe.description}</p>

                  <div className="macro-pills">
                    <span className="macro-dot protein">P {recipe.nutritionPerServing.protein}g</span>
                    <span className="macro-dot carbs">C {recipe.nutritionPerServing.carbs}g</span>
                    <span className="macro-dot fat">F {recipe.nutritionPerServing.fat}g</span>
                  </div>

                  <div className="recipe-card-footer">
                    <div className="mini-tags">
                      {recipe.tags.slice(0, 2).map((t) => (
                        <span key={t} className="tiny-tag">
                          {t}
                        </span>
                      ))}
                    </div>
                    <span className="add-link">+ Plan meal</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recipe Detail & Add-to-Plan Modal */}
      {activeRecipe && (
        <div className="modal-backdrop" onClick={() => setActiveRecipe(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setActiveRecipe(null)}
              aria-label="Close"
            >
              <X size={20} />
            </button>

            {activeRecipe.imageUrl && !failedImages[activeRecipe.id] ? (
              <div className="modal-photo-hero">
                <img
                  src={activeRecipe.imageUrl}
                  alt={activeRecipe.title}
                  className="modal-hero-img"
                  onError={() => markImageFailed(activeRecipe.id)}
                />
                <div className="modal-photo-scrim">
                  <div className="modal-badges">
                    <span className="cuisine-badge">{activeRecipe.cuisine}</span>
                    <span className="meta-chip light">
                      <Clock size={13} /> {activeRecipe.prepMinutes} min
                    </span>
                  </div>
                  <h2>{activeRecipe.title}</h2>
                  <p>{activeRecipe.description}</p>
                </div>
              </div>
            ) : (
              <div className="modal-hero" style={{ background: `${activeRecipe.accentColor}16` }}>
                <span className="modal-emoji">{activeRecipe.emoji}</span>
                <div>
                  <div className="modal-badges">
                    <span className="cuisine-badge">{activeRecipe.cuisine}</span>
                    <span className="meta-chip">
                      <Clock size={13} /> {activeRecipe.prepMinutes} min
                    </span>
                  </div>
                  <h2>{activeRecipe.title}</h2>
                  <p>{activeRecipe.description}</p>
                </div>
              </div>
            )}

            <div className="modal-content">
              {/* Plan this meal box */}
              <div className="plan-action-box">
                <div className="plan-action-fields">
                  <label>
                    <span>Day</span>
                    <select
                      value={planDay}
                      onChange={(e) => setPlanDay(e.target.value as DayKey)}
                    >
                      {DAYS.map((d) => (
                        <option key={d.key} value={d.key}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Meal</span>
                    <select
                      value={planSlot}
                      onChange={(e) => setPlanSlot(e.target.value as MealSlot)}
                    >
                      {MEAL_SLOTS.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Servings</span>
                    <select
                      value={planServings}
                      onChange={(e) => setPlanServings(Number(e.target.value))}
                    >
                      {[0.5, 1, 1.5, 2, 3, 4].map((v) => (
                        <option key={v} value={v}>
                          {v}×
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button className="btn btn-primary full-width-mobile" onClick={handleConfirmAdd}>
                  <Plus size={16} />
                  Add to Week Plan ({Math.round(activeRecipe.nutritionPerServing.calories * planServings)} kcal)
                </button>
              </div>

              {/* Scaled Nutrition */}
              <div className="nutrition-bar-grid">
                <div className="nutr-box">
                  <span className="nutr-val">
                    {Math.round(activeRecipe.nutritionPerServing.calories * planServings)}
                  </span>
                  <span className="nutr-lbl">Calories</span>
                </div>
                <div className="nutr-box protein">
                  <span className="nutr-val">
                    {Math.round(activeRecipe.nutritionPerServing.protein * planServings)}g
                  </span>
                  <span className="nutr-lbl">Protein</span>
                </div>
                <div className="nutr-box carbs">
                  <span className="nutr-val">
                    {Math.round(activeRecipe.nutritionPerServing.carbs * planServings)}g
                  </span>
                  <span className="nutr-lbl">Carbs</span>
                </div>
                <div className="nutr-box fat">
                  <span className="nutr-val">
                    {Math.round(activeRecipe.nutritionPerServing.fat * planServings)}g
                  </span>
                  <span className="nutr-lbl">Fat</span>
                </div>
              </div>

              <div className="modal-two-col">
                <div>
                  <h4>Ingredients ({planServings}× serving)</h4>
                  <ul className="ingredient-list">
                    {activeRecipe.ingredients.map((ing, i) => (
                      <li key={i}>
                        <span className="ing-name">{ing.name}</span>
                        <span className="ing-amt">
                          {Math.round(ing.amount * planServings * 10) / 10} {ing.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4>Instructions</h4>
                  <ol className="instruction-list">
                    {activeRecipe.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Custom Recipe Modal */}
      {showCreateModal && (
        <CreateRecipeModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(recipe) => {
            onAddCustomRecipe(recipe);
            setShowCreateModal(false);
            setJustAddedToast(`Saved custom recipe "${recipe.title}"`);
            setTimeout(() => setJustAddedToast(null), 3000);
          }}
        />
      )}
    </div>
  );
};

interface CreateRecipeModalProps {
  onClose: () => void;
  onCreate: (recipe: Recipe) => void;
}

const CreateRecipeModal: React.FC<CreateRecipeModalProps> = ({ onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cuisine, setCuisine] = useState('Singaporean');
  const [imageUrl, setImageUrl] = useState('');
  const [emoji, setEmoji] = useState('🍽️');
  const [mealSlot, setMealSlot] = useState<MealSlot>('dinner');
  const [prepMinutes, setPrepMinutes] = useState(20);
  const [calories, setCalories] = useState(450);
  const [protein, setProtein] = useState(30);
  const [carbs, setCarbs] = useState(45);
  const [fat, setFat] = useState(15);
  const [ingredients, setIngredients] = useState<
    { name: string; amount: number; unit: string; category: IngredientCategory }[]
  >([{ name: '', amount: 100, unit: 'g', category: 'Produce' }]);
  const [stepsText, setStepsText] = useState('');

  const addIngRow = () =>
    setIngredients((prev) => [
      ...prev,
      { name: '', amount: 1, unit: 'pcs', category: 'Produce' },
    ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const cleanIngs = ingredients.filter((i) => i.name.trim().length > 0);
    const recipe: Recipe = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || 'Custom homemade recipe.',
      mealTypes: [mealSlot],
      cuisine: cuisine.trim() || 'Homemade',
      tags: ['Custom'],
      prepMinutes: Number(prepMinutes) || 15,
      servings: 1,
      nutritionPerServing: {
        calories: Number(calories) || 0,
        protein: Number(protein) || 0,
        carbs: Number(carbs) || 0,
        fat: Number(fat) || 0,
      },
      ingredients:
        cleanIngs.length > 0
          ? cleanIngs
          : [{ name: title.trim(), amount: 1, unit: 'pcs', category: 'Other' }],
      instructions: stepsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      accentColor: '#2D5A3D',
      emoji: emoji || '🍽️',
      imageUrl: imageUrl.trim() || undefined,
      isCustom: true,
    };
    onCreate(recipe);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <div className="modal-content">
          <h2 className="modal-simple-title">Add Your Own Recipe</h2>
          <p className="modal-simple-sub">
            Ingredients entered per 1 serving will automatically scale & combine in your grocery list.
          </p>
          <form onSubmit={handleSubmit} className="custom-recipe-form">
            <div className="form-row-2">
              <label>
                <span>Recipe Name *</span>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Steamed Egg with Minced Pork"
                />
              </label>
              <label>
                <span>Icon & Meal Type</span>
                <div className="inline-pair">
                  <input
                    className="emoji-input"
                    value={emoji}
                    onChange={(e) => setEmoji(e.target.value)}
                    maxLength={4}
                  />
                  <select
                    value={mealSlot}
                    onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                  >
                    {MEAL_SLOTS.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
            </div>

            <div className="form-row-2">
              <label>
                <span>Short Description</span>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Quick weeknight favorite..."
                />
              </label>
              <label>
                <span>Photo URL (optional)</span>
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                />
              </label>
            </div>

            <div className="form-row-2">
              <label>
                <span>Cuisine</span>
                <input
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  placeholder="Singaporean"
                />
              </label>
              <label>
                <span>Prep Time (min)</span>
                <input
                  type="number"
                  min={1}
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="form-row-4">
              <label>
                <span>Calories</span>
                <input
                  type="number"
                  min={0}
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                />
              </label>
              <label>
                <span>Protein (g)</span>
                <input
                  type="number"
                  min={0}
                  value={protein}
                  onChange={(e) => setProtein(Number(e.target.value))}
                />
              </label>
              <label>
                <span>Carbs (g)</span>
                <input
                  type="number"
                  min={0}
                  value={carbs}
                  onChange={(e) => setCarbs(Number(e.target.value))}
                />
              </label>
              <label>
                <span>Fat (g)</span>
                <input
                  type="number"
                  min={0}
                  value={fat}
                  onChange={(e) => setFat(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="form-section">
              <div className="form-section-head">
                <span>Ingredients (for 1 serving)</span>
                <button type="button" className="btn-link" onClick={addIngRow}>
                  + Add Ingredient
                </button>
              </div>
              {ingredients.map((ing, idx) => (
                <div key={idx} className="ing-editor-row">
                  <input
                    placeholder="Ingredient name"
                    value={ing.name}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setIngredients(next);
                    }}
                  />
                  <input
                    type="number"
                    step="0.25"
                    min={0}
                    value={ing.amount}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx] = { ...next[idx], amount: Number(e.target.value) };
                      setIngredients(next);
                    }}
                  />
                  <input
                    placeholder="g / ml / pcs"
                    value={ing.unit}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx] = { ...next[idx], unit: e.target.value };
                      setIngredients(next);
                    }}
                  />
                  <select
                    value={ing.category}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx] = {
                        ...next[idx],
                        category: e.target.value as IngredientCategory,
                      };
                      setIngredients(next);
                    }}
                  >
                    {CATEGORY_ORDER.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <label>
              <span>Instructions (one step per line)</span>
              <textarea
                rows={3}
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                placeholder="1. Boil water...&#10;2. Steam for 10 mins..."
              />
            </label>

            <div className="modal-actions-end">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Recipe
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
