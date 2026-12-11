package ir.hasanabad.noora;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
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
            DailyAlarmReceiver.startCalendarServiceSafely(context);
        } else {
            context.stopService(new Intent(context, CalendarStatusBarService.class));
        }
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
}