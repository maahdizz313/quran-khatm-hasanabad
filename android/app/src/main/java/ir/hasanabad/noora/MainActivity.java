package ir.hasanabad.noora;
import android.view.ViewGroup;
import androidx.core.view.ViewCompat;
import android.view.View;

import android.content.pm.ActivityInfo;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    // __NOORA_NOTIF_ROUTES__
    private String pendingNooraRoute = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        applyNooraSystemUi();
        cachedSafeTopDp = computeSafeTopInsetDp(getWindow() != null ? getWindow().getDecorView() : null);
        extractNooraRoute(getIntent());

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.setBackgroundColor(Color.parseColor("#06131E"));

            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setAllowFileAccess(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setUserAgentString(settings.getUserAgentString() + " NooraAndroidApp/1.0");

            webView.addJavascriptInterface(new NooraNativeBridge(this), "NooraNative");

            webView.setWebViewClient(new BridgeWebViewClient(this.bridge) {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    if (request != null && request.getUrl() != null) {
                        Uri uri = request.getUrl();
                        String host = uri.getHost();
                        if (host != null && !host.equalsIgnoreCase("localhost") && !host.equalsIgnoreCase("127.0.0.1")) {
                            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                            startActivity(intent);
                            return true;
                        }
                        return false;
                    }
                    return super.shouldOverrideUrlLoading(view, request);
                }
            
                @Override
                public void onPageFinished(WebView view, String url) {
                    super.onPageFinished(view, url);
                    pushSafeTopInsetToWebView(view);
                    navigateToPendingRoute(view);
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

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView wv = (bridge != null) ? bridge.getWebView() : null;
                if (wv != null) {
                    wv.evaluateJavascript(
                        "(function(){ return typeof window.__nooraHandleBack === 'function' ? window.__nooraHandleBack() : false; })()",
                        value -> {
                            if (!"true".equals(value)) {
                                moveTaskToBack(true);
                            }
                        }
                    );
                } else {
                    moveTaskToBack(true);
                }
            }
        });

        DailyAlarmReceiver.startCalendarServiceSafely(this);
        DailyAlarmReceiver.scheduleMidnightRefresh(this);
        DailyAlarmReceiver.scheduleDailyReminder(this);
    }

    @Override
    public void onResume() {
        super.onResume();
        applyNooraSystemUi();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyNooraSystemUi();
        }
    }

    // __NOORA_PORTRAIT_IMMERSIVE__
    // __NOORA_EDGE_TO_EDGE_CUTOUT__
    @SuppressWarnings("deprecation")
    private void applyNooraSystemUi() {
        if (getWindow() == null || getWindow().getDecorView() == null) return;

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        WindowManager.LayoutParams lp = getWindow().getAttributes();
        int targetCutout = lp.layoutInDisplayCutoutMode;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            targetCutout = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            targetCutout = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        if (lp.layoutInDisplayCutoutMode != targetCutout) {
            lp.layoutInDisplayCutoutMode = targetCutout;
            getWindow().setAttributes(lp);
        }

        getWindow().getDecorView().setBackgroundColor(0xFF06131E);
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
        }

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    
        getWindow().getDecorView().post(this::ensureEdgeToEdgeWebView);
    }

    public static volatile int cachedSafeTopDp = 0;

    private int computeSafeTopInsetDp(View targetView) {
        int topPx = 0;
        if (targetView != null) {
            WindowInsetsCompat rootInsets = ViewCompat.getRootWindowInsets(targetView);
            if (rootInsets != null) {
                topPx = Math.max(
                    topPx,
                    rootInsets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.statusBars()).top
                );
                topPx = Math.max(
                    topPx,
                    rootInsets.getInsets(WindowInsetsCompat.Type.displayCutout()).top
                );
                if (rootInsets.getDisplayCutout() != null) {
                    topPx = Math.max(topPx, rootInsets.getDisplayCutout().getSafeInsetTop());
                }
            }
        }
        int resId = getResources().getIdentifier("status_bar_height", "dimen", "android");
        if (resId > 0) {
            topPx = Math.max(topPx, getResources().getDimensionPixelSize(resId));
        }
        float density = getResources().getDisplayMetrics().density;
        if (density <= 0f) density = 1f;
        int dp = (int) Math.ceil(topPx / density);
        return Math.max(0, Math.min(dp, 80));
    }

    private void pushSafeTopInsetToWebView(WebView webView) {
        if (webView == null) return;
        int dp = computeSafeTopInsetDp(getWindow() != null ? getWindow().getDecorView() : webView);
        cachedSafeTopDp = dp;
        final String js = "try{document.documentElement.style.setProperty('--noora-native-top','" + dp + "px');}catch(e){}";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    // __NOORA_INSET_OVERRIDE__
    private void ensureEdgeToEdgeWebView() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        final WebView webView = this.bridge.getWebView();
        final View parentView = (webView.getParent() instanceof View) ? (View) webView.getParent() : null;

        webView.setBackgroundColor(0xFF06131E);
        if (webView.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
            ViewGroup.MarginLayoutParams wlp = (ViewGroup.MarginLayoutParams) webView.getLayoutParams();
            if (wlp.topMargin != 0 || wlp.bottomMargin != 0 || wlp.leftMargin != 0 || wlp.rightMargin != 0) {
                wlp.setMargins(0, 0, 0, 0);
                webView.setLayoutParams(wlp);
            }
        }
        webView.setPadding(0, 0, 0, 0);

        if (parentView != null) {
            parentView.setBackgroundColor(0xFF06131E);
            parentView.setPadding(0, 0, 0, 0);
            ViewCompat.setOnApplyWindowInsetsListener(parentView, (v, insets) -> {
                int imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom;
                v.setPadding(0, 0, 0, imeBottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(parentView);
        }

        ViewCompat.setOnApplyWindowInsetsListener(webView, (v, insets) -> {
            if (v.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
                ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) v.getLayoutParams();
                if (lp.topMargin != 0 || lp.bottomMargin != 0 || lp.leftMargin != 0 || lp.rightMargin != 0) {
                    lp.setMargins(0, 0, 0, 0);
                    v.setLayoutParams(lp);
                }
            }
            v.setPadding(0, 0, 0, 0);
            int nextDp = computeSafeTopInsetDp(getWindow() != null ? getWindow().getDecorView() : v);
            if (nextDp != cachedSafeTopDp) {
                pushSafeTopInsetToWebView(webView);
            }
            return insets;
        });
        ViewCompat.requestApplyInsets(webView);
        pushSafeTopInsetToWebView(webView);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        extractNooraRoute(intent);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            navigateToPendingRoute(this.bridge.getWebView());
        }
    }

    private void extractNooraRoute(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra("noora_route");
        if (route == null) return;
        if (
            "/tilawat/".equals(route)
            || "/awqat/".equals(route)
            || "/shohada/".equals(route)
            || "/dua/".equals(route)
            || "/khatm/".equals(route)
            || "/".equals(route)
        ) {
            pendingNooraRoute = route;
        }
    }

    private void navigateToPendingRoute(WebView view) {
        if (view == null || pendingNooraRoute == null) return;
        final String target = pendingNooraRoute;
        pendingNooraRoute = null;
        String js = "(function(){var t='" + target + "';"
            + "var cur=(window.location.pathname||'').replace(/\\/+$/,'')||'/';"
            + "var dst=t.replace(/\\/+$/,'')||'/';"
            + "if(cur!==dst){window.location.href=window.location.origin+t;}})()";
        view.post(() -> view.evaluateJavascript(js, null));
    }
}
