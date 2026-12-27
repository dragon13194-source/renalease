import { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Coffee,
  Droplet,
  Pill,
  Plus,
  Search,
  Settings,
  Snowflake,
  Square,
  Trash2,
  Utensils,
} from 'lucide-react';
import { AccessibleProgressBar } from '../../components/layout/AccessibleProgressBar';
import { RENAL_FOODS } from '../../data/renalFoods';
import { useRenalEase } from '../../store/RenalEaseContext';
import {
  computeDailyTotals,
  fluidUnitLabel,
  formatFluid,
  hasAnyTargetsSet,
  ozToMl,
} from '../../store/calculations';
import { BinderMealKey, NavTab, RenalFoodItem } from '../../types';
import { FluidGauge } from './FluidGauge';

interface TodayTabProps {
  onNavigateTab: (tab: NavTab) => void;
}

const FOOD_CATEGORIES: ('All' | RenalFoodItem['category'])[] = [
  'All',
  'Protein',
  'Fruit',
  'Vegetable',
  'Grain',
  'Dairy & Alt',
  'Beverage & Soup',
  'Snack & Side',
];

const BINDER_MEALS: { key: BinderMealKey; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack' },
];

export function TodayTab({ onNavigateTab }: TodayTabProps) {
  const {
    state,
    todayKey,
    todayCheck,
    addFluidLog,
    deleteFluidLog,
    addFoodLog,
    deleteFoodLog,
    toggleDailyCheckItem,
    toggleBinderMeal,
    quickLogNextBinder,
  } = useRenalEase();

  const { unitSystem } = state.profile;
  const targets = state.targets;
  const anyTargets = hasAnyTargetsSet(targets);

  const totals = useMemo(
    () => computeDailyTotals(state.fluidLogs, state.foodLogs, todayKey),
    [state.fluidLogs, state.foodLogs, todayKey]
  );

  const todayFluidLogs = useMemo(
    () => state.fluidLogs.filter((l) => l.date === todayKey),
    [state.fluidLogs, todayKey]
  );

  const todayFoodLogs = useMemo(
    () => state.foodLogs.filter((l) => l.date === todayKey),
    [state.foodLogs, todayKey]
  );

  // Custom fluid entry state
  const [showCustomFluid, setShowCustomFluid] = useState(false);
  const [customFluidLabel, setCustomFluidLabel] = useState('');
  const [customFluidAmount, setCustomFluidAmount] = useState('');

  // Food search & custom food state
  const [foodSearch, setFoodSearch] = useState('');
  const [foodCategory, setFoodCategory] = useState<'All' | RenalFoodItem['category']>('All');
  const [servingMultiplier, setServingMultiplier] = useState<number>(1);
  const [showCustomFood, setShowCustomFood] = useState(false);
  const [customFoodName, setCustomFoodName] = useState('');
  const [customFoodServing, setCustomFoodServing] = useState('1 serving');
  const [customSodium, setCustomSodium] = useState('');
  const [customPotassium, setCustomPotassium] = useState('');
  const [customPhosphorus, setCustomPhosphorus] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customFoodFluid, setCustomFoodFluid] = useState('');

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return RENAL_FOODS.filter((item) => {
      const catMatch = foodCategory === 'All' || item.category === foodCategory;
      const searchMatch =
        !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [foodSearch, foodCategory]);

  const quickPresets =
    unitSystem === 'imperial'
      ? [
          { label: '+8 oz Water', name: 'Water', ml: ozToMl(8), icon: Droplet },
          { label: '+4 oz Ice', name: 'Ice Chips', ml: ozToMl(4), icon: Snowflake },
          { label: '+12 oz Drink', name: 'Drink', ml: ozToMl(12), icon: Coffee },
        ]
      : [
          { label: '+250 mL Water', name: 'Water', ml: 250, icon: Droplet },
          { label: '+120 mL Ice', name: 'Ice Chips', ml: 120, icon: Snowflake },
          { label: '+350 mL Drink', name: 'Drink', ml: 350, icon: Coffee },
        ];

  const handleAddCustomFluid = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(customFluidAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    const ml = unitSystem === 'imperial' ? ozToMl(num) : num;
    addFluidLog(customFluidLabel.trim() || 'Drink', ml, todayKey);
    setCustomFluidLabel('');
    setCustomFluidAmount('');
    setShowCustomFluid(false);
  };

  const handleLogFoodPreset = (food: RenalFoodItem) => {
    addFoodLog({
      date: todayKey,
      name: food.name,
      servingLabel: food.servingLabel,
      servings: servingMultiplier,
      sodiumMg: food.sodiumMg,
      potassiumMg: food.potassiumMg,
      phosphorusMg: food.phosphorusMg,
      proteinG: food.proteinG,
      fluidMl: food.fluidMl,
    });
  };

  const handleAddCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFoodName.trim()) return;
    const fluidNum = Number(customFoodFluid) || 0;
    addFoodLog({
      date: todayKey,
      name: customFoodName.trim(),
      servingLabel: customFoodServing.trim() || '1 serving',
      servings: 1,
      sodiumMg: Math.max(0, Number(customSodium) || 0),
      potassiumMg: Math.max(0, Number(customPotassium) || 0),
      phosphorusMg: Math.max(0, Number(customPhosphorus) || 0),
      proteinG: Math.max(0, Number(customProtein) || 0),
      fluidMl: fluidNum > 0 ? (unitSystem === 'imperial' ? ozToMl(fluidNum) : fluidNum) : 0,
    });
    setCustomFoodName('');
    setCustomFoodServing('1 serving');
    setCustomSodium('');
    setCustomPotassium('');
    setCustomPhosphorus('');
    setCustomProtein('');
    setCustomFoodFluid('');
    setShowCustomFood(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <h1 id="main-heading" tabIndex={-1} className="text-2xl font-extrabold">
          Today
        </h1>
        <span className="re-muted text-sm font-semibold">{todayKey}</span>
      </div>

      {/* Non-intrusive banner if no care-team targets are set */}
      {!anyTargets && (
        <div className="re-surface-alt rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="font-bold text-base">Set your care team&apos;s daily targets</p>
            <p className="re-muted text-sm">
              You can log right away. Add your personal limits in Profile whenever you&apos;re ready.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="re-btn-primary text-sm shrink-0"
          >
            <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Set Targets</span>
          </button>
        </div>
      )}

      {/* One-Tap Quick Add Bar */}
      <section className="re-card p-4 space-y-3" aria-labelledby="quick-add-heading">
        <div className="flex items-center justify-between gap-2 flex-nowrap">
          <div className="min-w-0">
            <p className="re-section-kicker">Instant Logging</p>
            <h2 id="quick-add-heading" className="text-lg font-extrabold leading-tight truncate">
              Quick Add
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowCustomFluid((v) => !v)}
            className="re-btn-secondary text-xs px-3 rounded-full shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showCustomFluid ? 'Close' : 'Custom'}</span>
          </button>
        </div>

        <div className="re-adaptive-grid-4">
          {quickPresets.map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => addFluidLog(preset.name, preset.ml, todayKey)}
                className="re-quick-tile w-full text-sm"
              >
                <span className="re-quick-tile-icon" aria-hidden="true">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="font-bold leading-tight">{preset.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => quickLogNextBinder(todayKey)}
            className="re-quick-tile re-quick-tile-accent w-full text-sm"
          >
            <span className="re-quick-tile-icon" aria-hidden="true">
              <Pill className="w-5 h-5" />
            </span>
            <span className="font-bold leading-tight">+Took Binder</span>
          </button>
        </div>

        {showCustomFluid && (
          <form onSubmit={handleAddCustomFluid} className="re-surface-alt p-3.5 space-y-3">
            <div className="re-adaptive-grid-2">
              <div className="space-y-1">
                <label htmlFor="custom-fluid-label" className="block text-sm font-semibold">
                  Drink Name
                </label>
                <input
                  id="custom-fluid-label"
                  type="text"
                  value={customFluidLabel}
                  onChange={(e) => setCustomFluidLabel(e.target.value)}
                  placeholder="e.g., Apple Juice, Tea"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="custom-fluid-amount" className="block text-sm font-semibold">
                  Amount ({fluidUnitLabel(unitSystem)})
                </label>
                <input
                  id="custom-fluid-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.1"
                  step="any"
                  required
                  value={customFluidAmount}
                  onChange={(e) => setCustomFluidAmount(e.target.value)}
                  placeholder={unitSystem === 'imperial' ? 'e.g., 6' : 'e.g., 180'}
                  className="re-input"
                />
              </div>
            </div>
            <button type="submit" className="re-btn-primary w-full text-base">
              <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Save Fluid Entry</span>
            </button>
          </form>
        )}
      </section>

      {/* Fluid Progress Gauge */}
      <FluidGauge
        totalFluidMl={totals.totalFluidMl}
        drinksMl={totals.fluidFromDrinksMl}
        foodFluidMl={totals.fluidFromFoodMl}
        targetMl={targets.dailyFluidMl}
        unitSystem={unitSystem}
      />

      {/* Gentle 3-Item Daily Checklist */}
      <section className="re-card p-4 space-y-3" aria-labelledby="daily-checklist-heading">
        <div>
          <p className="re-section-kicker">Daily Routine</p>
          <h2 id="daily-checklist-heading" className="text-lg font-extrabold leading-tight">
            Gentle Daily Check-In
          </h2>
        </div>
        <div className="space-y-2">
          {(
            [
              { key: 'morningWeightDone', label: 'Morning Weight' },
              { key: 'bindersWithMealsDone', label: 'Binders with Meals' },
              { key: 'dailyFluidCheckDone', label: 'Daily Fluid Check' },
            ] as const
          ).map((item) => {
            const done = todayCheck[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleDailyCheckItem(item.key, todayKey)}
                aria-pressed={done}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                  done ? 're-btn-soft' : 're-btn-secondary'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  {done ? (
                    <CheckSquare className="w-5 h-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Square className="w-5 h-5 shrink-0 re-muted" aria-hidden="true" />
                  )}
                  <span className="text-base font-bold">{item.label}</span>
                </span>
                <span className={done ? 're-badge re-badge-solid shrink-0' : 're-badge shrink-0'}>
                  {done ? 'Done' : 'To do'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Phosphate Binder Checklist (Meal Toggles) */}
      <section className="re-card p-4 space-y-3" aria-labelledby="binder-heading">
        <div className="flex items-center gap-2">
          <Pill className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="binder-heading" className="text-lg font-bold">
            Meal Binders (Phosphate Binders)
          </h2>
        </div>
        <div className="re-adaptive-grid-4">
          {BINDER_MEALS.map((meal) => {
            const taken = todayCheck.binders[meal.key];
            return (
              <button
                key={meal.key}
                type="button"
                onClick={() => toggleBinderMeal(meal.key, todayKey)}
                aria-pressed={taken}
                className={taken ? 're-btn-primary w-full flex-col py-2.5' : 're-btn-secondary w-full flex-col py-2.5'}
              >
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  {taken && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  <span>{meal.label}</span>
                </span>
                <span className="text-xs opacity-90">{taken ? 'Taken' : 'Tap to mark'}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Big Four + Protein Tracker */}
      <section className="re-card p-4 space-y-4" aria-labelledby="nutrients-heading">
        <div className="flex items-center gap-2">
          <Utensils className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="nutrients-heading" className="text-lg font-bold">
            Daily Nutrients &amp; Protein
          </h2>
        </div>

        <AccessibleProgressBar
          label="Salt"
          sublabel="Sodium"
          loggedDisplay={`${totals.sodiumMg} mg`}
          targetDisplay={targets.sodiumMg !== null ? `${targets.sodiumMg} mg` : null}
          loggedValue={totals.sodiumMg}
          targetValue={targets.sodiumMg}
        />

        <AccessibleProgressBar
          label="Potassium"
          sublabel="K+"
          loggedDisplay={`${totals.potassiumMg} mg`}
          targetDisplay={targets.potassiumMg !== null ? `${targets.potassiumMg} mg` : null}
          loggedValue={totals.potassiumMg}
          targetValue={targets.potassiumMg}
        />

        <AccessibleProgressBar
          label="Phosphorus"
          sublabel="Phos"
          loggedDisplay={`${totals.phosphorusMg} mg`}
          targetDisplay={targets.phosphorusMg !== null ? `${targets.phosphorusMg} mg` : null}
          loggedValue={totals.phosphorusMg}
          targetValue={targets.phosphorusMg}
        />

        <AccessibleProgressBar
          label="Protein"
          loggedDisplay={`${totals.proteinG} g`}
          targetDisplay={targets.proteinG !== null ? `${targets.proteinG} g` : null}
          loggedValue={totals.proteinG}
          targetValue={targets.proteinG}
        />
      </section>

      {/* Searchable Renal Food Quick-Logger + Custom Entry */}
      <section className="re-card p-4 space-y-3" aria-labelledby="food-logger-heading">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 id="food-logger-heading" className="text-lg font-bold">
            Log Food
          </h2>
          <button
            type="button"
            onClick={() => setShowCustomFood((v) => !v)}
            className="re-btn-secondary text-sm px-3"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showCustomFood ? 'Hide Custom' : 'Custom Food'}</span>
          </button>
        </div>

        {showCustomFood && (
          <form onSubmit={handleAddCustomFood} className="re-surface-alt rounded-xl p-3 space-y-3">
            <h3 className="font-bold text-base">Custom Food Entry</h3>
            <div className="re-adaptive-grid-2">
              <div className="space-y-1">
                <label htmlFor="cf-name" className="block text-sm font-semibold">
                  Food Name
                </label>
                <input
                  id="cf-name"
                  type="text"
                  required
                  value={customFoodName}
                  onChange={(e) => setCustomFoodName(e.target.value)}
                  placeholder="e.g., Homemade Chicken Soup"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cf-serving" className="block text-sm font-semibold">
                  Serving Size
                </label>
                <input
                  id="cf-serving"
                  type="text"
                  value={customFoodServing}
                  onChange={(e) => setCustomFoodServing(e.target.value)}
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cf-na" className="block text-sm font-semibold">
                  Salt / Sodium (mg)
                </label>
                <input
                  id="cf-na"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={customSodium}
                  onChange={(e) => setCustomSodium(e.target.value)}
                  placeholder="0"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cf-k" className="block text-sm font-semibold">
                  Potassium (mg)
                </label>
                <input
                  id="cf-k"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={customPotassium}
                  onChange={(e) => setCustomPotassium(e.target.value)}
                  placeholder="0"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cf-p" className="block text-sm font-semibold">
                  Phosphorus (mg)
                </label>
                <input
                  id="cf-p"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={customPhosphorus}
                  onChange={(e) => setCustomPhosphorus(e.target.value)}
                  placeholder="0"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cf-pro" className="block text-sm font-semibold">
                  Protein (g)
                </label>
                <input
                  id="cf-pro"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                  placeholder="0"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cf-fluid" className="block text-sm font-semibold">
                  Hidden Fluid ({fluidUnitLabel(unitSystem)})
                </label>
                <input
                  id="cf-fluid"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={customFoodFluid}
                  onChange={(e) => setCustomFoodFluid(e.target.value)}
                  placeholder="0"
                  className="re-input"
                />
              </div>
            </div>
            <button type="submit" className="re-btn-primary w-full text-base">
              Save Custom Food
            </button>
          </form>
        )}

        <div className="space-y-2">
          <label htmlFor="food-search-input" className="block text-sm font-semibold">
            Search Renal Food List ({RENAL_FOODS.length} common foods)
          </label>
          <div className="relative">
            <Search
              className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none re-muted"
              aria-hidden="true"
            />
            <input
              id="food-search-input"
              type="search"
              value={foodSearch}
              onChange={(e) => setFoodSearch(e.target.value)}
              placeholder="Search chicken, apple, rice, soup..."
              className="re-input pl-10"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Food category filter">
          {FOOD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFoodCategory(cat)}
              aria-pressed={foodCategory === cat}
              className={
                foodCategory === cat
                  ? 're-btn-primary text-xs px-3 py-1.5'
                  : 're-btn-secondary text-xs px-3 py-1.5'
              }
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Portion Size Multiplier */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold">Portion:</span>
          {[0.5, 1, 1.5, 2].map((mult) => (
            <button
              key={mult}
              type="button"
              onClick={() => setServingMultiplier(mult)}
              aria-pressed={servingMultiplier === mult}
              className={
                servingMultiplier === mult
                  ? 're-btn-primary text-xs px-3 py-1.5'
                  : 're-btn-secondary text-xs px-3 py-1.5'
              }
            >
              {mult}x
            </button>
          ))}
        </div>

        <ul className="space-y-2 max-h-80 overflow-y-auto pr-1" aria-label="Matching foods">
          {filteredFoods.slice(0, 12).map((food) => (
            <li
              key={food.id}
              className="re-surface-alt rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-bold text-sm break-words">{food.name}</p>
                <p className="re-muted text-xs">
                  {food.servingLabel} ({servingMultiplier}x)
                </p>
                <p className="text-xs font-medium">
                  Na {Math.round(food.sodiumMg * servingMultiplier)}mg • K{' '}
                  {Math.round(food.potassiumMg * servingMultiplier)}mg • P{' '}
                  {Math.round(food.phosphorusMg * servingMultiplier)}mg • Pro{' '}
                  {Math.round(food.proteinG * servingMultiplier * 10) / 10}g
                  {food.fluidMl > 0
                    ? ` • Fluid ${formatFluid(food.fluidMl * servingMultiplier, unitSystem)}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleLogFoodPreset(food)}
                aria-label={`Add ${food.name}`}
                className="re-btn-primary text-sm px-3 shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add</span>
              </button>
            </li>
          ))}
          {filteredFoods.length === 0 && (
            <li className="re-muted text-sm py-3 text-center">
              No matching foods found. Use &ldquo;Custom Food&rdquo; above to log any item.
            </li>
          )}
        </ul>
      </section>

      {/* Today's Activity Log */}
      <section className="re-card p-4 space-y-3" aria-labelledby="today-log-heading">
        <h2 id="today-log-heading" className="text-lg font-bold">
          Today&apos;s Entries ({todayFluidLogs.length + todayFoodLogs.length})
        </h2>

        {todayFluidLogs.length === 0 && todayFoodLogs.length === 0 ? (
          <p className="re-muted text-sm">
            No drinks or foods logged yet today. Tap a Quick Add button above to start.
          </p>
        ) : (
          <ul className="space-y-2">
            {todayFluidLogs.map((entry) => (
              <li
                key={entry.id}
                className="re-surface-alt rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm break-words">
                    {entry.label} — {formatFluid(entry.amountMl, unitSystem)}
                  </p>
                  <p className="re-muted text-xs">
                    Fluid • {new Date(entry.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteFluidLog(entry.id)}
                  aria-label={`Delete ${entry.label}`}
                  className="re-btn-secondary px-3 text-xs shrink-0"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </li>
            ))}

            {todayFoodLogs.map((entry) => (
              <li
                key={entry.id}
                className="re-surface-alt rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm break-words">
                    {entry.name} ({entry.servings}x {entry.servingLabel})
                  </p>
                  <p className="re-muted text-xs">
                    Na {Math.round(entry.sodiumMg * entry.servings)}mg • K{' '}
                    {Math.round(entry.potassiumMg * entry.servings)}mg • P{' '}
                    {Math.round(entry.phosphorusMg * entry.servings)}mg • Pro{' '}
                    {Math.round(entry.proteinG * entry.servings * 10) / 10}g
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteFoodLog(entry.id)}
                  aria-label={`Delete ${entry.name}`}
                  className="re-btn-secondary px-3 text-xs shrink-0"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
