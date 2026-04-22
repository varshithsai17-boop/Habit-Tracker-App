'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icons';

export default function MealTemplatesPage() {
  const supabase = createClient();
  const [templates, setTemplates] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [mealName, setMealName] = useState('');
  const [mealIngredients, setMealIngredients] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const [{ data: temps }, { data: ings }] = await Promise.all([
      supabase.from('meal_templates').select('*, meal_template_ingredients(*, ingredients(*))').eq('user_id', user.id).eq('is_active', true).order('name'),
      supabase.from('ingredients').select('*').eq('user_id', user.id).eq('is_active', true).order('name'),
    ]);
    setTemplates(temps || []);
    setIngredients(ings || []);
    setLoading(false);
  };

  const addIngredient = (ing) => {
    if (mealIngredients.find(mi => mi.ingredient_id === ing.id)) return;
    setMealIngredients(prev => [...prev, { ingredient_id: ing.id, ingredient: ing, quantity: ing.serving_size, unit: ing.serving_unit }]);
  };

  const updateQuantity = (idx, qty) => {
    setMealIngredients(prev => prev.map((mi, i) => i === idx ? { ...mi, quantity: parseFloat(qty) || 0 } : mi));
  };

  const removeIngredient = (idx) => {
    setMealIngredients(prev => prev.filter((_, i) => i !== idx));
  };

  const getTotalMacros = () => {
    let p = 0, c = 0, f = 0, cal = 0;
    mealIngredients.forEach(mi => {
      const ing = mi.ingredient;
      if (!ing) return;
      const ratio = mi.quantity / ing.serving_size;
      p += ing.protein * ratio;
      c += ing.carbs * ratio;
      f += ing.fat * ratio;
      cal += ing.calories * ratio;
    });
    return { protein: p.toFixed(1), carbs: c.toFixed(1), fat: f.toFixed(1), calories: cal.toFixed(0) };
  };

  const handleSave = async () => {
    if (!mealName.trim() || mealIngredients.length === 0) return;
    const { data: { user } } = await supabase.auth.getUser();

    if (editingId) {
      await supabase.from('meal_templates').update({ name: mealName }).eq('id', editingId);
      await supabase.from('meal_template_ingredients').delete().eq('meal_template_id', editingId);
      await supabase.from('meal_template_ingredients').insert(
        mealIngredients.map(mi => ({ meal_template_id: editingId, ingredient_id: mi.ingredient_id, quantity: mi.quantity, unit: mi.unit }))
      );
      showToast('Updated');
    } else {
      const { data: meal } = await supabase.from('meal_templates').insert({ user_id: user.id, name: mealName }).select().single();
      await supabase.from('meal_template_ingredients').insert(
        mealIngredients.map(mi => ({ meal_template_id: meal.id, ingredient_id: mi.ingredient_id, quantity: mi.quantity, unit: mi.unit }))
      );
      showToast('Saved');
    }
    resetForm();
    loadData();
  };

  const handleEdit = (template) => {
    setMealName(template.name);
    setMealIngredients(template.meal_template_ingredients.map(mti => ({
      ingredient_id: mti.ingredient_id, ingredient: mti.ingredients, quantity: mti.quantity, unit: mti.unit
    })));
    setEditingId(template.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this dish?')) return;
    await supabase.from('meal_templates').update({ is_active: false }).eq('id', id);
    showToast('Deleted');
    loadData();
  };

  const resetForm = () => {
    setMealName('');
    setMealIngredients([]);
    setEditingId(null);
    setShowForm(false);
  };

  const macros = getTotalMacros();

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <Link href="/diet" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">Dishes</h1>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ New Dish</button>
      </div>

      {/* Existing Templates */}
      {!showForm && (
        <div className="flex-col gap-3">
          {templates.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-state-icon">🥗</div>
              <p className="empty-state-text">No dishes saved yet. Create your first dish with its ingredients!</p>
            </div>
          ) : templates.map(t => {
            const totalCal = t.meal_template_ingredients?.reduce((s, i) =>
              s + (i.ingredients.calories * i.quantity / i.ingredients.serving_size), 0) || 0;
            const totalP = t.meal_template_ingredients?.reduce((s, i) =>
              s + (i.ingredients.protein * i.quantity / i.ingredients.serving_size), 0) || 0;
            return (
              <div key={t.id} className="card">
                <div className="flex-between" style={{ marginBottom: 'var(--space-2)' }}>
                  <span style={{ fontWeight: 700, fontSize: 'var(--font-size-base)' }}>{t.name}</span>
                  <div className="flex gap-2">
                    <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(t)}><Icon name="pencil" size={15} color="var(--ios-blue)" /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}><Icon name="trash" size={15} color="var(--ios-red)" /></button>
                  </div>
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                  {t.meal_template_ingredients?.map(mti => mti.ingredients.name).join(', ')}
                </div>
                <div className="flex gap-3" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>
                  <span style={{ fontWeight: 600 }}>{totalCal.toFixed(0)} cal</span>
                  <span>P: {totalP.toFixed(0)}g</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Form */}
      {showForm && (
        <div>
          <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="input-group" style={{ marginBottom: 'var(--space-4)' }}>
              <label className="input-label">Dish Name</label>
              <input className="input" value={mealName} onChange={(e) => setMealName(e.target.value)} placeholder="e.g. Morning Omelette, Dal Rice" />
            </div>

            {/* Selected ingredients */}
            {mealIngredients.length > 0 && (
              <div style={{ marginBottom: 'var(--space-4)' }}>
                <h4 className="section-title">Ingredients in this dish</h4>
                {mealIngredients.map((mi, idx) => (
                  <div key={idx} className="flex gap-2" style={{ alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                    <span style={{ flex: 1, fontSize: 'var(--font-size-sm)', fontWeight: 500 }}>{mi.ingredient.name}</span>
                    <input type="number" className="input" style={{ width: 70, padding: 'var(--space-1) var(--space-2)', textAlign: 'center' }}
                      value={mi.quantity} onChange={(e) => updateQuantity(idx, e.target.value)} />
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>{mi.unit}</span>
                    <button className="btn btn-danger btn-sm" onClick={() => removeIngredient(idx)}>✕</button>
                  </div>
                ))}
                {/* Macro preview */}
                <div className="flex gap-4" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: 'var(--space-2)', padding: 'var(--space-2)', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ fontWeight: 600 }}>{macros.calories} cal</span>
                  <span>P: {macros.protein}g</span>
                  <span>C: {macros.carbs}g</span>
                  <span>F: {macros.fat}g</span>
                </div>
              </div>
            )}

            {/* Add ingredient */}
            <h4 className="section-title">Add Ingredient</h4>
            <div className="flex-col gap-1">
              {ingredients.filter(i => !mealIngredients.find(mi => mi.ingredient_id === i.id)).map(ing => (
                <button key={ing.id} className="card card-flat" onClick={() => addIngredient(ing)}
                  style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer', border: 'none', width: '100%', textAlign: 'left', padding: 'var(--space-2) var(--space-3)', background: 'var(--bg-input)' }}>
                  <span style={{ fontWeight: 500, fontSize: 'var(--font-size-sm)' }}>{ing.name}</span>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>{ing.calories} cal/{ing.serving_size}{ing.serving_unit}</span>
                </button>
              ))}
            </div>
          </div>

          <button className="btn btn-primary btn-full" onClick={handleSave} disabled={!mealName.trim() || mealIngredients.length === 0}>
            {editingId ? 'Update Dish' : 'Save Dish'}
          </button>
          <button className="btn btn-ghost btn-full" onClick={resetForm} style={{ marginTop: 'var(--space-2)' }}>Cancel</button>
        </div>
      )}
    </div>
  );
}
