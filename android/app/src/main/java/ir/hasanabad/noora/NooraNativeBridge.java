package ir.hasanabad.noora;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

public class NooraNativeBridge {
    private final Context context;

    public NooraNativeBridge(Context context) {
        this.context = context.getApplicationContext();
    }

    @JavascriptInterface
    public boolean isNativeApp() {
        return true;
    }

    @JavascriptInterface
    public boolean isTopCalendarEnabled() {
        SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(CalendarStatusBarService.KEY_CALENDAR_ENABLED, true);
    }

    @JavascriptInterface
    public void setTopCalendarEnabled(boolean enabled) {
        SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(CalendarStatusBarService.KEY_CALENDAR_ENABLED, enabled).apply();
        if (enabled) {
            try {
                DailyAlarmReceiver.startCalendarServiceSafely(context);
            } catch (Exception ignored) {}
        } else {
            context.stopService(new Intent(context, CalendarStatusBarService.class));
        }
    }

    @JavascriptInterface
    public String refreshTopCalendarNow() {
        try {
            SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putBoolean(CalendarStatusBarService.KEY_CALENDAR_ENABLED, true).apply();

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) {
                return "{\"ok\":false,\"reason\":\"no_manager\"}";
            }
            if (!nm.areNotificationsEnabled()) {
                return "{\"ok\":false,\"reason\":\"disabled\"}";
            }

            CalendarStatusBarService.createCalendarChannel(context);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel ch = nm.getNotificationChannel(CalendarStatusBarService.CHANNEL_CALENDAR_ID);
                if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) {
                    return "{\"ok\":false,\"reason\":\"channel_blocked\"}";
                }
            }

            try {
                DailyAlarmReceiver.startCalendarServiceSafely(context);
            } catch (Exception ignored) {}

            nm.notify(
                CalendarStatusBarService.NOTIF_ID_CALENDAR,
                CalendarStatusBarService.buildCalendarNotification(context)
            );
            return "{\"ok\":true}";
        } catch (Exception e) {
            return "{\"ok\":false,\"reason\":\"error\"}";
        }
    }

    @JavascriptInterface
    public void openNotificationSettings() {
        try {
            Intent intent = new Intent();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName());
            } else {
                intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.parse("package:" + context.getPackageName()));
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        } catch (Exception ignored) {}
    }

    @JavascriptInterface
    public void setDailyReminder(boolean enabled, int hour, int minute) {
        SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean(DailyAlarmReceiver.KEY_REMINDER_ENABLED, enabled)
            .putInt(DailyAlarmReceiver.KEY_REMINDER_HOUR, hour)
            .putInt(DailyAlarmReceiver.KEY_REMINDER_MINUTE, minute)
            .apply();
        DailyAlarmReceiver.scheduleDailyReminder(context);
    }

    @JavascriptInterface
    public String getReminderSettings() {
        SharedPreferences prefs = context.getSharedPreferences(CalendarStatusBarService.PREFS_NAME, Context.MODE_PRIVATE);
        boolean cal = prefs.getBoolean(CalendarStatusBarService.KEY_CALENDAR_ENABLED, true);
        boolean rem = prefs.getBoolean(DailyAlarmReceiver.KEY_REMINDER_ENABLED, true);
        int h = prefs.getInt(DailyAlarmReceiver.KEY_REMINDER_HOUR, 20);
        int m = prefs.getInt(DailyAlarmReceiver.KEY_REMINDER_MINUTE, 30);
        return "{\"topCalendar\":" + cal + ",\"dailyReminder\":" + rem + ",\"hour\":" + h + ",\"minute\":" + m + "}";
    }

    @JavascriptInterface
    public void sendTestNotification() {
        DailyAlarmReceiver.showDailyReminderNotification(context);
    }

    @JavascriptInterface
    public int getSafeTopInsetDp() {
        int dp = MainActivity.cachedSafeTopDp;
        if (dp > 0) return dp;
        int resId = context.getResources().getIdentifier("status_bar_height", "dimen", "android");
        if (resId > 0) {
            int topPx = context.getResources().getDimensionPixelSize(resId);
            float density = context.getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;
            dp = (int) Math.ceil(topPx / density);
        }
        return Math.max(0, Math.min(dp, 80));
    }
}