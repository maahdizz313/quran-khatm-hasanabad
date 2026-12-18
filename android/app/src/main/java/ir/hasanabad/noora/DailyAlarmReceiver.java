package ir.hasanabad.noora;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import java.util.Calendar;

public class DailyAlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_MIDNIGHT_REFRESH = "ir.hasanabad.noora.ACTION_MIDNIGHT_REFRESH";
    public static final String ACTION_PERIODIC_REFRESH = "ir.hasanabad.noora.ACTION_PERIODIC_REFRESH";
    public static final String ACTION_NEXT_PRAYER_REFRESH = "ir.hasanabad.noora.ACTION_NEXT_PRAYER_REFRESH";
    public static final String ACTION_DAILY_REMINDER = "ir.hasanabad.noora.ACTION_DAILY_REMINDER";
    public static final String CHANNEL_REMINDER_ID = "noora_daily_reminder_channel";
    public static final String KEY_REMINDER_ENABLED = "daily_reminder_enabled";
    public static final String KEY_REMINDER_HOUR = "daily_reminder_hour";
    public static final String KEY_REMINDER_MINUTE = "daily_reminder_minute";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent != null ? intent.getAction() : "";
        if (ACTION_MIDNIGHT_REFRESH.equals(action) || ACTION_PERIODIC_REFRESH.equals(action) || Intent.ACTION_DATE_CHANGED.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)) {
            startCalendarServiceSafely(context);
            scheduleMidnightRefresh(context);
        } else if (ACTION_NEXT_PRAYER_REFRESH.equals(action)) {
            refreshCalendarNotificationSilently(context);
        } else if (ACTION_DAILY_REMINDER.equals(action)) {
            showDailyReminderNotification(context);
            scheduleDailyReminder(context);
        }
    }

    public static void startCalendarServiceSafely(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(CalendarStatusBarService.KEY_CALENDAR_ENABLED, true)) {
            return;
        }
        Intent svc = new Intent(context, CalendarStatusBarService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(svc);
        } else {
            context.startService(svc);
        }
    }

    public static void refreshCalendarNotificationSilently(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(CalendarStatusBarService.KEY_CALENDAR_ENABLED, true)) {
            return;
        }
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                CalendarStatusBarService.createCalendarChannel(context);
                nm.notify(
                    CalendarStatusBarService.NOTIF_ID_CALENDAR,
                    CalendarStatusBarService.buildCalendarNotification(context)
                );
            }
        } catch (Exception ignored) {}
    }

    public static void scheduleNextPrayerRefresh(Context context, long triggerAtMillis) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent i = new Intent(context, DailyAlarmReceiver.class);
        i.setAction(ACTION_NEXT_PRAYER_REFRESH);
        PendingIntent pi = PendingIntent.getBroadcast(
            context, 205, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        long safeTrigger = Math.max(System.currentTimeMillis() + 60_000L, triggerAtMillis);
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, safeTrigger, pi);
    }

    public static void scheduleMidnightRefresh(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent i = new Intent(context, DailyAlarmReceiver.class);
        i.setAction(ACTION_MIDNIGHT_REFRESH);
        PendingIntent pi = PendingIntent.getBroadcast(
            context, 201, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Calendar nextMidnight = Calendar.getInstance();
        nextMidnight.add(Calendar.DAY_OF_YEAR, 1);
        nextMidnight.set(Calendar.HOUR_OF_DAY, 0);
        nextMidnight.set(Calendar.MINUTE, 1);
        nextMidnight.set(Calendar.SECOND, 0);

        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextMidnight.getTimeInMillis(), pi);

        Intent pIntent = new Intent(context, DailyAlarmReceiver.class);
        pIntent.setAction(ACTION_PERIODIC_REFRESH);
        PendingIntent pPi = PendingIntent.getBroadcast(
            context, 204, pIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        am.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + AlarmManager.INTERVAL_HOUR * 2, AlarmManager.INTERVAL_HOUR * 2, pPi);
    }

    public static void scheduleDailyReminder(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_REMINDER_ENABLED, true);
        int hour = prefs.getInt(KEY_REMINDER_HOUR, 20);
        int minute = prefs.getInt(KEY_REMINDER_MINUTE, 30);

        Intent i = new Intent(context, DailyAlarmReceiver.class);
        i.setAction(ACTION_DAILY_REMINDER);
        PendingIntent pi = PendingIntent.getBroadcast(
            context, 202, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        if (!enabled) {
            am.cancel(pi);
            return;
        }

        Calendar target = Calendar.getInstance();
        target.set(Calendar.HOUR_OF_DAY, hour);
        target.set(Calendar.MINUTE, minute);
        target.set(Calendar.SECOND, 0);
        if (target.getTimeInMillis() <= System.currentTimeMillis()) {
            target.add(Calendar.DAY_OF_YEAR, 1);
        }

        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, target.getTimeInMillis(), pi);
    }

    public static void showDailyReminderNotification(Context context) {
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (nm.getNotificationChannel(CHANNEL_REMINDER_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_REMINDER_ID,
                    "یادآور روزانه ختم قرآن و شهدا",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                ch.setDescription("یادآور روزانه قرائت یک آیه قرآن کریم هدیه به شهدای حسن‌آباد خالصه");
                nm.createNotificationChannel(ch);
            }
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            context, 203, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_REMINDER_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("📖 یادآور ختم آیه‌ای قرآن کریم")
            .setContentText("با قرائت یک آیه، سهم امروز خود را به روح ۱۴ شهید حسن‌آباد خالصه هدیه کنید.")
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setContentIntent(pi);

        nm.notify(140502, builder.build());
    }
}