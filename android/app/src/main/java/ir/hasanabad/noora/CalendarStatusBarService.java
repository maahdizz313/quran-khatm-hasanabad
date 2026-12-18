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
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Build;
import android.os.IBinder;
import android.widget.RemoteViews;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.drawable.IconCompat;

import java.util.Calendar;
import java.util.HashMap;
import java.util.Map;

public class CalendarStatusBarService extends Service {
    public static final String CHANNEL_CALENDAR_ID = "noora_top_calendar_channel";
    public static final int NOTIF_ID_CALENDAR = 140501;
    public static final String PREFS_NAME = "NooraAppPrefs";
    public static final String KEY_CALENDAR_ENABLED = "top_calendar_enabled";

    private static final double LAT_HASANABAD = 35.5446;
    private static final double LNG_HASANABAD = 51.2353;
    private static final double TZ_IRAN = 3.5;

    private static final String[] PERSIAN_MONTHS = {
        "", "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
    };

    private static final String[] HIJRI_MONTHS = {
        "", "محرم", "صفر", "ربیع‌الاول", "ربیع‌الثانی",
        "جمادی‌الاول", "جمادی‌الثانی", "رجب", "شعبان",
        "رمضان", "شوال", "ذی‌القعده", "ذی‌الحجه"
    };

