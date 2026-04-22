import { createClient } from '@/lib/supabase/server';
import OpenAI from 'openai';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { startDate, endDate, tone } = await request.json();

    // Fetch all tracker data for the period
    const [
      { data: fitness }, { data: nofap }, { data: diet },
      { data: gmat }, { data: goals }, { data: points },
      { data: settings }
    ] = await Promise.all([
      supabase.from('fitness_entries').select('date, rest_day, remarks, fitness_entry_workouts(workout_types(name))')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('nofap_entries').select('date, count, remarks')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('diet_entries').select('date, water_ml, remarks, diet_entry_meals(meal_name, diet_entry_meal_ingredients(calories, protein, carbs, fat))')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('gmat_entries').select('date, hours_studied, remarks, gmat_entry_categories(gmat_categories(name), hours)')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('goals').select('*').eq('user_id', user.id)
        .or(`and(start_date.lte.${endDate},end_date.gte.${startDate})`),
      supabase.from('points_ledger').select('date, points, tracker_type, event_type, description')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate),
      supabase.from('user_settings').select('brutal_mode_enabled').eq('user_id', user.id).maybeSingle(),
    ]);

    const brutalEnabled = settings?.brutal_mode_enabled || false;

    // Format data for prompt
    const fitnessStr = (fitness || []).map(f =>
      `${f.date}: ${f.rest_day ? 'Rest Day' : f.fitness_entry_workouts?.map(w => w.workout_types?.name).join(', ') || 'No workouts'}${f.remarks ? ` (${f.remarks})` : ''}`
    ).join('\n');

    const nofapStr = (nofap || []).map(n =>
      `${n.date}: count=${n.count}${n.remarks ? ` (${n.remarks})` : ''}`
    ).join('\n');

    const dietStr = (diet || []).map(d => {
      let cal = 0, p = 0;
      d.diet_entry_meals?.forEach(m => m.diet_entry_meal_ingredients?.forEach(i => {
        cal += parseFloat(i.calories) || 0;
        p += parseFloat(i.protein) || 0;
      }));
      return `${d.date}: ${d.diet_entry_meals?.map(m => m.meal_name).join(', ') || 'No meals'} | ${cal.toFixed(0)} cal, ${p.toFixed(0)}g protein, ${d.water_ml}ml water`;
    }).join('\n');

    const gmatStr = (gmat || []).map(g =>
      `${g.date}: ${g.hours_studied}h - ${g.gmat_entry_categories?.map(c => `${c.gmat_categories?.name}: ${c.hours}h`).join(', ') || 'No categories'}${g.remarks ? ` (${g.remarks})` : ''}`
    ).join('\n');

    const goalsStr = (goals || []).map(g =>
      `${g.title}: ${g.current_value}/${g.target_value} (${g.status}) [${g.tracker_type}, ${g.start_date} to ${g.end_date}]`
    ).join('\n');

    const totalPoints = (points || []).reduce((s, p) => s + p.points, 0);

    // Build prompt
    const tonePrompts = {
      normal: 'Be a balanced performance coach. Be honest but encouraging. Give specific, actionable feedback.',
      strict: 'Be a strict, no-nonsense performance coach. Be direct and high-standards. No sugar-coating. Call out every weakness you see. Be specific.',
      brutal: brutalEnabled
        ? 'Be an extremely harsh, brutally honest performance coach. You can use strong language and cussing. Be confrontational about laziness and excuses. Destroy any self-delusion. Be specific and personal. Mock poor effort mercilessly.'
        : 'Be a strict, very direct performance coach. Be harsh and confrontational. Call out any BS, laziness, or excuses. Be specific and personal.'
    };

    const systemPrompt = `You are a personal performance analyst and accountability coach. ${tonePrompts[tone] || tonePrompts.normal}

Your job is to analyze the user's habit tracking data and provide a thorough, specific review. Focus on:
1. Consistency patterns - how many days were actually logged vs how many should have been
2. Quality of effort - are they actually pushing themselves or just going through motions
3. Correlations between trackers - does working out correlate with better discipline elsewhere?
4. Goal progress - are they on track or falling behind?
5. Specific weak points and specific strong points
6. Actionable recommendations

Do NOT give generic motivational advice. Every observation must reference specific data from the period.
Format your response with clear sections and bullet points.`;

    const userPrompt = `Analyze my tracking data from ${startDate} to ${endDate}.

## FITNESS LOG
${fitnessStr || 'No fitness entries logged this period.'}

## NO FAP LOG
${nofapStr || 'No entries logged this period.'}

## DIET LOG
${dietStr || 'No diet entries logged this period.'}

## GMAT STUDY LOG
${gmatStr || 'No study entries logged this period.'}

## GOALS
${goalsStr || 'No goals set for this period.'}

## POINTS EARNED
Total: ${totalPoints} points this period.

Give me a thorough analysis. Be specific to my actual data.`;

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const analysisText = completion.choices[0].message.content;

    // Save analysis
    await supabase.from('ai_analyses').insert({
      user_id: user.id, start_date: startDate, end_date: endDate, tone, analysis_text: analysisText,
    });

    return NextResponse.json({ analysis: analysisText });

  } catch (error) {
    console.error('AI Analysis error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
