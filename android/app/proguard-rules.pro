-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable

# محافظت از هسته و پلاگین‌های Capacitor برای خواندن صحیح تنظیمات سرور
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }

# محافظت از کلاس‌های برنامه و پل ارتباطی جاوااسکریپت نوار وضعیت
-keep class ir.hasanabad.noora.** { *; }
-keepclassmembers class ir.hasanabad.noora.NooraNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}

-dontwarn com.getcapacitor.**
-dontwarn org.apache.cordova.**