package cn.ylf.jiuda;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.drawable.GradientDrawable;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

@SuppressWarnings("deprecation")
public final class MainActivity extends Activity {
    private static final Uri SERVER = Uri.parse("https://101.37.210.254/");
    private static final int CREAM = 0xfffbf8f3;
    private static final int INK = 0xff301f23;
    private static final int WINE = 0xff9c1e3b;
    private static final int PICK_FILE = 10;
    private static final int ALLOW_CAMERA = 11;
    private static final int ALLOW_CAMERA_FOR_FILE = 12;
    private static final int SAVE_QR = 15;
    private byte[] pendingQr;
    private static final int ALLOW_LOCATION = 13;
    private static final int ALLOW_NOTIFICATIONS = 14;
    private static final String LOCATION_PATH = "/__jiuda_android_location";
    private static final String NOTIFY_CHANNEL_ID = "jiuda_social_alerts";
    private static final String EXTRA_ROUTE = "jiuda_route";
    private String pendingRoute;
    private int notifySeq = 1;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private LocationListener locationListener;
    private boolean locationBusy;
    private boolean locationAsked;
    private int locationAttempt;
    private String locationPoint = "null";
    private final Runnable locationTimeout = () -> finishLocation(null, "暂时无法定位，请检查系统定位或手动选择城市。");

    private WebView web;
    private LinearLayout failure;
    private TextView details;
    private ValueCallback<Uri[]> pendingFile;
    private PermissionRequest pendingCamera;

    @Override
    public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(CREAM);

        FrameLayout content = new FrameLayout(this);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        web = new WebView(this);
        web.setBackgroundColor(CREAM);
        content.addView(web, new FrameLayout.LayoutParams(-1, -1));
        configureWebView();

