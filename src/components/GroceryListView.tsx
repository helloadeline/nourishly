import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  PackageCheck,
  Plus,
  Printer,
  ShoppingBasket,
  Square,
  Trash2,
} from 'lucide-react';
import {
  ConsolidatedGroceryItem,
  IngredientCategory,
  ManualGroceryItem,
} from '../types';
import { CATEGORY_ORDER, formatGroceryListForClipboard } from '../utils/groceries';
import { formatWeekRange } from '../utils/nutrition';

interface GroceryListViewProps {
  weekStart: string;
  items: ConsolidatedGroceryItem[];
  manualItems: ManualGroceryItem[];
  plannedMealCount: number;
  onToggleChecked: (key: string) => void;
  onTogglePantry: (ingredientName: string) => void;
  onAddManualItem: (name: string, quantityText: string, category: IngredientCategory) => void;
  onToggleManualChecked: (id: string) => void;
  onRemoveManualItem: (id: string) => void;
  onGoToPlanner: () => void;
}

export const GroceryListView: React.FC<GroceryListViewProps> = ({
  weekStart,
  items,
  manualItems,
  plannedMealCount,
  onToggleChecked,
  onTogglePantry,
  onAddManualItem,
  onToggleManualChecked,
  onRemoveManualItem,
  onGoToPlanner,
}) => {
  const [hidePantry, setHidePantry] = useState(true);
  const [showSources, setShowSources] = useState(true);
  const [copied, setCopied] = useState(false);

  const [manualName, setManualName] = useState('');
  const [manualQty, setManualQty] = useState('');
  const [manualCat, setManualCat] = useState<IngredientCategory>('Other');

  const toBuyCount = useMemo(
    () =>
      items.filter((i) => !i.inPantry && !i.checked).length +
      manualItems.filter((m) => !m.checked).length,
    [items, manualItems]
  );

  const totalBuyListCount = useMemo(
    () => items.filter((i) => !i.inPantry).length + manualItems.length,
    [items, manualItems]
  );

  const pantryCount = useMemo(() => items.filter((i) => i.inPantry).length, [items]);

  const grouped = useMemo(() => {
    const visible = hidePantry ? items.filter((i) => !i.inPantry) : items;
    const map = new Map<IngredientCategory, ConsolidatedGroceryItem[]>();
    for (const item of visible) {
      const arr = map.get(item.category) ?? [];
      arr.push(item);
      map.set(item.category, arr);
    }
    return map;
  }, [items, hidePantry]);

  const handleCopy = async () => {
    const text = formatGroceryListForClipboard(items, formatWeekRange(weekStart));
    const extras =
      manualItems.length > 0
        ? '\n\n— Extra Items —\n' +
          manualItems
            .map((m) => `${m.checked ? '[x]' : '[ ]'} ${m.name}${m.quantityText ? ` — ${m.quantityText}` : ''}`)
            .join('\n')
        : '';
    try {
      await navigator.clipboard.writeText(text + extras);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    onAddManualItem(manualName.trim(), manualQty.trim(), manualCat);
    setManualName('');
    setManualQty('');
  };

  const progressPct =
    totalBuyListCount > 0
      ? Math.round(((totalBuyListCount - toBuyCount) / totalBuyListCount) * 100)
      : 0;

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <p className="eyebrow">Consolidated Shopping List</p>
          <h1 className="page-title">Groceries for {formatWeekRange(weekStart)}</h1>
          <p className="page-subtitle">
            All ingredients from your {plannedMealCount} planned meals combined automatically by aisle.
          </p>
        </div>

        <div className="header-actions no-print">
          <button className="btn btn-secondary" onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied!' : 'Copy List'}
          </button>
          <button className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={16} />
            Print
          </button>
        </div>
      </div>

      {items.length === 0 && manualItems.length === 0 ? (
        <div className="empty-state">
          <ShoppingBasket size={40} />
          <h3>Your grocery list is empty</h3>
          <p>Plan a few meals for the week and we’ll combine every ingredient for you automatically.</p>
          <button className="btn btn-primary" onClick={onGoToPlanner}>
            Go to Week Planner
          </button>
        </div>
      ) : (
        <>
          {/* Progress & Controls Bar */}
          <div className="grocery-controls-bar no-print">
            <div className="grocery-progress-info">
              <div className="gp-top">
                <strong>
                  {totalBuyListCount - toBuyCount} of {totalBuyListCount} items in cart
                </strong>
                <span>{progressPct}%</span>
              </div>
              <div className="day-progress-track">
                <div
                  className="day-progress-fill ontarget"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="grocery-toggles">
              <label className="toggle-pill">
                <input
                  type="checkbox"
                  checked={hidePantry}
                  onChange={(e) => setHidePantry(e.target.checked)}
                />
                <span>Hide items I already have ({pantryCount})</span>
              </label>
              <label className="toggle-pill">
                <input
                  type="checkbox"
                  checked={showSources}
                  onChange={(e) => setShowSources(e.target.checked)}
                />
                <span>Show recipes</span>
              </label>
            </div>
          </div>

          <p className="grocery-legend no-print">
            <strong>Tip:</strong> Tick the <strong>left checkbox</strong> as you put items in your
            supermarket cart. Tap <strong>“Have it”</strong> on the right for staples already in
            your kitchen so they stay hidden from your shopping list.
          </p>

          {/* Add Extra Item Form */}
          <form onSubmit={handleAddManual} className="manual-grocery-form no-print">
            <input
              placeholder="Add extra item (e.g. Kopi powder, Paper towels)..."
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
            />
            <input
              className="qty-input"
              placeholder="Qty (e.g. 2 packs)"
              value={manualQty}
              onChange={(e) => setManualQty(e.target.value)}
            />
            <select
              value={manualCat}
              onChange={(e) => setManualCat(e.target.value as IngredientCategory)}
            >
              {CATEGORY_ORDER.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> Add
            </button>
          </form>

          {/* Aisle Grid */}
          <div className="grocery-aisles-grid">
            {CATEGORY_ORDER.map((cat) => {
              const catItems = grouped.get(cat) ?? [];
              const catManual = manualItems.filter((m) => m.category === cat);
              if (catItems.length === 0 && catManual.length === 0) return null;

              return (
                <section key={cat} className="card aisle-card">
                  <div className="aisle-head">
                    <h3>{cat}</h3>
                    <span className="aisle-count">{catItems.length + catManual.length}</span>
                  </div>

                  <ul className="grocery-list">
                    {catItems.map((item) => (
                      <li
                        key={item.key}
                        className={`grocery-row ${item.checked ? 'checked' : ''} ${
                          item.inPantry ? 'in-pantry' : ''
                        }`}
                      >
                        <button
                          className="grocery-check-btn"
                          onClick={() => onToggleChecked(item.key)}
                          title="Tick off when bought in store"
                        >
                          {item.checked ? (
                            <CheckSquare size={18} className="eaten-icon" />
                          ) : (
                            <Square size={18} />
                          )}
                          <div className="grocery-text">
                            <span className="grocery-name">{item.name}</span>
                            {showSources && (
                              <span className="grocery-sources">
                                {item.sources.slice(0, 3).join(' · ')}
                                {item.sources.length > 3
                                  ? ` +${item.sources.length - 3} more`
                                  : ''}
                              </span>
                            )}
                          </div>
                        </button>

                        <div className="grocery-right">
                          <span className="grocery-qty">{item.displayAmount}</span>
                          <button
                            className={`pantry-pill-btn no-print ${item.inPantry ? 'active' : ''}`}
                            onClick={() => onTogglePantry(item.name)}
                            title={
                              item.inPantry
                                ? 'Marked as already at home — click to move back to shopping list'
                                : 'Already have this at home — hide from shopping list'
                            }
                          >
                            <PackageCheck size={13} />
                            <span>{item.inPantry ? 'In Pantry' : 'Have it'}</span>
                          </button>
                        </div>
                      </li>
                    ))}

                    {catManual.map((m) => (
                      <li
                        key={m.id}
                        className={`grocery-row ${m.checked ? 'checked' : ''}`}
                      >
                        <button
                          className="grocery-check-btn"
                          onClick={() => onToggleManualChecked(m.id)}
                        >
                          {m.checked ? (
                            <CheckSquare size={18} className="eaten-icon" />
                          ) : (
                            <Square size={18} />
                          )}
                          <div className="grocery-text">
                            <span className="grocery-name">{m.name}</span>
                            <span className="grocery-sources">Added manually</span>
                          </div>
                        </button>
                        <div className="grocery-right">
                          {m.quantityText && (
                            <span className="grocery-qty">{m.quantityText}</span>
                          )}
                          <button
                            className="icon-btn-sm no-print"
                            onClick={() => onRemoveManualItem(m.id)}
                            aria-label="Remove item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
