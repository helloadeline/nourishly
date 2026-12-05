import React, { useMemo, useState } from 'react';
import { Check, Download, Pencil, RotateCcw, Scale, Sparkles, Trash2, Upload, X } from 'lucide-react';
import {
  ActivityLevel,
  AppState,
  BiologicalSex,
  GoalType,
  UserProfile,
} from '../types';
import {
  ACTIVITY_MULTIPLIERS,
  calculateRecommendedCalories,
  formatISODate,
  getMacroTargetsGrams,
  GOAL_ADJUSTMENTS,
} from '../utils/nutrition';

interface GoalsViewProps {
  profile: UserProfile;
  fullState: AppState;
  onUpdateProfile: (next: UserProfile) => void;
  onImportState: (state: AppState) => void;
}

const PREF_OPTIONS = ['High-Protein', 'Vegetarian', 'Gluten-Free', 'Dairy-Free', 'Low-Carb', 'Quick'];

export const GoalsView: React.FC<GoalsViewProps> = ({
  profile,
  fullState,
  onUpdateProfile,
  onImportState,
}) => {
  const [logDate, setLogDate] = useState(formatISODate(new Date()));
  const [newWeight, setNewWeight] = useState(String(profile.currentWeightKg));
  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);
  const [editDateDraft, setEditDateDraft] = useState('');
  const [editWeightDraft, setEditWeightDraft] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const calc = useMemo(() => calculateRecommendedCalories(profile), [profile]);
  const macroGrams = useMemo(() => getMacroTargetsGrams(profile), [profile]);

  const patchProfile = (partial: Partial<UserProfile>) => {
    const merged: UserProfile = { ...profile, ...partial };
    if (!merged.useCustomCalories) {
      merged.dailyCalorieTarget = calculateRecommendedCalories(merged).recommendedCalories;
    }
    onUpdateProfile(merged);
  };

  const togglePref = (pref: string) => {
    const next = profile.dietaryPreferences.includes(pref)
      ? profile.dietaryPreferences.filter((p) => p !== pref)
      : [...profile.dietaryPreferences, pref];
    patchProfile({ dietaryPreferences: next });
  };

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newWeight);
    if (!val || val < 25 || val > 300 || !logDate) return;
    const filtered = profile.weightHistory.filter((w) => w.date !== logDate);
    const nextHistory = [...filtered, { date: logDate, weightKg: val }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const latestWeight = nextHistory[nextHistory.length - 1]?.weightKg ?? val;
    patchProfile({
      currentWeightKg: latestWeight,
      weightHistory: nextHistory,
    });
  };

  const startEditEntry = (date: string, weightKg: number) => {
    setEditingDateKey(date);
    setEditDateDraft(date);
    setEditWeightDraft(String(weightKg));
  };

  const saveEditEntry = (originalDate: string) => {
    const val = Number(editWeightDraft);
    if (!val || val < 25 || val > 300 || !editDateDraft) return;
    const withoutOld = profile.weightHistory.filter(
      (w) => w.date !== originalDate && w.date !== editDateDraft
    );
    const nextHistory = [...withoutOld, { date: editDateDraft, weightKg: val }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const latestWeight = nextHistory[nextHistory.length - 1]?.weightKg ?? profile.currentWeightKg;
    patchProfile({
      currentWeightKg: latestWeight,
      weightHistory: nextHistory,
    });
    setEditingDateKey(null);
  };

  const deleteEntry = (date: string) => {
    const nextHistory = profile.weightHistory.filter((w) => w.date !== date);
    const latestWeight =
      nextHistory[nextHistory.length - 1]?.weightKg ?? profile.currentWeightKg;
    patchProfile({
      currentWeightKg: latestWeight,
      weightHistory: nextHistory,
    });
  };

  const handleResetHistory = () => {
    const today = formatISODate(new Date());
    setLogDate(today);
    setNewWeight(String(profile.currentWeightKg));
    patchProfile({
      weightHistory: [{ date: today, weightKg: profile.currentWeightKg }],
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(fullState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nourishly-backup-${formatISODate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed && parsed.profile && parsed.weekPlans) {
          onImportState(parsed);
          setImportMsg('Backup restored successfully!');
          setTimeout(() => setImportMsg(null), 3000);
        } else {
          setImportMsg('Invalid backup file format.');
        }
      } catch {
        setImportMsg('Could not parse backup file.');
      }
    };
    reader.readAsText(file);
  };

  const chartPoints = useMemo(() => {
    const hist = profile.weightHistory;
    if (hist.length === 0) return null;
    const weights = [...hist.map((h) => h.weightKg), profile.targetWeightKg];
    const minW = Math.floor(Math.min(...weights) - 1);
    const maxW = Math.ceil(Math.max(...weights) + 1);
    const range = Math.max(1, maxW - minW);

    const width = 360;
    const height = 135;
    const padX = 24;
    const padY = 18;

    const pts = hist.map((entry, idx) => {
      const x =
        hist.length === 1
          ? width / 2
          : padX + (idx / (hist.length - 1)) * (width - padX * 2);
      const y = height - padY - ((entry.weightKg - minW) / range) * (height - padY * 2);
      return { x, y, ...entry };
    });

    const targetY =
      height - padY - ((profile.targetWeightKg - minW) / range) * (height - padY * 2);

    return { pts, targetY, width, height, minW, maxW };
  }, [profile.weightHistory, profile.targetWeightKg]);

  const diffKg = +(profile.currentWeightKg - profile.targetWeightKg).toFixed(1);

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <p className="eyebrow">Health & Weight Goals</p>
          <h1 className="page-title">Your Daily Target</h1>
          <p className="page-subtitle">
            Personalize your calorie goal, macro balance, dietary preferences, and weight progress.
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} /> Export Backup
          </button>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={16} /> Import
            <input
              type="file"
              accept="application/json"
              onChange={handleImport}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      {importMsg && <div className="toast-banner">{importMsg}</div>}

      <div className="goals-grid">
        {/* Left: Calorie Calculator */}
        <div className="card">
          <h3 className="card-title">
            <Sparkles size={17} /> Daily Calorie Calculator
          </h3>

          <div className="target-hero-banner">
            <div>
              <span className="th-label">Daily Calorie Target</span>
              <div className="th-value">{profile.dailyCalorieTarget} kcal</div>
              <span className="th-sub">
                Resting burn (BMR): {calc.bmr} kcal · Total daily burn (TDEE): {calc.tdee} kcal
              </span>
            </div>
            <div className="th-macros">
              <span>P {macroGrams.protein}g</span>
              <span>C {macroGrams.carbs}g</span>
              <span>F {macroGrams.fat}g</span>
            </div>
          </div>

          <p className="muted-sm" style={{ marginBottom: '1rem' }}>
            <strong>What is TDEE?</strong> Total Daily Energy Expenditure is the total calories your
            body burns in a day (resting metabolism + movement). Your daily target adjusts this for
            your weight goal.
          </p>

          <div className="goals-form">
            <div className="form-row-2">
              <label>
                <span>Goal Direction</span>
                <select
                  value={profile.goalType}
                  onChange={(e) =>
                    patchProfile({ goalType: e.target.value as GoalType })
                  }
                >
                  {(Object.keys(GOAL_ADJUSTMENTS) as GoalType[]).map((g) => (
                    <option key={g} value={g}>
                      {GOAL_ADJUSTMENTS[g].label} ({GOAL_ADJUSTMENTS[g].paceText})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Activity Level</span>
                <select
                  value={profile.activityLevel}
                  onChange={(e) =>
                    patchProfile({ activityLevel: e.target.value as ActivityLevel })
                  }
                >
                  {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((a) => (
                    <option key={a} value={a}>
                      {ACTIVITY_MULTIPLIERS[a].label} — {ACTIVITY_MULTIPLIERS[a].desc}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row-3">
              <label>
                <span>Sex</span>
                <select
                  value={profile.sex}
                  onChange={(e) =>
                    patchProfile({ sex: e.target.value as BiologicalSex })
                  }
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </label>
              <label>
                <span>Age</span>
                <input
                  type="number"
                  min={15}
                  max={100}
                  value={profile.age}
                  onChange={(e) => patchProfile({ age: Number(e.target.value) })}
                />
              </label>
              <label>
                <span>Height (cm)</span>
                <input
                  type="number"
                  min={120}
                  max={230}
                  value={profile.heightCm}
                  onChange={(e) => patchProfile({ heightCm: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="form-row-2">
              <label>
                <span>Current Weight (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  min={30}
                  max={250}
                  value={profile.currentWeightKg}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val > 0) {
                      setNewWeight(String(val));
                      const today = formatISODate(new Date());
                      // Keep check-in history aligned when starting fresh or updating today's weight
                      const nextHistory =
                        profile.weightHistory.length <= 1
                          ? [{ date: today, weightKg: val }]
                          : [
                              ...profile.weightHistory.filter((w) => w.date !== today),
                              { date: today, weightKg: val },
                            ].sort((a, b) => a.date.localeCompare(b.date));
                      patchProfile({ currentWeightKg: val, weightHistory: nextHistory });
                    }
                  }}
                />
              </label>
              <label>
                <span>Target Weight (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  min={30}
                  max={250}
                  value={profile.targetWeightKg}
                  onChange={(e) =>
                    patchProfile({ targetWeightKg: Number(e.target.value) })
                  }
                />
              </label>
            </div>

            <div className="custom-cal-toggle">
              <label className="toggle-pill">
                <input
                  type="checkbox"
                  checked={profile.useCustomCalories}
                  onChange={(e) =>
                    patchProfile({ useCustomCalories: e.target.checked })
                  }
                />
                <span>Override with custom daily calories</span>
              </label>

              {profile.useCustomCalories && (
                <input
                  type="number"
                  step={50}
                  min={1100}
                  max={4500}
                  value={profile.dailyCalorieTarget}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      dailyCalorieTarget: Number(e.target.value) || 1800,
                    })
                  }
                />
              )}
            </div>

            <div className="pref-section">
              <span className="field-label">Auto-Fill Dietary Preferences</span>
              <div className="tag-chips">
                {PREF_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`tag-chip ${
                      profile.dietaryPreferences.includes(p) ? 'active' : ''
                    }`}
                    onClick={() => togglePref(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Weight Check-In & Editable Progress History */}
        <div className="card">
          <div className="card-head-row">
            <h3 className="card-title">
              <Scale size={17} /> Weight Progress
            </h3>
            <button
              type="button"
              className="btn-link-muted"
              onClick={handleResetHistory}
              title="Clear past check-ins and start fresh from your current weight today"
            >
              <RotateCcw size={12} /> Start Fresh
            </button>
          </div>

          <div className="weight-summary-row">
            <div className="ws-box">
              <span className="ws-lbl">Current</span>
              <strong className="ws-val">{profile.currentWeightKg} kg</strong>
            </div>
            <div className="ws-box">
              <span className="ws-lbl">Target</span>
              <strong className="ws-val">{profile.targetWeightKg} kg</strong>
            </div>
            <div className="ws-box">
              <span className="ws-lbl">To Go</span>
              <strong className="ws-val text-sage">
                {diffKg === 0 ? 'At goal!' : `${Math.abs(diffKg)} kg`}
              </strong>
            </div>
          </div>

          {chartPoints && (
            <div className="weight-chart-box">
              <svg
                viewBox={`0 0 ${chartPoints.width} ${chartPoints.height}`}
                className="weight-svg"
              >
                <line
                  x1="12"
                  x2={chartPoints.width - 12}
                  y1={chartPoints.targetY}
                  y2={chartPoints.targetY}
                  stroke="#D4653E"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
                <text
                  x={chartPoints.width - 14}
                  y={chartPoints.targetY - 5}
                  textAnchor="end"
                  fontSize="10"
                  fill="#D4653E"
                >
                  Goal {profile.targetWeightKg}kg
                </text>

                {chartPoints.pts.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#2D5A3D"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={chartPoints.pts.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                )}

                {chartPoints.pts.map((p) => (
                  <g key={p.date}>
                    <circle cx={p.x} cy={p.y} r="4.5" fill="#2D5A3D" stroke="#fff" strokeWidth="2" />
                    <text
                      x={p.x}
                      y={p.y - 9}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#1F2421"
                      fontWeight="600"
                    >
                      {p.weightKg}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}

          {/* Log for any date/week */}
          <form onSubmit={handleLogWeight} className="weight-log-form-grid">
            <input
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              aria-label="Check-in date"
            />
            <input
              type="number"
              step="0.1"
              min={25}
              max={300}
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder="Weight (kg)"
            />
            <button type="submit" className="btn btn-primary">
              Add / Update
            </button>
          </form>

          <div className="weight-history-list">
            <div className="wh-header">
              <span>Check-In History</span>
              <span className="muted-sm">Click pencil to edit date or weight</span>
            </div>
            {profile.weightHistory
              .slice()
              .reverse()
              .map((entry) => {
                const isEditing = editingDateKey === entry.date;
                if (isEditing) {
                  return (
                    <div key={entry.date} className="wh-edit-row">
                      <input
                        type="date"
                        value={editDateDraft}
                        onChange={(e) => setEditDateDraft(e.target.value)}
                      />
                      <input
                        type="number"
                        step="0.1"
                        min={25}
                        max={300}
                        value={editWeightDraft}
                        onChange={(e) => setEditWeightDraft(e.target.value)}
                      />
                      <button
                        type="button"
                        className="icon-btn-sm text-sage"
                        onClick={() => saveEditEntry(entry.date)}
                        aria-label="Save check-in"
                      >
                        <Check size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn-sm"
                        onClick={() => setEditingDateKey(null)}
                        aria-label="Cancel edit"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  );
                }

                return (
                  <div key={entry.date} className="wh-row">
                    <span>{entry.date}</span>
                    <div className="wh-row-right">
                      <strong>{entry.weightKg} kg</strong>
                      <button
                        type="button"
                        className="icon-btn-sm"
                        onClick={() => startEditEntry(entry.date, entry.weightKg)}
                        aria-label={`Edit ${entry.date}`}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn-sm"
                        onClick={() => deleteEntry(entry.date)}
                        aria-label={`Delete ${entry.date}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};
