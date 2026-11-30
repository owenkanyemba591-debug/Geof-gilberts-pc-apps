import { Notification } from 'electron';
import { getDatabase } from './database';

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function startReminderNotifications() {
  if (!Notification.isSupported()) return;
  const db = getDatabase();
  const wasShown = db.prepare('SELECT 1 FROM settings WHERE key = ?');
  const markShown = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');

  const checkReminders = () => {
    try {
      const setting = db.prepare('SELECT value FROM settings WHERE key = ?').get('notifications') as { value: string } | undefined;
      if (setting) {
        try { if (JSON.parse(setting.value) === false) return; } catch { if (setting.value === 'false') return; }
      }

      const now = new Date();
      const today = localDate(now);
      const activities = db.prepare(`SELECT id, title, date, start_time, reminder_minutes FROM timetable
        WHERE date >= ? AND reminder_minutes > 0 AND completed = 0`).all(today) as {
          id: number; title: string; date: string; start_time: string; reminder_minutes: number;
        }[];

      for (const activity of activities) {
        const startsAt = new Date(`${activity.date}T${activity.start_time}:00`);
        const alertAt = new Date(startsAt.getTime() - activity.reminder_minutes * 60_000);
        const key = `reminder:activity:${activity.id}:${activity.date}:${activity.start_time}`;
        if (now < alertAt || now >= new Date(startsAt.getTime() + 5 * 60_000) || wasShown.get(key)) continue;
        new Notification({
          title: 'AU-WAY-Ne · Upcoming activity',
          body: `${activity.title} starts at ${activity.start_time}.`,
          silent: true,
        }).show();
        markShown.run(key, now.toISOString());
      }

      const tasks = db.prepare(`SELECT id, title, deadline FROM tasks
        WHERE deadline IS NOT NULL AND deadline != '' AND status != 'completed'`).all() as {
          id: number; title: string; deadline: string;
        }[];
      for (const task of tasks) {
        const deadline = new Date(task.deadline);
        if (Number.isNaN(deadline.getTime())) continue;
        const key = `reminder:task:${task.id}:${task.deadline}`;
        const alertAt = new Date(deadline.getTime() - 15 * 60_000);
        if (now < alertAt || now >= new Date(deadline.getTime() + 5 * 60_000) || wasShown.get(key)) continue;
        new Notification({
          title: 'AU-WAY-Ne · Task deadline',
          body: `${task.title} is due soon.`,
          silent: true,
        }).show();
        markShown.run(key, now.toISOString());
      }
    } catch (error) {
      console.error('Unable to check AU-WAY-Ne reminders:', error);
    }
  };

  checkReminders();
  setInterval(checkReminders, 30_000);
}