    private static final String[] GREGORIAN_MONTHS = {
        "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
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

    private static final Map<String, String> PERSIAN_OCCASIONS = new HashMap<>();
    static {
        PERSIAN_OCCASIONS.put("01-01", "آغاز نوروز باستانی و بهار طبیعت");
        PERSIAN_OCCASIONS.put("01-12", "روز جمهوری اسلامی ایران");
        PERSIAN_OCCASIONS.put("01-13", "روز طبیعت");
        PERSIAN_OCCASIONS.put("01-20", "شهادت سید مرتضی آوینی • روز هنر انقلاب اسلامی");
        PERSIAN_OCCASIONS.put("01-21", "شهادت امیر سپهبد علی صیاد شیرازی");
        PERSIAN_OCCASIONS.put("01-29", "روز ارتش جمهوری اسلامی ایران");
        PERSIAN_OCCASIONS.put("02-02", "تأسیس سپاه پاسداران انقلاب اسلامی");
        PERSIAN_OCCASIONS.put("02-10", "روز ملی خلیج فارس");
        PERSIAN_OCCASIONS.put("02-12", "شهادت استاد مرتضی مطهری • روز معلم");
        PERSIAN_OCCASIONS.put("02-25", "روز بزرگداشت حکیم ابوالقاسم فردوسی");
        PERSIAN_OCCASIONS.put("03-03", "سالروز فتح خرمشهر • روز مقاومت، ایثار و پیروزی");
        PERSIAN_OCCASIONS.put("03-14", "رحلت جانگداز حضرت امام خمینی (ره)");
        PERSIAN_OCCASIONS.put("03-15", "قیام خونین ۱۵ خرداد");
        PERSIAN_OCCASIONS.put("03-29", "شهادت دکتر مصطفی چمران");
        PERSIAN_OCCASIONS.put("04-07", "شهادت آیت‌الله بهشتی و ۷۲ تن از یاران انقلاب");
        PERSIAN_OCCASIONS.put("05-05", "سالروز عملیات غرورآفرین مرصاد");
        PERSIAN_OCCASIONS.put("05-26", "سالروز بازگشت آزادگان به میهن اسلامی");
        PERSIAN_OCCASIONS.put("06-08", "شهادت شهیدان رجایی و باهنر");
        PERSIAN_OCCASIONS.put("06-17", "قیام ۱۷ شهریور");
        PERSIAN_OCCASIONS.put("06-31", "آغاز هفته دفاع مقدس");
        PERSIAN_OCCASIONS.put("07-05", "سالروز شکست حصر آبادان");
        PERSIAN_OCCASIONS.put("08-08", "شهادت محمدحسین فهمیده • روز نوجوان");
        PERSIAN_OCCASIONS.put("08-13", "روز دانش‌آموز و مبارزه با استکبار جهانی");
        PERSIAN_OCCASIONS.put("08-21", "شهادت سردار حسن تهرانی‌مقدم");
        PERSIAN_OCCASIONS.put("09-05", "روز بسیج مستضعفین");
        PERSIAN_OCCASIONS.put("09-16", "روز دانشجو");
        PERSIAN_OCCASIONS.put("09-30", "شب یلدا");
        PERSIAN_OCCASIONS.put("10-09", "روز بصیرت و میثاق امت با ولایت");
        PERSIAN_OCCASIONS.put("10-13", "شهادت سردار دل‌ها حاج قاسم سلیمانی");
        PERSIAN_OCCASIONS.put("11-12", "بازگشت امام خمینی (ره) • آغاز دهه فجر");
        PERSIAN_OCCASIONS.put("11-22", "پیروزی شکوهمند انقلاب اسلامی ایران");
        PERSIAN_OCCASIONS.put("12-20", "روز راهیان نور");
        PERSIAN_OCCASIONS.put("12-22", "روز بزرگداشت شهدا");
        PERSIAN_OCCASIONS.put("12-29", "روز ملی شدن صنعت نفت ایران");
    }

    private static final Map<String, String> HIJRI_OCCASIONS = new HashMap<>();
    static {
        HIJRI_OCCASIONS.put("01-01", "آغاز سال جدید هجری قمری");
        HIJRI_OCCASIONS.put("01-09", "تاسوعای حسینی");
        HIJRI_OCCASIONS.put("01-10", "عاشورای حسینی • شهادت حضرت اباعبدالله الحسین (ع)");
        HIJRI_OCCASIONS.put("01-25", "شهادت امام زین‌العابدین (ع)");
        HIJRI_OCCASIONS.put("02-05", "شهادت حضرت رقیه (س)");
        HIJRI_OCCASIONS.put("02-20", "اربعین حسینی");
        HIJRI_OCCASIONS.put("02-28", "رحلت پیامبر اکرم (ص) و شهادت امام حسن مجتبی (ع)");
        HIJRI_OCCASIONS.put("02-30", "شهادت امام علی بن موسی الرضا (ع)");
        HIJRI_OCCASIONS.put("03-08", "شهادت امام حسن عسکری (ع)");
        HIJRI_OCCASIONS.put("03-09", "آغاز امامت حضرت ولی‌عصر (عج)");
        HIJRI_OCCASIONS.put("03-17", "ولادت باسعادت پیامبر اکرم (ص) و امام جعفر صادق (ع)");
        HIJRI_OCCASIONS.put("04-10", "وفات حضرت فاطمه معصومه (س)");
        HIJRI_OCCASIONS.put("05-05", "ولادت حضرت زینب کبری (س)");
        HIJRI_OCCASIONS.put("05-13", "شهادت حضرت فاطمه زهرا (س) (ایام فاطمیه اول)");
        HIJRI_OCCASIONS.put("06-03", "شهادت حضرت فاطمه زهرا (س) (ایام فاطمیه دوم)");
        HIJRI_OCCASIONS.put("06-13", "وفات حضرت ام‌البنین (س) • تکریم مادران و همسران شهدا");
        HIJRI_OCCASIONS.put("06-20", "ولادت باسعادت حضرت فاطمه زهرا (س) و روز مادر");
        HIJRI_OCCASIONS.put("07-01", "ولادت امام محمد باقر (ع)");
        HIJRI_OCCASIONS.put("07-10", "ولادت امام محمد تقی الجواد (ع)");
        HIJRI_OCCASIONS.put("07-13", "ولادت باسعادت امیرالمؤمنین امام علی (ع) و روز پدر");
        HIJRI_OCCASIONS.put("07-15", "وفات حضرت زینب کبری (س)");
        HIJRI_OCCASIONS.put("07-25", "شهادت امام موسی کاظم (ع)");
        HIJRI_OCCASIONS.put("07-27", "مبعث حضرت رسول اکرم (ص)");
        HIJRI_OCCASIONS.put("08-03", "ولادت باسعادت امام حسین (ع) و روز پاسدار");
        HIJRI_OCCASIONS.put("08-04", "ولادت حضرت ابوالفضل العباس (ع) و روز جانباز");
        HIJRI_OCCASIONS.put("08-05", "ولادت امام زین‌العابدین (ع)");
        HIJRI_OCCASIONS.put("08-11", "ولادت حضرت علی‌اکبر (ع) و روز جوان");
        HIJRI_OCCASIONS.put("08-15", "ولادت باسعادت حضرت مهدی موعود (عج) • نیمه شعبان");
        HIJRI_OCCASIONS.put("09-01", "آغاز ماه مبارک رمضان");
        HIJRI_OCCASIONS.put("09-15", "ولادت باسعادت امام حسن مجتبی (ع)");
        HIJRI_OCCASIONS.put("09-19", "ضربت خوردن امیرالمؤمنین امام علی (ع) • شب قدر");
        HIJRI_OCCASIONS.put("09-21", "شهادت امیرالمؤمنین امام علی (ع) • شب قدر");
        HIJRI_OCCASIONS.put("09-23", "شب قدر");
        HIJRI_OCCASIONS.put("10-01", "عید سعید فطر");
        HIJRI_OCCASIONS.put("10-25", "شهادت امام جعفر صادق (ع)");
        HIJRI_OCCASIONS.put("11-01", "ولادت حضرت فاطمه معصومه (س) و روز دختر");
        HIJRI_OCCASIONS.put("11-11", "ولادت باسعادت امام علی بن موسی الرضا (ع)");
        HIJRI_OCCASIONS.put("11-29", "شهادت امام محمد تقی الجواد (ع)");
        HIJRI_OCCASIONS.put("12-07", "شهادت امام محمد باقر (ع)");
        HIJRI_OCCASIONS.put("12-09", "روز عرفه");
        HIJRI_OCCASIONS.put("12-10", "عید سعید قربان");
        HIJRI_OCCASIONS.put("12-15", "ولادت امام علی النقی الهادی (ع)");
        HIJRI_OCCASIONS.put("12-18", "عید سعید غدیر خم");
        HIJRI_OCCASIONS.put("12-24", "روز مباهله پیامبر اکرم (ص)");
    }

    private static class PrayerInfo {
        final String fajrStr;
        final String sunriseStr;
        final String dhuhrStr;
        final String maghribStr;
        final String activeKey; // "fajr" | "dhuhr" | "maghrib"
        final String nextHeaderLabel;
        final String nextShortName;
        final String nextCollapsedLabel;
        final String nextTimeStr;
        final long nextTriggerMillis;

        PrayerInfo(
            String fajrStr,
            String sunriseStr,
            String dhuhrStr,
            String maghribStr,
            String activeKey,
            String nextHeaderLabel,
            String nextShortName,
            String nextCollapsedLabel,
            String nextTimeStr,
            long nextTriggerMillis
        ) {
            this.fajrStr = fajrStr;
            this.sunriseStr = sunriseStr;
            this.dhuhrStr = dhuhrStr;
            this.maghribStr = maghribStr;
            this.activeKey = activeKey;
            this.nextHeaderLabel = nextHeaderLabel;
            this.nextShortName = nextShortName;
            this.nextCollapsedLabel = nextCollapsedLabel;
            this.nextTimeStr = nextTimeStr;
            this.nextTriggerMillis = nextTriggerMillis;
        }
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
        Calendar now = Calendar.getInstance();
        PrayerInfo prayers = calculatePrayerInfo(now);
        Notification notification = buildCalendarNotificationInternal(this, now, prayers);

        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID_CALENDAR, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID_CALENDAR, notification);
        }