        failure = new LinearLayout(this);
        failure.setOrientation(LinearLayout.VERTICAL);
        failure.setGravity(Gravity.CENTER);
        failure.setPadding(dp(23), dp(12), dp(23), dp(12));
        failure.setBackgroundColor(CREAM);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.mipmap.ic_jiuda);
        failure.addView(logo, dp(72), dp(72));
        TextView error = new TextView(this);
        error.setPadding(0, dp(20), 0, 0);
        error.setText("暂时连不上酒搭服务");
        error.setTextSize(23);
        error.setTextColor(INK);
        failure.addView(error);
        details = new TextView(this);
        details.setText("请检查网络连接，稍后再试。");
        details.setTextColor(0xff776868);
        details.setPadding(0, dp(10), 0, dp(24));
        details.setGravity(Gravity.CENTER);
        failure.addView(details);
        Button retry = button("重试连接");
        retry.setOnClickListener(view -> openHome());
        failure.addView(retry, dp(162), dp(48));
        content.addView(failure, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        createNotifyChannel();
        captureRoute(getIntent());

        if (saved == null || web.restoreState(saved) == null) openHome();
        else failure.setVisibility(View.GONE);
    }

    private void configureWebView() {
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setUserAgentString(settings.getUserAgentString() + " JiudaApp/2.4");
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(new NotifyBridge(), "JiudaNotify");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (request.isForMainFrame() && sameOrigin(target) && LOCATION_PATH.equals(target.getPath())) {
                    startLocation(!"1".equals(target.getQueryParameter("auto")));
                    return true;
                }
                if (request.isForMainFrame() && sameOrigin(target)
                        && "/__jiuda_save_qr".equals(target.getPath())) {
                    requestQrSave();
                    return true;
                }
                if (sameOrigin(target) && !"/admin".equals(target.getPath())) return false;
                if (request.isForMainFrame() && (request.hasGesture() || sameOrigin(target))) {
                    openExternal(target);
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (!sameOrigin(Uri.parse(url))) return;
                flushPendingRoute();
                // Older deployed pages can still open the native permission flow.
                view.evaluateJavascript("if (!window.jiudaLocationResult && !window.jiudaLegacyLocation) {"
                        + "window.jiudaLegacyLocation = true;"
                        + "document.addEventListener('click', function(e) {"
                        + "if (!e.target.closest('[data-geo-city]')) return;"
                        + "e.preventDefault(); e.stopImmediatePropagation();"
                        + "location.href='" + LOCATION_PATH + "'; }, true); }", null);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showFailure(error.getDescription().toString());
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse error) {
                if (request.isForMainFrame()) showFailure("HTTP " + error.getStatusCode());
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel();
                if (SERVER.equals(Uri.parse(error.getUrl()))) showFailure("HTTPS 证书校验失败");
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingFile != null) pendingFile.onReceiveValue(null);
                pendingFile = callback;
                if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, ALLOW_CAMERA_FOR_FILE);
                    return true;
                }
                launchVideoChooser(true);
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> askCamera(request));
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingCamera == request) pendingCamera = null;
            }
        });
    }

    private void startLocation(boolean interactive) {
        if (locationBusy) return;
        locationBusy = true;
        locationPoint = "null";
        if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            if (!interactive && locationAsked) {
                locationBusy = false;
                return;
            }
            locationAsked = true;
            requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, ALLOW_LOCATION);
            return;
        }
        readCityLocation(interactive);
    }

    private void readCityLocation(boolean interactive) {
        LocationManager manager = getSystemService(LocationManager.class);
        String provider = LocationManager.NETWORK_PROVIDER;
        if (manager == null || !manager.isProviderEnabled(provider)) {
            finishLocation(null, interactive ? "请打开系统定位，或手动选择城市。" : null);
            return;
        }
        int attempt = ++locationAttempt;
        handler.postDelayed(locationTimeout, 15000);
        locationListener = point -> {
            if (!point.hasAccuracy() || point.getAccuracy() > 10000) return;
            stopLocationUpdates();
            locationPoint = "{latitude:" + point.getLatitude() + ",longitude:"
                    + point.getLongitude() + ",accuracy:" + point.getAccuracy() + "}";
            if (!Geocoder.isPresent()) {
                finishLocation(null, null);
                return;
            }
            new Thread(() -> {
                String city = null;
                try {
                    List<Address> addresses = new Geocoder(this, Locale.SIMPLIFIED_CHINESE)
                            .getFromLocation(point.getLatitude(), point.getLongitude(), 1);
                    if (addresses != null && !addresses.isEmpty()) {
                        Address address = addresses.get(0);
                        city = address.getLocality();
                        if (city == null && "CN".equals(address.getCountryCode())) {
                            String area = address.getAdminArea();
                            if (area != null && area.matches("北京(市)?|上海(市)?|重庆(市)?|天津(市)?")) city = area;
                        }
                    }
                } catch (IOException | IllegalArgumentException ignored) {
                    // A device without a responding geocoder can still switch city manually.
                }
                String resolved = city;
                runOnUiThread(() -> {
                    if (!locationBusy || attempt != locationAttempt || isDestroyed()) return;
                    finishLocation(resolved, resolved == null && interactive ? "无法识别所在城市，请手动选择。" : null);
                });
            }, "jiuda-city-lookup").start();
        };
        try {
            manager.requestLocationUpdates(provider, 1000, 0, locationListener, getMainLooper());
        } catch (SecurityException | IllegalArgumentException e) {
            finishLocation(null, interactive ? "无法读取定位，请手动选择城市。" : null);
        }
    }

    private void stopLocationUpdates() {
        if (locationListener == null) return;
        LocationManager manager = getSystemService(LocationManager.class);
        if (manager != null) manager.removeUpdates(locationListener);
        locationListener = null;
    }

    private void finishLocation(String city, String error) {
        handler.removeCallbacks(locationTimeout);
        stopLocationUpdates();
        locationBusy = false;
        if (web == null || web.getUrl() == null || !sameOrigin(Uri.parse(web.getUrl()))) return;
        String clean = city == null ? "" : city.trim().replaceFirst("市$", "");
        String message = error == null ? "" : error;
        web.evaluateJavascript("if (window.jiudaLocationResult) window.jiudaLocationResult("
                + JSONObject.quote(clean) + "," + JSONObject.quote(message) + "," + locationPoint + ");"
                + "else if (" + JSONObject.quote(clean) + " && typeof setCity==='function') setCity("
                + JSONObject.quote(clean) + ");"
                + "else if (" + JSONObject.quote(message) + " && typeof toast==='function') toast("
                + JSONObject.quote(message) + ");", null);
    }

    private void askCamera(PermissionRequest request) {
        if (!sameOrigin(request.getOrigin()) || !"https".equals(SERVER.getScheme()) ||
                !java.util.Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            return;
        }
        if (pendingCamera != null) pendingCamera.deny();
        pendingCamera = request;
        requestPermissions(new String[]{Manifest.permission.CAMERA}, ALLOW_CAMERA);
    }

    private void launchVideoChooser(boolean allowCamera) {
        Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        picker.addCategory(Intent.CATEGORY_OPENABLE);
        picker.setType("video/*");
        Intent target = picker;
        if (allowCamera) {
            Intent capture = new Intent(MediaStore.ACTION_VIDEO_CAPTURE);
            if (capture.resolveActivity(getPackageManager()) != null) {
                Intent chooser = Intent.createChooser(picker, "选择或拍摄视频");
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{capture});
                target = chooser;
            }
        }
        try {
            startActivityForResult(target, PICK_FILE);
        } catch (ActivityNotFoundException e) {
            if (pendingFile != null) {
                pendingFile.onReceiveValue(null);
                pendingFile = null;
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(code, permissions, grants);
        if (code == ALLOW_LOCATION) {
            if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED) readCityLocation(true);
            else finishLocation(null, "定位权限未开启，你可以手动选择城市。");
            return;
        }
        if (code == ALLOW_CAMERA_FOR_FILE) {
            if (pendingFile != null) {
                launchVideoChooser(grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED);
            }
            return;
        }
        if (code != ALLOW_CAMERA || pendingCamera == null) return;
        PermissionRequest request = pendingCamera;
        pendingCamera = null;
        if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED && sameOrigin(request.getOrigin())) {
            request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else {
            request.deny();
        }
    }

    // Read only the invitation image from the current first-party page.
    private void requestQrSave() {
        if (pendingQr != null || web.getUrl() == null || !sameOrigin(Uri.parse(web.getUrl()))) return;
        web.evaluateJavascript("window.jiudaQrPng?.() || ''", value -> {
            if (value == null || value.length() > 1500000 || !value.startsWith("\"data:image/png;base64,")) return;
            try {
                String encoded = value.substring(value.indexOf(',') + 1, value.length() - 1);
                pendingQr = android.util.Base64.decode(encoded, android.util.Base64.DEFAULT);
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("image/png")
                        .putExtra(Intent.EXTRA_TITLE, "酒搭邀请二维码.png");
                startActivityForResult(save, SAVE_QR);
            } catch (IllegalArgumentException | ActivityNotFoundException e) {
                pendingQr = null;
                android.widget.Toast.makeText(this, "无法打开保存窗口", android.widget.Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == SAVE_QR) {
            byte[] image = pendingQr;
            pendingQr = null;
            if (result != RESULT_OK || data == null || data.getData() == null || image == null) return;
            Uri destination = data.getData();
            new Thread(() -> {
                try (java.io.OutputStream out = getContentResolver().openOutputStream(destination)) {
                    if (out == null) throw new IOException();
                    out.write(image);
                } catch (IOException | SecurityException error) {
                    runOnUiThread(() -> android.widget.Toast.makeText(this, "二维码保存失败", android.widget.Toast.LENGTH_SHORT).show());
                    return;
                }
                runOnUiThread(() -> android.widget.Toast.makeText(this, "二维码已保存", android.widget.Toast.LENGTH_SHORT).show());
            }, "save-invite").start();
            return;
        }
        if (code != PICK_FILE || pendingFile == null) return;
        ValueCallback<Uri[]> callback = pendingFile;
        pendingFile = null;
        Uri selected = result == RESULT_OK && data != null ? data.getData() : null;
        callback.onReceiveValue(selected == null ? null : new Uri[]{selected});
    }

    private boolean sameOrigin(Uri target) {
        return target.getHost() != null && target.getHost().equalsIgnoreCase(SERVER.getHost()) &&
                SERVER.getScheme().equals(target.getScheme()) && effectivePort(SERVER) == effectivePort(target);
    }

    private static int effectivePort(Uri address) {
        return address.getPort() >= 0 ? address.getPort() : ("https".equals(address.getScheme()) ? 443 : 80);
    }

    private void openExternal(Uri address) {
        String scheme = address.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme) && !"tel".equals(scheme)) return;
        try {
            startActivity(new Intent("tel".equals(scheme) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, address));
        } catch (ActivityNotFoundException ignored) {
            showFailure();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null && web.getUrl() != null && sameOrigin(Uri.parse(web.getUrl()))) {
            web.evaluateJavascript("window.dispatchEvent(new Event('jiuda-resume'))", null);
        }
    }

    private void openHome() {
        failure.setVisibility(View.GONE);
        web.stopLoading();
        web.loadUrl(SERVER.toString());
    }

    private void showFailure() {
        showFailure("请检查网络连接，稍后再试。");
    }

    private void showFailure(String reason) {
        details.setText(SERVER.toString() + "\n" + reason);
        failure.setVisibility(View.VISIBLE);
    }

    private Button button(String text) {
        Button button = new Button(this, null, android.R.attr.borderlessButtonStyle);
        button.setText(text);
        GradientDrawable background = new GradientDrawable();
        background.setColor(WINE);
        background.setCornerRadius(dp(24));
        button.setBackground(background);
        button.setTextColor(0xffffffff);
        button.setAllCaps(false);
        return button;
    }

    private int dp(int amount) {
        return Math.round(amount * getResources().getDisplayMetrics().density);
    }

    private void createNotifyChannel() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(
                NOTIFY_CHANNEL_ID, "酒搭互动提醒", NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("好友申请、入局审核与新酒局提醒");
        manager.createNotificationChannel(channel);
    }

    private void captureRoute(Intent intent) {
        if (intent == null) return;
        String r = intent.getStringExtra(EXTRA_ROUTE);
        if (r != null && !r.isEmpty()) pendingRoute = r;
    }

    private void flushPendingRoute() {
        if (pendingRoute == null || pendingRoute.isEmpty() || web == null) return;
        String routeToOpen = pendingRoute;
        pendingRoute = null;
        web.evaluateJavascript("if (typeof go==='function') go(" + JSONObject.quote(routeToOpen)
                + "); else location.hash=" + JSONObject.quote(routeToOpen) + ";", null);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureRoute(intent);
        flushPendingRoute();
    }

    private final class NotifyBridge {
        @JavascriptInterface
        public void requestPermission() {
            if (Build.VERSION.SDK_INT >= 33 &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(
                        new String[]{Manifest.permission.POST_NOTIFICATIONS}, ALLOW_NOTIFICATIONS));
            }
        }

        @JavascriptInterface
        public void notify(String title, String body, String route) {
            if (Build.VERSION.SDK_INT >= 33 &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager == null) return;
            Intent intent = new Intent(MainActivity.this, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            if (route != null && !route.isEmpty()) intent.putExtra(EXTRA_ROUTE, route);
            PendingIntent pi = PendingIntent.getActivity(
                    MainActivity.this, notifySeq, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification notice = new Notification.Builder(MainActivity.this, NOTIFY_CHANNEL_ID)
                    .setSmallIcon(R.mipmap.ic_jiuda)
                    .setContentTitle(title == null || title.isEmpty() ? "酒搭提醒" : title)
                    .setContentText(body == null ? "" : body)
                    .setAutoCancel(true)
                    .setContentIntent(pi)
                    .build();
            manager.notify(notifySeq++, notice);
        }
    }

    @Override
    public void onBackPressed() {
        if (failure.getVisibility() != View.VISIBLE && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(locationTimeout);
        stopLocationUpdates();
        locationBusy = false;
        if (pendingFile != null) pendingFile.onReceiveValue(null);
        if (pendingCamera != null) pendingCamera.deny();
        web.destroy();
        super.onDestroy();
    }
}
