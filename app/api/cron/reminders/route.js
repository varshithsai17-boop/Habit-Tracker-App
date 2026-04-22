import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { cookies: { getAll: () => [], setAll: () => {} } }
    );

    const today = new Date().toISOString().slice(0, 10);
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    // Get all reminder settings
    const { data: reminders } = await supabase.from('reminder_settings').select('*, user_settings!inner(telegram_chat_id)')
      .eq('enabled', true);

    if (!reminders || reminders.length === 0) {
      return NextResponse.json({ message: 'No active reminders' });
    }

    const trackerTables = {
      fitness: 'fitness_entries',
      nofap: 'nofap_entries',
      diet: 'diet_entries',
      gmat: 'gmat_entries',
    };

    const trackerNames = {
      fitness: '💪 Fitness',
      nofap: '🧠 No Fap',
      diet: '🍽️ Diet',
      gmat: '📚 GMAT',
    };

    let sentCount = 0;

    for (const reminder of reminders) {
      // Check if current time is past reminder time and before cutoff
      if (currentTime < reminder.reminder_time || currentTime > reminder.cutoff_time) continue;

      const chatId = reminder.user_settings?.telegram_chat_id;
      if (!chatId) continue;

      // Check if tracker is filled
      const table = trackerTables[reminder.tracker_type];
      if (!table) continue;

      const { data: entry } = await supabase.from(table).select('id')
        .eq('user_id', reminder.user_id).eq('date', today).maybeSingle();

      if (entry) continue; // Already filled

      // Send Telegram message
      const message = `⏰ Reminder: ${trackerNames[reminder.tracker_type] || reminder.tracker_type} tracker hasn't been filled today!\n\nTap to log now 👇`;

      await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
        }),
      });

      sentCount++;
    }

    return NextResponse.json({ message: `Sent ${sentCount} reminders` });

  } catch (error) {
    console.error('Reminder cron error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
