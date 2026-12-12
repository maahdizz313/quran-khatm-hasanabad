package ir.hasanabad.noora;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    private static final String RENDER_URL = "https://quran-khatm-hasanabad.onrender.com";
    private static final String PARSPACK_URL = "https://khatmshahidan.apps.teh11.abrhapaas.com";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.setBackgroundColor(Color.parseColor("#090215"));

            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);

            webView.addJavascriptInterface(new NooraNativeBridge(this), "NooraNative");

            webView.setWebViewClient(new BridgeWebViewClient(this.bridge) {
                @Override
                public void onPageStarted(WebView view, String url, Bitmap favicon) {
                    if (url != null && (url.startsWith("https://localhost") || url.startsWith("http://localhost"))) {
                        view.stopLoading();
                        view.loadUrl(RENDER_URL);
                        return;
                    }
                    super.onPageStarted(view, url, favicon);
                }

                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    if (request != null && request.getUrl() != null) {
                        String url = request.getUrl().toString();
                        if (url.startsWith("external:")) {
                            String target = url.substring("external:".length());
                            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(target));
                            startActivity(intent);
                            return true;
                        }
                        if (url.startsWith("https://localhost") || url.startsWith("http://localhost")) {
                            view.loadUrl(RENDER_URL);
                            return true;
                        }
                    }
                    return super.shouldOverrideUrlLoading(view, request);
                }

                @Override
                public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                    if (request != null && request.isForMainFrame()) {
                        String failingUrl = (request.getUrl() != null) ? request.getUrl().toString() : "";
                        if (failingUrl.startsWith("https://localhost") || failingUrl.startsWith("http://localhost")) {
                            view.post(() -> view.loadUrl(RENDER_URL));
                            return;
                        }
                        String desc = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && error != null && error.getDescription() != null)
                            ? error.getDescription().toString()
                            : "ERR_CONNECTION_FAILED";
                        showFallbackPanel(view, failingUrl, desc);
                        return;
                    }
                    super.onReceivedError(view, request, error);
                }

                @Override
                public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
                    if (request != null && request.isForMainFrame() && errorResponse != null && errorResponse.getStatusCode() >= 500) {
                        String failingUrl = (request.getUrl() != null) ? request.getUrl().toString() : "UNKNOWN_URL";
                        showFallbackPanel(view, failingUrl, "HTTP_" + errorResponse.getStatusCode());
                        return;
                    }
                    super.onReceivedHttpError(view, request, errorResponse);
                }
            });

            webView.loadUrl(RENDER_URL);
        }

        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    1001
                );
            }
        }

        DailyAlarmReceiver.startCalendarServiceSafely(this);
        DailyAlarmReceiver.scheduleMidnightRefresh(this);
        DailyAlarmReceiver.scheduleDailyReminder(this);
    }

    private void showFallbackPanel(WebView view, String failingUrl, String errorCode) {
        String html = "<!DOCTYPE html><html lang='fa' dir='rtl'><head><meta charset='UTF-8'>"
            + "<meta name='viewport' content='width=device-width,initial-scale=1.0'>"
            + "<style>"
            + "body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;"
            + "background:#090215;color:#f8fafc;font-family:Tahoma,sans-serif;padding:20px;text-align:center;}"
            + ".card{max-width:360px;width:100%;background:rgba(255,255,255,0.06);border:1px solid rgba(251,191,36,0.45);"
            + "border-radius:24px;padding:24px 18px;}"
            + "h1{color:#fbbf24;font-size:19px;margin:0 0 10px;}"
            + "p{color:#cbd5e1;font-size:13px;line-height:1.8;margin:0 0 14px;}"
            + ".err{font-size:11px;color:#fde68a;background:rgba(0,0,0,0.4);padding:8px;border-radius:10px;margin-bottom:16px;direction:ltr;word-break:break-all;}"
            + "a{display:block;text-decoration:none;border-radius:14px;padding:12px;font-weight:bold;font-size:13.5px;margin-bottom:10px;}"
            + ".p{background:#f59e0b;color:#090215;}"
            + ".s{background:rgba(255,255,255,0.1);color:#f8fafc;border:1px solid rgba(255,255,255,0.2);}"
            + "</style></head><body><div class='card'>"
            + "<h1>🕌 سامانه نورا</h1>"
            + "<p>اتصال به سرور برقرار نشد. جزئیات آدرس و خطا:</p>"
            + "<div class='err'>" + failingUrl + "<br/>" + errorCode + "</div>"
            + "<a class='p' href='" + RENDER_URL + "'>تلاش مجدد (سرور اصلی و بازی سفیران)</a>"
            + "<a class='s' href='" + PARSPACK_URL + "'>ورود سریع از سرور داخلی ایران</a>"
            + "<a class='s' href='external:" + RENDER_URL + "'>باز کردن مستقیم در مرورگر گوشی</a>"
            + "</div></body></html>";

        view.post(() -> view.loadDataWithBaseURL("file:///android_asset/public/", html, "text/html", "UTF-8", null));
    }
}