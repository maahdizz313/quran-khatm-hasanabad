package ir.hasanabad.noora;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Build;
import android.os.IBinder;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.graphics.drawable.IconCompat;

import java.util.Calendar;
import java.util.HashMap;
import java.util.Map;

public class CalendarStatusBarService extends Service {
    public static final String CHANNEL_CALENDAR_ID = "noora_top_calendar_channel";
    public static final int NOTIF_ID_CALENDAR = 140501;
    public static final String PREFS_NAME = "NooraAppPrefs";
    public static final String KEY_CALENDAR_ENABLED = "top_calendar_enabled";

    private static final String[] PERSIAN_MONTHS = {
        "", "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
    };

    private static final String[] PERSIAN_WEEKDAYS = {
        "", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"
    };

    private static final Map<String, String> MARTYR_OCCASIONS = new HashMap<>();
    static {
        MARTYR_OCCASIONS.put("01-10", "سالروز شهادت شهید علی یوسفی (جزیره مجنون)");
        MARTYR_OCCASIONS.put("02-22", "سالروز شهادت شهید شمس‌الله اله وردی (خرمشهر)");
        MARTYR_OCCASIONS.put("04-21", "سالروز شهادت شهید علیرضا ابوالقاسم (مریوان)");
        MARTYR_OCCASIONS.put("05-05", "سالروز شهادت شهید غلامعلی آقامحمدی (مرصاد)");
        MARTYR_OCCASIONS.put("05-11", "سالروز شهادت شهید رستم ثاقبی (اسلام‌آباد غرب)");
        MARTYR_OCCASIONS.put("06-07", "سالروز شهادت شهید علی‌اصغر نوده فراهانی");
        MARTYR_OCCASIONS.put("09-19", "سالروز شهادت شهید غلامحسن محمدحسن (اولین شهید حسن‌آباد خالصه)");
        MARTYR_OCCASIONS.put("10-16", "سالروز شهادت شهید حسین نیکوگفتار صفا (میمک)");
        MARTYR_OCCASIONS.put("10-26", "سالروز شهادت شهید هادی حسن (عملیات کربلای ۵)");
        MARTYR_OCCASIONS.put("10-29", "سالروز شهادت شهید سیدابراهیم احسانی‌راد (ماووت)");
        MARTYR_OCCASIONS.put("11-19", "سالروز شهادت شهید رامین مرادی (فکه)");
        MARTYR_OCCASIONS.put("11-23", "سالروز شهادت شهیدان سعید مهرجو و داودرضا لطیفی (فاو)");
        MARTYR_OCCASIONS.put("12-22", "سالروز شهادت شهید سیدحسن احسانی‌راد (جزیره مجنون)");
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_CALENDAR_ENABLED, true);
        if (!enabled) {
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }

        createCalendarChannel(this);
        Notification notification = buildCalendarNotification(this);

        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID_CALENDAR, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID_CALENDAR, notification);
        }

        return START_STICKY;
    }

    public static void createCalendarChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm != null && nm.getNotificationChannel(CHANNEL_CALENDAR_ID) == null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_CALENDAR_ID,
                    "تقویم دائمی نوار بالای گوشی",
                    NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription("نمایش تاریخ شمسی و سالروز شهدای حسن‌آباد خالصه در نوار بالای موبایل");
                channel.setShowBadge(false);
                channel.enableLights(false);
                channel.enableVibration(false);
                nm.createNotificationChannel(channel);
            }
        }
    }

    public static Notification buildCalendarNotification(Context context) {
        Calendar cal = Calendar.getInstance();
        int gy = cal.get(Calendar.YEAR);
        int gm = cal.get(Calendar.MONTH) + 1;
        int gd = cal.get(Calendar.DAY_OF_MONTH);
        int dow = cal.get(Calendar.DAY_OF_WEEK);

        int[] jDate = gregorianToJalali(gy, gm, gd);
        int jy = jDate[0];
        int jm = jDate[1];
        int jd = jDate[2];

        String dayPersian = toPersianDigits(String.valueOf(jd));
        String yearPersian = toPersianDigits(String.valueOf(jy));
        String weekdayName = (dow >= 1 && dow <= 7) ? PERSIAN_WEEKDAYS[dow] : "";
        String monthName = (jm >= 1 && jm <= 12) ? PERSIAN_MONTHS[jm] : "";

        String title = weekdayName + " " + dayPersian + " " + monthName + " " + yearPersian;

        String mmdd = String.format("%02d-%02d", jm, jd);
        String occasion = MARTYR_OCCASIONS.get(mmdd);
        String subtitle;
        if (occasion != null) {
            subtitle = "🌷 " + occasion;
        } else if (dow == Calendar.FRIDAY) {
            subtitle = "📿 روز جمعه • قرائت دعای ندبه و هدیه ختم قرآن به ۱۴ شهید حسن‌آباد خالصه";
        } else if (dow == Calendar.THURSDAY) {
            subtitle = "🕯️ شب جمعه • یاد و خاطره ۱۴ شهید والامقام حسن‌آباد خالصه گرامی باد";
        } else {
            subtitle = "📖 سامانه نورا • لمس برای قرائت آیه روز در ختم همگانی قرآن";
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            101,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        IconCompat dayIcon = createDayNumberIcon(dayPersian);

        return new NotificationCompat.Builder(context, CHANNEL_CALENDAR_ID)
            .setSmallIcon(dayIcon)
            .setContentTitle(title)
            .setContentText(subtitle)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(subtitle))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setContentIntent(pendingIntent)
            .build();
    }

    private static IconCompat createDayNumberIcon(String persianDay) {
        int size = 96;
        Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        textPaint.setColor(Color.WHITE);
        textPaint.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        textPaint.setTextAlign(Paint.Align.CENTER);
        textPaint.setTextSize(persianDay.length() > 1 ? 58f : 66f);

        Paint.FontMetrics fm = textPaint.getFontMetrics();
        float x = size / 2f;
        float y = (size / 2f) - ((fm.ascent + fm.descent) / 2f);
        canvas.drawText(persianDay, x, y, textPaint);

        return IconCompat.createWithBitmap(bitmap);
    }

    public static String toPersianDigits(String input) {
        char[] persian = {'۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'};
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            if (c >= '0' && c <= '9') {
                sb.append(persian[c - '0']);
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    public static int[] gregorianToJalali(int gy, int gm, int gd) {
        int[] gdm = {0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334};
        int gy2 = (gm > 2) ? (gy + 1) : gy;
        int days = 355666 + (365 * gy) + ((gy2 + 3) / 4) - ((gy2 + 99) / 100) + ((gy2 + 399) / 400) + gd + gdm[gm - 1];
        int jy = -1595 + (33 * (days / 12053));
        days %= 12053;
        jy += 4 * (days / 1461);
        days %= 1461;
        if (days > 365) {
            jy += (days - 1) / 365;
            days = (days - 1) % 365;
        }
        int jm, jd;
        if (days < 186) {
            jm = 1 + (days / 31);
            jd = 1 + (days % 31);
        } else {
            jm = 7 + ((days - 186) / 30);
            jd = 1 + ((days - 186) % 30);
        }
        return new int[]{jy, jm, jd};
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}