        DailyAlarmReceiver.scheduleNextPrayerRefresh(this, prayers.nextTriggerMillis);
        return START_STICKY;
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_CALENDAR_ENABLED, true)) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIF_ID_CALENDAR, buildCalendarNotification(this));
        }
    }

    public static void createCalendarChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm != null && nm.getNotificationChannel(CHANNEL_CALENDAR_ID) == null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_CALENDAR_ID,
                    "تقویم و اوقات شرعی نورا",
                    NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription("نمایش تاریخ شمسی، قمری و میلادی، مناسبت روز و اوقات شرعی");
                channel.setShowBadge(false);
                channel.enableLights(false);
                channel.enableVibration(false);
                nm.createNotificationChannel(channel);
            }
        }
    }

    public static Notification buildCalendarNotification(Context context) {
        Calendar now = Calendar.getInstance();
        PrayerInfo prayers = calculatePrayerInfo(now);
        DailyAlarmReceiver.scheduleNextPrayerRefresh(context, prayers.nextTriggerMillis);
        return buildCalendarNotificationInternal(context, now, prayers);
    }

    private static Notification buildCalendarNotificationInternal(
        Context context,
        Calendar cal,
        PrayerInfo prayers
    ) {
        int gy = cal.get(Calendar.YEAR);
        int gm = cal.get(Calendar.MONTH) + 1;
        int gd = cal.get(Calendar.DAY_OF_MONTH);
        int dow = cal.get(Calendar.DAY_OF_WEEK);

        // 1. Solar Hijri (شمسی)
        int[] jDate = gregorianToJalali(gy, gm, gd);
        int jy = jDate[0];
        int jm = jDate[1];
        int jd = jDate[2];

        String dayPersian = toPersianDigits(String.valueOf(jd));
        String yearPersian = toPersianDigits(String.valueOf(jy));
        String weekdayName = (dow >= 1 && dow <= 7) ? PERSIAN_WEEKDAYS[dow] : "";
        String solarMonthName = (jm >= 1 && jm <= 12) ? PERSIAN_MONTHS[jm] : "";
        String solarFull = weekdayName + "، " + dayPersian + " " + solarMonthName + " " + yearPersian;

        // 2. Lunar Hijri (قمری)
        int[] hDate = gregorianToHijri(gy, gm, gd);
        int hy = hDate[0];
        int hm = hDate[1];
        int hd = hDate[2];
        String hijriMonthName = (hm >= 1 && hm <= 12) ? HIJRI_MONTHS[hm] : "";
        String hijriShort = toPersianDigits(String.valueOf(hd)) + " " + hijriMonthName + " " + toPersianDigits(String.valueOf(hy));
        String hijriFull = hijriShort + " هـ.ق";

        // 3. Gregorian (میلادی)
        String gregMonthName = (gm >= 1 && gm <= 12) ? GREGORIAN_MONTHS[gm] : "";
        String gregorianShort = gd + " " + gregMonthName;
        String gregorianFull = gregorianShort + " " + gy;

        // 4. Today's Occasion & Theme Classification (no raw emojis)
        String solarKey = String.format("%02d-%02d", jm, jd);
        String hijriKey = String.format("%02d-%02d", hm, hd);

        String martyrOccasion = MARTYR_OCCASIONS.get(solarKey);
        String hijriOccasion = HIJRI_OCCASIONS.get(hijriKey);
        String persianOccasion = PERSIAN_OCCASIONS.get(solarKey);

        String occasionText;
        String theme; // "martyr" | "amber" | "emerald"
        boolean hasSpecialOccasion = true;

        if (martyrOccasion != null) {
            occasionText = martyrOccasion;
            theme = "martyr";
        } else if (hijriOccasion != null && persianOccasion != null) {
            occasionText = hijriOccasion + " • " + persianOccasion;
            theme = isMourningText(occasionText) ? "martyr" : "emerald";
        } else if (hijriOccasion != null) {
            occasionText = hijriOccasion;
            theme = isMourningText(hijriOccasion) ? "martyr" : "emerald";
        } else if (persianOccasion != null) {
            occasionText = persianOccasion;
            theme = isMourningText(persianOccasion) ? "martyr" : "amber";
        } else {
            hasSpecialOccasion = false;
            if (dow == Calendar.FRIDAY) {
                occasionText = "روز جمعه • اللهم عجل لولیک الفرج";
                theme = "amber";
            } else if (dow == Calendar.THURSDAY) {
                occasionText = "شب جمعه • یادمان ۱۴ شهید حسن‌آباد خالصه";
                theme = "martyr";
            } else {
                occasionText = "یادمان ۱۴ شهید والامقام حسن‌آباد خالصه";
                theme = "emerald";
            }
        }

        int badgeTopDrawable;
        int occBoxDrawable;
        int occIconDrawable;
        int occTextColorRes;
        if ("martyr".equals(theme)) {
            badgeTopDrawable = R.drawable.notif_badge_top_martyr;
            occBoxDrawable = R.drawable.notif_occasion_martyr_bg;
            occIconDrawable = R.drawable.ic_notif_tulip;
            occTextColorRes = R.color.notif_occ_martyr_text;
        } else if ("amber".equals(theme)) {
            badgeTopDrawable = R.drawable.notif_badge_top_amber;
            occBoxDrawable = R.drawable.notif_occasion_amber_bg;
            occIconDrawable = (persianOccasion != null) ? R.drawable.ic_notif_calendar : R.drawable.ic_notif_crescent;
            occTextColorRes = R.color.notif_occ_amber_text;
        } else {
            badgeTopDrawable = R.drawable.notif_badge_top_emerald;
            occBoxDrawable = R.drawable.notif_occasion_bg;
            occIconDrawable = hasSpecialOccasion ? R.drawable.ic_notif_crescent : R.drawable.ic_notif_tulip;
            occTextColorRes = R.color.notif_occ_emerald_text;
        }

        String collapsedSubLine = hasSpecialOccasion
            ? occasionText
            : (hijriShort + "  •  " + gregorianShort);

        // --- Collapsed View ---
        RemoteViews collapsedView = new RemoteViews(context.getPackageName(), R.layout.notif_calendar_collapsed);
        collapsedView.setInt(R.id.ll_collapsed_badge_header, "setBackgroundResource", badgeTopDrawable);
        collapsedView.setTextViewText(R.id.tv_collapsed_month, solarMonthName);
        collapsedView.setTextViewText(R.id.tv_collapsed_day_num, dayPersian);
        collapsedView.setTextViewText(R.id.tv_collapsed_dates, solarFull);
        collapsedView.setTextViewText(R.id.tv_collapsed_sub, collapsedSubLine);
        collapsedView.setTextViewText(R.id.tv_collapsed_next_label, prayers.nextCollapsedLabel);
        collapsedView.setTextViewText(R.id.tv_collapsed_next_time, prayers.nextTimeStr);

        // --- Expanded View ---
        RemoteViews expandedView = new RemoteViews(context.getPackageName(), R.layout.notif_calendar_expanded);
        expandedView.setInt(R.id.ll_expanded_badge_header, "setBackgroundResource", badgeTopDrawable);
        expandedView.setTextViewText(R.id.tv_expanded_month, solarMonthName);
        expandedView.setTextViewText(R.id.tv_expanded_day_num, dayPersian);
        expandedView.setTextViewText(R.id.tv_solar_date, solarFull);
        expandedView.setTextViewText(R.id.tv_hijri_date, hijriFull);
        expandedView.setTextViewText(R.id.tv_gregorian_date, gregorianFull);
        expandedView.setTextViewText(R.id.tv_next_prayer_label, prayers.nextHeaderLabel);
        expandedView.setTextViewText(R.id.tv_next_prayer, prayers.nextShortName + " " + prayers.nextTimeStr);

        expandedView.setInt(R.id.ll_occasion_box, "setBackgroundResource", occBoxDrawable);
        expandedView.setImageViewResource(R.id.iv_occasion_icon, occIconDrawable);
        expandedView.setTextViewText(R.id.tv_occasion, occasionText);
        expandedView.setTextColor(R.id.tv_occasion, ContextCompat.getColor(context, occTextColorRes));

        expandedView.setTextViewText(R.id.tv_fajr_time, prayers.fajrStr);
        expandedView.setTextViewText(R.id.tv_sunrise_time, prayers.sunriseStr);
        expandedView.setTextViewText(R.id.tv_dhuhr_time, prayers.dhuhrStr);
        expandedView.setTextViewText(R.id.tv_maghrib_time, prayers.maghribStr);

        // Highlight the active upcoming prayer pill
        applyPrayerPillStyle(context, expandedView, R.id.ll_prayer_fajr, R.id.tv_fajr_label, R.id.tv_fajr_time, "fajr".equals(prayers.activeKey));
        applyPrayerPillStyle(context, expandedView, R.id.ll_prayer_sunrise, R.id.tv_sunrise_label, R.id.tv_sunrise_time, false);
        applyPrayerPillStyle(context, expandedView, R.id.ll_prayer_dhuhr, R.id.tv_dhuhr_label, R.id.tv_dhuhr_time, "dhuhr".equals(prayers.activeKey));
        applyPrayerPillStyle(context, expandedView, R.id.ll_prayer_maghrib, R.id.tv_maghrib_label, R.id.tv_maghrib_time, "maghrib".equals(prayers.activeKey));

        // Quick action PendingIntents
        expandedView.setOnClickPendingIntent(R.id.btn_action_quran, buildRoutePendingIntent(context, 102, "/tilawat/"));
        expandedView.setOnClickPendingIntent(R.id.btn_action_awqat, buildRoutePendingIntent(context, 103, "/awqat/"));
        expandedView.setOnClickPendingIntent(R.id.btn_action_shohada, buildRoutePendingIntent(context, 104, "/shohada/"));

        PendingIntent mainPendingIntent = buildRoutePendingIntent(context, 101, null);
        IconCompat dayIcon = createDayNumberIcon(dayPersian);

        return new NotificationCompat.Builder(context, CHANNEL_CALENDAR_ID)
            .setSmallIcon(dayIcon)
            .setContentTitle(solarFull)
            .setContentText(collapsedSubLine)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(collapsedView)
            .setCustomBigContentView(expandedView)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setContentIntent(mainPendingIntent)
            .build();
    }

    private static boolean isMourningText(String text) {
        return text.contains("شهادت")
            || text.contains("رحلت")
            || text.contains("وفات")
            || text.contains("ضربت")
            || text.contains("عاشورا")
            || text.contains("تاسوعا")
            || text.contains("اربعین");
    }

    private static void applyPrayerPillStyle(
        Context context,
        RemoteViews rv,
        int boxId,
        int labelId,
        int timeId,
        boolean active
    ) {
        rv.setInt(
            boxId,
            "setBackgroundResource",
            active ? R.drawable.notif_prayer_active_bg : R.drawable.notif_pill_bg
        );
        rv.setTextColor(
            labelId,
            ContextCompat.getColor(
                context,
                active ? R.color.notif_accent_emerald : R.color.notif_text_muted
            )
        );
        rv.setTextColor(
            timeId,
            ContextCompat.getColor(
                context,
                active ? R.color.notif_accent_emerald : R.color.notif_text_primary
            )
        );
    }

    private static PendingIntent buildRoutePendingIntent(Context context, int requestCode, @Nullable String route) {
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setAction("ir.hasanabad.noora.OPEN_ROUTE_" + requestCode);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (route != null) {
            openIntent.putExtra("noora_route", route);
        }
        return PendingIntent.getActivity(
            context,
            requestCode,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static PrayerInfo calculatePrayerInfo(Calendar now) {
        int year = now.get(Calendar.YEAR);
        int month = now.get(Calendar.MONTH) + 1;
        int day = now.get(Calendar.DAY_OF_MONTH);

        double jd = julianDate(year, month, day) - LNG_HASANABAD / 360.0;
        double[] spMid = sunPosition(jd + 0.5);
        double dhuhr = fixHour(12.0 + TZ_IRAN - LNG_HASANABAD / 15.0 - spMid[1]);

        double[] spFajr = sunPosition(jd + 0.2);
        double fajr = fixHour(dhuhr - computeHourAngle(LAT_HASANABAD, spFajr[0], 17.7));

        double[] spSunrise = sunPosition(jd + 0.28);
        double sunrise = fixHour(dhuhr - computeHourAngle(LAT_HASANABAD, spSunrise[0], 0.833));

        double[] spMaghrib = sunPosition(jd + 0.78);
        double maghrib = fixHour(dhuhr + computeHourAngle(LAT_HASANABAD, spMaghrib[0], 4.5));

        double currentHours = now.get(Calendar.HOUR_OF_DAY) + now.get(Calendar.MINUTE) / 60.0;

        String activeKey;
        String nextHeaderLabel;
        String nextShortName;
        String nextCollapsedLabel;
        double nextHour;
        boolean tomorrow = false;

        if (currentHours < fajr) {
            activeKey = "fajr";
            nextHeaderLabel = "اذان بعدی";
            nextShortName = "صبح";
            nextCollapsedLabel = "اذان صبح";
            nextHour = fajr;
        } else if (currentHours < dhuhr) {
            activeKey = "dhuhr";
            nextHeaderLabel = "اذان بعدی";
            nextShortName = "ظهر";
            nextCollapsedLabel = "اذان ظهر";
            nextHour = dhuhr;
        } else if (currentHours < maghrib) {
            activeKey = "maghrib";
            nextHeaderLabel = "اذان بعدی";
            nextShortName = "مغرب";
            nextCollapsedLabel = "اذان مغرب";
            nextHour = maghrib;
        } else {
            double[] spMidNext = sunPosition(jd + 1.5);
            double dhuhrNext = fixHour(12.0 + TZ_IRAN - LNG_HASANABAD / 15.0 - spMidNext[1]);
            double[] spFajrNext = sunPosition(jd + 1.2);
            double fajrNext = fixHour(dhuhrNext - computeHourAngle(LAT_HASANABAD, spFajrNext[0], 17.7));
            activeKey = "fajr";
            nextHeaderLabel = "صبح فردا";
            nextShortName = "اذان";
            nextCollapsedLabel = "صبح فردا";
            nextHour = fajrNext;
            tomorrow = true;
        }

        Calendar trigger = (Calendar) now.clone();
        if (tomorrow) trigger.add(Calendar.DAY_OF_YEAR, 1);
        int nextTotalMinutes = (int) Math.round(fixHour(nextHour) * 60.0);
        trigger.set(Calendar.HOUR_OF_DAY, (nextTotalMinutes / 60) % 24);
        trigger.set(Calendar.MINUTE, nextTotalMinutes % 60);
        trigger.set(Calendar.SECOND, 0);
        trigger.set(Calendar.MILLISECOND, 0);
        trigger.add(Calendar.MINUTE, 1);

        long triggerMs = trigger.getTimeInMillis();
        if (triggerMs <= now.getTimeInMillis() + 60_000L) {
            triggerMs = now.getTimeInMillis() + 60_000L;
        }

        return new PrayerInfo(
            toPersianDigits(formatHours(fajr)),
            toPersianDigits(formatHours(sunrise)),
            toPersianDigits(formatHours(dhuhr)),
            toPersianDigits(formatHours(maghrib)),
            activeKey,
            nextHeaderLabel,
            nextShortName,
            nextCollapsedLabel,
            toPersianDigits(formatHours(nextHour)),
            triggerMs
        );
    }

    private static double julianDate(int year, int month, int day) {
        if (month <= 2) {
            year -= 1;
            month += 12;
        }
        int a = year / 100;
        int b = 2 - a + (a / 4);
        return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + b - 1524.5;
    }

    private static double[] sunPosition(double jd) {
        double d = jd - 2451545.0;
        double g = fixAngle(357.529 + 0.98560028 * d);
        double q = fixAngle(280.459 + 0.98564736 * d);
        double l = fixAngle(q + 1.915 * Math.sin(Math.toRadians(g)) + 0.020 * Math.sin(Math.toRadians(2.0 * g)));
        double e = 23.439 - 0.00000036 * d;
        double ra = Math.toDegrees(Math.atan2(Math.cos(Math.toRadians(e)) * Math.sin(Math.toRadians(l)), Math.cos(Math.toRadians(l)))) / 15.0;
        double eqTime = q / 15.0 - fixHour(ra);
        double decl = Math.toDegrees(Math.asin(Math.sin(Math.toRadians(e)) * Math.sin(Math.toRadians(l))));
        return new double[]{decl, eqTime};
    }

    private static double computeHourAngle(double lat, double decl, double angle) {
        double term = (-Math.sin(Math.toRadians(angle)) - Math.sin(Math.toRadians(lat)) * Math.sin(Math.toRadians(decl)))
            / (Math.cos(Math.toRadians(lat)) * Math.cos(Math.toRadians(decl)));
        double clamped = Math.max(-1.0, Math.min(1.0, term));
        return Math.toDegrees(Math.acos(clamped)) / 15.0;
    }

    private static double fixAngle(double a) {
        return a - 360.0 * Math.floor(a / 360.0);
    }

    private static double fixHour(double a) {
        return a - 24.0 * Math.floor(a / 24.0);
    }

    private static String formatHours(double hours) {
        int totalMinutes = (int) Math.round(fixHour(hours) * 60.0);
        int h = (totalMinutes / 60) % 24;
        int m = totalMinutes % 60;
        return String.format("%02d:%02d", h, m);
    }

    public static int[] gregorianToHijri(int gy, int gm, int gd) {
        int jd = (int) Math.round(julianDate(gy, gm, gd) + 0.5);
        int l = jd - 1948440 + 10632;
        int n = (l - 1) / 10631;
        l = l - 10631 * n + 354;
        int j = ((10985 - l) / 5316) * ((50 * l) / 17719) + (l / 5670) * ((43 * l) / 15238);
        l = l - ((30 - j) / 15) * ((17719 * j) / 50) - (j / 16) * ((15238 * j) / 43) + 29;
        int hm = (24 * l) / 709;
        int hd = l - (709 * hm) / 24;
        int hy = 30 * n + j - 30;
        return new int[]{hy, hm, hd};
    }

    private static IconCompat createDayNumberIcon(String persianDay) {
        int size = 96;
        Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        textPaint.setColor(Color.WHITE);
        textPaint.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
        textPaint.setTextAlign(Paint.Align.CENTER);
        textPaint.setTextSize(persianDay.length() > 1 ? 64f : 74f);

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
