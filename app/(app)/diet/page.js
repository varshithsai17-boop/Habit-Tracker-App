'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, formatDisplayDate, addDays, subDays } from '@/lib/utils/dates';
import { useUnsavedChanges } from '@/lib/hooks/useUnsavedChanges';
import Link from 'next/link';
import ActionSheet from '@/components/ui/ActionSheet';
import { Icon } from '@/components/ui/Icons';
import styles from './diet.module.css';

export default function DietPage() {
  const supabase = createClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [waterMl, setWaterMl] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [meals, setMeals] = useState([]);
  const [mealTemplates, setMealTemplates] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [existingEntry, setExistingEntry] = useState(null);
  const [showDishPicker, setShowDishPicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const { setDirty } = useUnsavedChanges();
  const [showDeleteSheet, setShowDeleteSheet] = useState(false);

  const [showCreateDish, setShowCreateDish] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishIngredients, setNewDishIngredients] = useState([]);
  const [ingSearch, setIngSearch] = useState('');

  const [showCustomDish, setShowCustomDish] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMacros, setCustomMacros] = useState({ calories: '', protein: '', carbs: '', fat: '' });

  const dateStr = formatDate(selectedDate);

  useEffect(() => { loadData(); }, [dateStr]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: templates }, { data: ings }] = await Promise.all([
        supabase.from('meal_templates')
          .select('*, meal_template_ingredients(*, ingredients(*))')
          .eq('user_id', user.id).eq('is_active', true).order('name'),
        supabase.from('ingredients').select('*')
          .eq('user_id', user.id).eq('is_active', true).order('name'),
      ]);
      setMealTemplates(templates || []);
      setIngredients(ings || []);

      const { data: entry } = await supabase.from('diet_entries')
        .select('*, diet_entry_meals(*, diet_entry_meal_ingredients(*))')
        .eq('user_id', user.id).eq('date', dateStr).maybeSingle();

      if (entry) {
        setExistingEntry(entry);
        setWaterMl(entry.water_ml || 0);
        setRemarks(entry.remarks || '');
        setMeals(entry.diet_entry_meals || []);
      } else {
        setExistingEntry(null);
        setWaterMl(0);
        setRemarks('');
        setMeals([]);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const addDishFromTemplate = (template) => {
    const dishIngredients = template.meal_template_ingredients.map(mti => ({
      ingredient_id: mti.ingredient_id,
      ingredient_name: mti.ingredients.name,
      quantity: mti.quantity,
      unit: mti.unit,
      protein: Number(((mti.ingredients.protein * mti.quantity) / mti.ingredients.serving_size).toFixed(1)),
      carbs: Number(((mti.ingredients.carbs * mti.quantity) / mti.ingredients.serving_size).toFixed(1)),
      fat: Number(((mti.ingredients.fat * mti.quantity) / mti.ingredients.serving_size).toFixed(1)),
      calories: Number(((mti.ingredients.calories * mti.quantity) / mti.ingredients.serving_size).toFixed(1)),
    }));

    setMeals(prev => [...prev, {
      tempId: Date.now(),
      meal_template_id: template.id,
      meal_name: template.name,
      meal_type: 'other',
      is_custom: false,
      diet_entry_meal_ingredients: dishIngredients,
    }]);
    setShowDishPicker(false);
  };

  const handleCreateDishAndAdd = async () => {
    if (!newDishName.trim() || newDishIngredients.length === 0) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: newTemplate } = await supabase.from('meal_templates')
        .insert({ user_id: user.id, name: newDishName.trim() }).select().single();

      await supabase.from('meal_template_ingredients').insert(
        newDishIngredients.map(ni => ({
          meal_template_id: newTemplate.id,
          ingredient_id: ni.ingredient_id,
          quantity: ni.quantity,
          unit: ni.unit,
        }))
      );

      setMeals(prev => [...prev, {
        tempId: Date.now(),
        meal_template_id: newTemplate.id,
        meal_name: newDishName.trim(),
        meal_type: 'other',
        is_custom: false,
        diet_entry_meal_ingredients: newDishIngredients.map(ni => ({
          ingredient_id: ni.ingredient_id,
          ingredient_name: ni.name,
          quantity: ni.quantity,
          unit: ni.unit,
          protein: ni.protein, carbs: ni.carbs, fat: ni.fat, calories: ni.calories,
        })),
      }]);

      const { data: templates } = await supabase.from('meal_templates')
        .select('*, meal_template_ingredients(*, ingredients(*))')
        .eq('user_id', user.id).eq('is_active', true).order('name');
      setMealTemplates(templates || []);

      setNewDishName('');
      setNewDishIngredients([]);
      setShowCreateDish(false);
      setShowDishPicker(false);
      showToastMsg('Dish created & added! 🍽️');
    } catch (err) { console.error(err); }
  };

  const addIngToDish = (ing) => {
    if (newDishIngredients.find(ni => ni.ingredient_id === ing.id)) return;
    const qty = ing.serving_size;
    setNewDishIngredients(prev => [...prev, {
      ingredient_id: ing.id, name: ing.name, quantity: qty, unit: ing.serving_unit,
      protein: Number(ing.protein.toFixed(1)), carbs: Number(ing.carbs.toFixed(1)),
      fat: Number(ing.fat.toFixed(1)), calories: Number(ing.calories.toFixed(1)),
    }]);
  };

  const updateNewDishIngQty = (idx, newQty) => {
    setNewDishIngredients(prev => prev.map((ni, i) => {
      if (i !== idx) return ni;
      const origIng = ingredients.find(ig => ig.id === ni.ingredient_id);
      if (!origIng) return { ...ni, quantity: newQty };
      const ratio = newQty / origIng.serving_size;
      return {
        ...ni, quantity: newQty,
        protein: Number((origIng.protein * ratio).toFixed(1)),
        carbs: Number((origIng.carbs * ratio).toFixed(1)),
        fat: Number((origIng.fat * ratio).toFixed(1)),
        calories: Number((origIng.calories * ratio).toFixed(1)),
      };
    }));
  };

  const removeMeal = (index) => { setMeals(prev => prev.filter((_, i) => i !== index)); };

  const addCustomDish = () => {
    if (!customName.trim()) return;
    setMeals(prev => [...prev, {
      tempId: Date.now(), meal_template_id: null, meal_name: customName.trim(),
      meal_type: 'other', is_custom: true,
      diet_entry_meal_ingredients: [{
        ingredient_id: null, ingredient_name: customName.trim(), quantity: 1, unit: 'serving',
        protein: parseFloat(customMacros.protein) || 0, carbs: parseFloat(customMacros.carbs) || 0,
        fat: parseFloat(customMacros.fat) || 0, calories: parseFloat(customMacros.calories) || 0,
      }],
    }]);
    setCustomName('');
    setCustomMacros({ calories: '', protein: '', carbs: '', fat: '' });
    setShowCustomDish(false);
    setShowDishPicker(false);
    showToastMsg('Custom dish added!');
  };

  const deleteTemplate = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this dish from your saved dishes?')) return;
    await supabase.from('meal_templates').update({ is_active: false }).eq('id', id);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: templates } = await supabase.from('meal_templates')
      .select('*, meal_template_ingredients(*, ingredients(*))')
      .eq('user_id', user.id).eq('is_active', true).order('name');
    setMealTemplates(templates || []);
    showToastMsg('Dish deleted');
  };

  const getTotalMacros = () => {
    let protein = 0, carbs = 0, fat = 0, calories = 0;
    meals.forEach(m => {
      m.diet_entry_meal_ingredients?.forEach(i => {
        protein += parseFloat(i.protein) || 0;
        carbs += parseFloat(i.carbs) || 0;
        fat += parseFloat(i.fat) || 0;
        calories += parseFloat(i.calories) || 0;
      });
    });
    return { protein: protein.toFixed(0), carbs: carbs.toFixed(0), fat: fat.toFixed(0), calories: calories.toFixed(0) };
  };

  const getDishMacros = (dish) => {
    let cal = 0, p = 0;
    dish.diet_entry_meal_ingredients?.forEach(i => {
      cal += parseFloat(i.calories) || 0;
      p += parseFloat(i.protein) || 0;
    });
    return { calories: cal.toFixed(0), protein: p.toFixed(0) };
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const entryData = {
        user_id: user.id, date: dateStr, water_ml: waterMl,
        remarks: remarks || null, updated_at: new Date().toISOString()
      };

      let entryId;
      if (existingEntry) {
        await supabase.from('diet_entries').update(entryData).eq('id', existingEntry.id);
        entryId = existingEntry.id;
        await supabase.from('diet_entry_meals').delete().eq('diet_entry_id', entryId);
      } else {
        const { data } = await supabase.from('diet_entries').insert(entryData).select().single();
        entryId = data.id;
      }

      for (let i = 0; i < meals.length; i++) {
        const meal = meals[i];
        const { data: mealRow } = await supabase.from('diet_entry_meals').insert({
          diet_entry_id: entryId, meal_template_id: meal.meal_template_id,
          meal_name: meal.meal_name, meal_type: meal.meal_type || 'other',
          is_custom: meal.is_custom || false, sort_order: i,
        }).select().single();

        if (meal.diet_entry_meal_ingredients?.length > 0) {
          await supabase.from('diet_entry_meal_ingredients').insert(
            meal.diet_entry_meal_ingredients.map(ing => ({
              diet_entry_meal_id: mealRow.id, ingredient_id: ing.ingredient_id,
              ingredient_name: ing.ingredient_name, quantity: parseFloat(ing.quantity),
              unit: ing.unit || 'serving', protein: parseFloat(ing.protein) || 0,
              carbs: parseFloat(ing.carbs) || 0, fat: parseFloat(ing.fat) || 0,
              calories: parseFloat(ing.calories) || 0,
            }))
          );
        }
      }

      setDirty(false);
      showToastMsg('Diet saved! 🍽️');
      loadData();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!existingEntry) return;
    setShowDeleteSheet(false);
    try {
      await supabase.from('diet_entry_meals').delete().eq('diet_entry_id', existingEntry.id);
      await supabase.from('diet_entries').delete().eq('id', existingEntry.id);
      setDirty(false);
      showToastMsg('Entry deleted');
      loadData();
    } catch (err) { console.error(err); }
  };

  const showToastMsg = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };
  const macros = getTotalMacros();

  const getTemplateMacros = (t) => {
    let cal = 0, p = 0;
    t.meal_template_ingredients?.forEach(mti => {
      const ing = mti.ingredients;
      if (ing) {
        const ratio = mti.quantity / ing.serving_size;
        cal += ing.calories * ratio;
        p += ing.protein * ratio;
      }
    });
    return { calories: cal.toFixed(0), protein: p.toFixed(0) };
  };

  const filteredIngs = ingredients.filter(i =>
    i.name.toLowerCase().includes(ingSearch.toLowerCase()) &&
    !newDishIngredients.find(ni => ni.ingredient_id === i.id)
  );

  const newDishTotal = newDishIngredients.reduce((acc, ni) => ({
    calories: acc.calories + (parseFloat(ni.calories) || 0),
    protein: acc.protein + (parseFloat(ni.protein) || 0),
    carbs: acc.carbs + (parseFloat(ni.carbs) || 0),
    fat: acc.fat + (parseFloat(ni.fat) || 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      {/* iOS Top Nav Bar */}
      <div className={styles.navBar}>
        <Link href="/" className={styles.navBack}>‹</Link>
        <span className={styles.navTitle}>Diet</span>
        <Link href="/diet/analytics" className={styles.navAction}><Icon name="chart.bar" size={20} color="var(--ios-blue)" /></Link>
      </div>

      {/* iOS Date Navigation */}
      <div className={styles.dateNav}>
        <button className={styles.dateArrow} onClick={() => setSelectedDate(d => subDays(d, 1))}>‹</button>
        <div className={styles.datePill}>
          <span className={styles.dateText}>{formatDisplayDate(dateStr)}</span>
          {existingEntry && <span className={styles.dateBadge}>✓</span>}
        </div>
        <button className={styles.dateArrow} onClick={() => setSelectedDate(d => addDays(d, 1))}>›</button>
      </div>

      {/* Day's Total Macros — iOS Grouped */}
      <div className={styles.sectionLabel}>DAY&apos;S TOTAL</div>
      <div className={styles.iosGroup}>
        <div className={styles.macroRow}>
          <span className={styles.macroName}>Calories</span>
          <span className={styles.macroVal}>{macros.calories}</span>
        </div>
        <div className={styles.macroRow}>
          <span className={styles.macroName}>Protein</span>
          <span className={styles.macroVal} style={{ color: 'var(--ios-blue)' }}>{macros.protein}g</span>
        </div>
        <div className={styles.macroRow}>
          <span className={styles.macroName}>Carbs</span>
          <span className={styles.macroVal} style={{ color: 'var(--ios-orange)' }}>{macros.carbs}g</span>
        </div>
        <div className={styles.macroRow}>
          <span className={styles.macroName}>Fat</span>
          <span className={styles.macroVal} style={{ color: 'var(--ios-red)' }}>{macros.fat}g</span>
        </div>
      </div>

      {/* Dishes — iOS Grouped */}
      <div className={styles.sectionLabelRow}>
        <span className={styles.sectionLabel} style={{ marginBottom: 0 }}>DISHES TODAY</span>
        <button className={styles.addDishBtn} onClick={() => setShowDishPicker(true)}>+ Add</button>
      </div>

      {meals.length === 0 ? (
        <div className={styles.iosGroup}>
          <div className={styles.emptyRow}>
            <span>🥗</span>
            <span className={styles.emptyText}>No dishes added yet</span>
          </div>
        </div>
      ) : (
        <div className={styles.iosGroup}>
          {meals.map((meal, mealIdx) => {
            const dm = getDishMacros(meal);
            return (
              <div key={meal.id || meal.tempId} className={styles.dishRow}>
                <div className={styles.dishTop}>
                  <span className={styles.dishName}>{meal.meal_name}</span>
                  <div className={styles.dishRight}>
                    <span className={styles.dishMacro}>{dm.calories} cal</span>
                    <button className={styles.dishRemove} onClick={() => removeMeal(mealIdx)}>✕</button>
                  </div>
                </div>
                {meal.diet_entry_meal_ingredients?.map((ing, ingIdx) => (
                  <div key={ingIdx} className={styles.ingSubRow}>
                    <span className={styles.ingName}>{ing.ingredient_name}</span>
                    <span className={styles.ingDetail}>{ing.quantity} {ing.unit}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Water — iOS Grouped */}
      <div className={styles.sectionLabel}>WATER INTAKE</div>
      <div className={styles.iosGroup}>
        <div className={styles.waterRow}>
          <span><Icon name="droplet.fill" size={20} color="var(--ios-teal)" /></span>
          <input type="range" min="0" max="5000" step="250" value={waterMl}
            onChange={(e) => { setWaterMl(parseInt(e.target.value)); setDirty(true); }}
            className={styles.waterSlider} />
          <span className={styles.waterVal}>
            {waterMl >= 1000 ? `${(waterMl / 1000).toFixed(1)}L` : `${waterMl}ml`}
          </span>
        </div>
        <div className={styles.waterProgress}>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${Math.min(100, (waterMl / 3000) * 100)}%` }} />
          </div>
          <span className={styles.waterGoal}>Goal: 3L</span>
        </div>
      </div>

      {/* Remarks — iOS Grouped */}
      <div className={styles.sectionLabel}>REMARKS</div>
      <div className={styles.iosGroup}>
        <div className={styles.remarksRow}>
          <textarea
            className={styles.remarksInput}
            placeholder="Diet notes..."
            value={remarks}
            onChange={(e) => { setRemarks(e.target.value); setDirty(true); }}
            rows={2}
          />
        </div>
      </div>

      {/* Manage Links */}
      <div className={styles.manageLinks}>
        <Link href="/diet/ingredients" className={styles.manageLink}>Manage Ingredients ›</Link>
        <Link href="/diet/meals" className={styles.manageLink}>Manage Dishes ›</Link>
      </div>

      {/* iOS Save Button */}
      <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : existingEntry ? 'Update Entry' : 'Save Entry'}
      </button>

      {existingEntry && (
        <button className={styles.deleteBtn} onClick={() => setShowDeleteSheet(true)}>
          Delete Entry
        </button>
      )}

      {/* ========== DISH PICKER MODAL (iOS Sheet) ========== */}
      {showDishPicker && (
        <div className="modal-overlay" onClick={() => { setShowDishPicker(false); setShowCreateDish(false); setShowCustomDish(false); }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh' }}>
            {/* iOS Sheet Header */}
            <div className={styles.sheetHeader}>
              <button className={styles.sheetClose} onClick={() => { setShowDishPicker(false); setShowCreateDish(false); setShowCustomDish(false); }}>✕</button>
              <span className={styles.sheetTitle}>
                {showCustomDish ? 'Quick Custom' : showCreateDish ? 'New Dish' : 'Add Dish'}
              </span>
              <div style={{ width: 44 }} />
            </div>

            {!showCreateDish && !showCustomDish ? (
              <>
                {mealTemplates.length > 0 && (
                  <div className={styles.iosGroupModal}>
                    {mealTemplates.map(t => {
                      const tm = getTemplateMacros(t);
                      return (
                        <div key={t.id} className={styles.templateRow}>
                          <button className={styles.templateBtn} onClick={() => addDishFromTemplate(t)}>
                            <div>
                              <span className={styles.templateName}>{t.name}</span>
                              <span className={styles.templateSub}>
                                {t.meal_template_ingredients?.map(mti => mti.ingredients?.name).join(', ')}
                              </span>
                            </div>
                            <div className={styles.templateMacro}>
                              <span>{tm.calories} cal</span>
                              <span>{tm.protein}g P</span>
                            </div>
                          </button>
                          <button className={styles.templateDelete} onClick={(e) => deleteTemplate(t.id, e)}><Icon name="trash" size={15} color="var(--ios-red)" /></button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className={styles.sheetActions}>
                  <button className={styles.sheetActionBtn} onClick={() => setShowCustomDish(true)}>
                    Quick Custom (One-time)
                  </button>
                </div>
              </>
            ) : showCustomDish ? (
              <div className={styles.formSection}>
                <div className={styles.iosGroupModal}>
                  <div className={styles.formRow}>
                    <input className={styles.formInput} value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Dish name" autoFocus />
                  </div>
                  <div className={styles.formRow}>
                    <span className={styles.formLabel}>Calories</span>
                    <input className={styles.formValueInput} type="number" value={customMacros.calories}
                      onChange={(e) => setCustomMacros({...customMacros, calories: e.target.value})} placeholder="0" />
                  </div>
                  <div className={styles.formRow}>
                    <span className={styles.formLabel}>Protein (g)</span>
                    <input className={styles.formValueInput} type="number" value={customMacros.protein}
                      onChange={(e) => setCustomMacros({...customMacros, protein: e.target.value})} placeholder="0" />
                  </div>
                  <div className={styles.formRow}>
                    <span className={styles.formLabel}>Carbs (g)</span>
                    <input className={styles.formValueInput} type="number" value={customMacros.carbs}
                      onChange={(e) => setCustomMacros({...customMacros, carbs: e.target.value})} placeholder="0" />
                  </div>
                  <div className={styles.formRow}>
                    <span className={styles.formLabel}>Fat (g)</span>
                    <input className={styles.formValueInput} type="number" value={customMacros.fat}
                      onChange={(e) => setCustomMacros({...customMacros, fat: e.target.value})} placeholder="0" />
                  </div>
                </div>
                <button className={styles.saveBtn} onClick={addCustomDish} disabled={!customName.trim()}>
                  Add to Today
                </button>
                <button className={styles.backBtn} onClick={() => { setShowCustomDish(false); setCustomName(''); setCustomMacros({ calories: '', protein: '', carbs: '', fat: '' }); }}>
                  Back
                </button>
              </div>
            ) : (
              <div className={styles.formSection}>
                <div className={styles.iosGroupModal}>
                  <div className={styles.formRow}>
                    <input className={styles.formInput} value={newDishName}
                      onChange={(e) => setNewDishName(e.target.value)}
                      placeholder="Dish name" autoFocus />
                  </div>
                </div>

                {newDishIngredients.length > 0 && (
                  <>
                    <div className={styles.sectionLabel}>INGREDIENTS IN DISH</div>
                    <div className={styles.iosGroupModal}>
                      {newDishIngredients.map((ni, idx) => (
                        <div key={idx} className={styles.formRow}>
                          <span className={styles.formLabel} style={{ flex: 1 }}>{ni.name}</span>
                          <input type="number" className={styles.qtyInput}
                            value={ni.quantity}
                            onChange={(e) => updateNewDishIngQty(idx, parseFloat(e.target.value) || 0)} />
                          <span className={styles.unitLabel}>{ni.unit}</span>
                          <button className={styles.removeIngBtn}
                            onClick={() => setNewDishIngredients(prev => prev.filter((_, i) => i !== idx))}>✕</button>
                        </div>
                      ))}
                      <div className={styles.totalRow}>
                        <span>{newDishTotal.calories.toFixed(0)} cal</span>
                        <span>P: {newDishTotal.protein.toFixed(0)}g</span>
                        <span>C: {newDishTotal.carbs.toFixed(0)}g</span>
                        <span>F: {newDishTotal.fat.toFixed(0)}g</span>
                      </div>
                    </div>
                  </>
                )}

                <div className={styles.sectionLabel}>ADD INGREDIENTS</div>
                {ingredients.length === 0 ? (
                  <div className={styles.iosGroupModal}>
                    <div className={styles.emptyRow}>
                      <Link href="/diet/ingredients" className={styles.manageLink}>Add Ingredients First ›</Link>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={styles.iosGroupModal}>
                      <div className={styles.formRow}>
                        <div className="ios-search">
                          <span className="ios-search-icon"><Icon name="magnifyingglass" size={16} color="var(--gray)" /></span>
                          <input className="ios-search-input" placeholder="Search"
                            value={ingSearch} onChange={(e) => setIngSearch(e.target.value)} />
                        </div>
                      </div>
                      <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                        {filteredIngs.map(ing => (
                          <button key={ing.id} className={styles.ingPickerRow} onClick={() => addIngToDish(ing)}>
                            <span>{ing.name}</span>
                            <span className={styles.ingPickerMacro}>
                              {ing.calories} cal / {ing.serving_size}{ing.serving_unit}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <button className={styles.saveBtn}
                  onClick={handleCreateDishAndAdd}
                  disabled={!newDishName.trim() || newDishIngredients.length === 0}>
                  Save Dish & Add
                </button>
                <button className={styles.backBtn}
                  onClick={() => { setShowCreateDish(false); setNewDishName(''); setNewDishIngredients([]); setIngSearch(''); }}>
                  Back
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <ActionSheet
        open={showDeleteSheet}
        title="Delete Entry"
        message="This action cannot be undone."
        actions={[{ label: 'Delete', onClick: handleDelete, destructive: true }]}
        onCancel={() => setShowDeleteSheet(false)}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
