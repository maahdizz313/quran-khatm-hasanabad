package ir.hasanabad.noora;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

import java.io.InputStream;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new NooraNativeBridge(this), "NooraNative");
            this.bridge.setWebViewClient(new BridgeWebViewClient(this.bridge) {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    WebResourceResponse response = super.shouldInterceptRequest(view, request);
                    if (response == null && request != null && request.getUrl() != null) {
                        String host = request.getUrl().getHost();
                        if ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host)) {
                            try {
                                InputStream is = getAssets().open("public/index.html");
                                return new WebResourceResponse("text/html", "UTF-8", is);
                            } catch (Exception ignored) {
                            }
                        }
                    }
                    return response;
                }

                @Override
                public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                    if (request != null && request.isForMainFrame()) {
                        view.loadUrl("file:///android_asset/public/index.html");
                        return;
                    }
                    super.onReceivedError(view, request, error);
                }
            });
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
}