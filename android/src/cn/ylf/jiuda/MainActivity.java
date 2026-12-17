package cn.ylf.jiuda;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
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
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

@SuppressWarnings("deprecation")
public final class MainActivity extends Activity {
    private static final String DEFAULT_SERVER = "https://10.226.57.140:8765/";
    private static final int CREAM = 0xfff7f2ef;
    private static final int INK = 0xff331e25;
    private static final int PICK_FILE = 10;
    private static final int ALLOW_CAMERA = 11;
    private static final int ALLOW_CAMERA_FOR_FILE = 12;

    private WebView web;
    private LinearLayout failure;
    private Uri server;
    private ValueCallback<Uri[]> pendingFile;
    private PermissionRequest pendingCamera;

    @Override
    public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(CREAM);
        getWindow().setNavigationBarColor(CREAM);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        server = Uri.parse(getPreferences(MODE_PRIVATE).getString("server", DEFAULT_SERVER));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(CREAM);

        LinearLayout toolbar = new LinearLayout(this);
        toolbar.setGravity(Gravity.CENTER_VERTICAL);
        toolbar.setPadding(dp(13), 0, dp(11), 0);
        TextView label = new TextView(this);
        label.setText("酒搭");
        label.setTextSize(17);
        label.setTextColor(INK);
        label.setTypeface(null, android.graphics.Typeface.BOLD);
        toolbar.addView(label, new LinearLayout.LayoutParams(0, -2, 1));
        Button settings = button("连接设置");
        settings.setOnClickListener(view -> editServer());
        toolbar.addView(settings);
        root.addView(toolbar, new LinearLayout.LayoutParams(-1, dp(45)));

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
        TextView error = new TextView(this);
        error.setText("暂时连不上酒搭服务");
        error.setTextSize(23);
        error.setTextColor(INK);
        failure.addView(error);
        TextView details = new TextView(this);
        details.setText("请确认服务正在运行。使用局域网地址时，手机和电脑需要连接同一 Wi-Fi。");
        details.setPadding(0, dp(10), 0, dp(16));
        details.setGravity(Gravity.CENTER);
        failure.addView(details);
        Button retry = button("重试连接");
        retry.setOnClickListener(view -> openHome());
        failure.addView(retry);
        content.addView(failure, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        if (saved == null || web.restoreState(saved) == null) openHome();
        else failure.setVisibility(View.GONE);
    }

    private void configureWebView() {
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (sameOrigin(target) && !"/admin".equals(target.getPath())) return false;
                if (request.isForMainFrame() && (request.hasGesture() || sameOrigin(target))) {
                    openExternal(target);
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showFailure();
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse error) {
                if (request.isForMainFrame()) showFailure();
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                Uri target = Uri.parse(error.getUrl());
                if (sameOrigin(target) && privateIpv4(target.getHost())) {
                    handler.proceed();
                } else {
                    handler.cancel();
                    showFailure();
                }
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

    private void askCamera(PermissionRequest request) {
        if (!sameOrigin(request.getOrigin()) || !"https".equals(server.getScheme()) ||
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

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PICK_FILE || pendingFile == null) return;
        ValueCallback<Uri[]> callback = pendingFile;
        pendingFile = null;
        Uri selected = result == RESULT_OK && data != null ? data.getData() : null;
        callback.onReceiveValue(selected == null ? null : new Uri[]{selected});
    }

    private void editServer() {
        EditText input = new EditText(this);
        input.setSingleLine();
        input.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_URI);
        input.setText(server.toString());
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("酒搭服务地址")
                .setMessage("可填写 HTTPS 地址，或同一 Wi-Fi 下的局域网 HTTP 地址。")
                .setView(input)
                .setNegativeButton("取消", null)
                .setPositiveButton("连接", null)
                .create();
        dialog.setOnShowListener(ignored -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(view -> {
            Uri candidate = parseServer(input.getText().toString().trim());
            if (candidate == null) {
                input.setError("请输入服务器根地址，例如 https://example.com");
                return;
            }
            server = candidate;
            getPreferences(MODE_PRIVATE).edit().putString("server", candidate.toString()).apply();
            dialog.dismiss();
            openHome();
        }));
        dialog.show();
    }

    private static Uri parseServer(String value) {
        try {
            java.net.URI parsed = new java.net.URI(value);
            String host = parsed.getHost();
            String scheme = parsed.getScheme();
            String path = parsed.getPath();
            if (host == null || parsed.getUserInfo() != null || parsed.getQuery() != null ||
                    parsed.getFragment() != null || (path != null && !path.isEmpty() && !"/".equals(path)) ||
                    parsed.getPort() == 0 || parsed.getPort() > 65535) return null;
            if (!"https".equals(scheme) && !("http".equals(scheme) && privateIpv4(host))) return null;
            return Uri.parse(scheme + "://" + parsed.getRawAuthority() + "/");
        } catch (java.net.URISyntaxException error) {
            return null;
        }
    }

    private static boolean privateIpv4(String host) {
        String[] octets = host.split("\\.");
        if (octets.length != 4) return false;
        int[] bytes = new int[4];
        for (int i = 0; i < bytes.length; i++) {
            if (!octets[i].matches("[0-9]{1,3}")) return false;
            bytes[i] = Integer.parseInt(octets[i]);
            if (bytes[i] > 255) return false;
        }
        return bytes[0] == 10 || bytes[0] == 127 || (bytes[0] == 192 && bytes[1] == 168) ||
                (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31);
    }

    private boolean sameOrigin(Uri target) {
        return target.getHost() != null && target.getHost().equalsIgnoreCase(server.getHost()) &&
                server.getScheme().equals(target.getScheme()) && effectivePort(server) == effectivePort(target);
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

    private void openHome() {
        failure.setVisibility(View.GONE);
        web.stopLoading();
        web.loadUrl(server.toString());
    }

    private void showFailure() {
        failure.setVisibility(View.VISIBLE);
    }

    private Button button(String text) {
        Button button = new Button(this, null, android.R.attr.borderlessButtonStyle);
        button.setText(text);
        button.setTextColor(0xff812f48);
        button.setAllCaps(false);
        return button;
    }

    private int dp(int amount) {
        return Math.round(amount * getResources().getDisplayMetrics().density);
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
        if (pendingFile != null) pendingFile.onReceiveValue(null);
        if (pendingCamera != null) pendingCamera.deny();
        web.destroy();
        super.onDestroy();
    }
}
