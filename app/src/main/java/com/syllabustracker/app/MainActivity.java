package com.syllabustracker.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.WindowInsets;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int SAVE = 8421, OPEN = 8422;
    private WebView webView;
    private ValueCallback<Uri[]> pendingInput;
    private File pendingExport;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(true);
        webView.getSettings().setAllowContentAccess(true);
        webView.getSettings().setBlockNetworkLoads(true);
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !isAppPage(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !isAppPage(Uri.parse(url));
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingInput != null) pendingInput.onReceiveValue(null);
                pendingInput = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(pick, OPEN); }
                catch (ActivityNotFoundException e) { pendingInput.onReceiveValue(null); pendingInput = null; notifyUser("File picker unavailable"); }
                return true;
            }
        });
        webView.addJavascriptInterface(new Downloads(), "AndroidDownloads");
        webView.setBackgroundColor(0xFFF6F8F4);
        if (Build.VERSION.SDK_INT >= 35) {
            webView.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        setContentView(webView);
        if (saved != null) {
            String name = saved.getString("pendingExport");
            if (name != null && name.matches("study-export-[A-Za-z0-9-]+\\.tmp")) pendingExport = new File(getCacheDir(), name);
        }
        if (saved == null || webView.restoreState(saved) == null) webView.loadUrl("file:///android_asset/index.html");
    }

    private boolean isAppPage(Uri url) {
        if (!"file".equals(url.getScheme()) || url.getAuthority() != null && !url.getAuthority().isEmpty()) return false;
        String path = url.getPath();
        return "/android_asset/index.html".equals(path) || "/android_asset/tracker.html".equals(path) || "/android_asset/tutrix.html".equals(path);
    }

    private class Downloads {
        @JavascriptInterface public void saveTextFile(String name, String mime, String text) {
            if (name == null || text == null) return;
            String fileName = name.replaceAll("[^A-Za-z0-9._-]", "_");
            queueExport(fileName, mime == null || mime.isEmpty() ? "text/plain" : mime,
                        new ByteArrayInputStream(text.getBytes(StandardCharsets.UTF_8)));
        }
        @JavascriptInterface public void saveReference(String name) {
            if (!"topicwise-500-pyqs.pdf".equals(name) && !"strategic-analysis.pdf".equals(name)
                    && !"answer-key-verified.md".equals(name) && !"answer-key-cross-check.md".equals(name)) return;
            try { queueExport(name, name.endsWith(".pdf") ? "application/pdf" : "text/plain", getAssets().open("reference/" + name)); }
            catch (IOException e) { runOnUiThread(() -> notifyUser("Could not open the bundled reference")); }
        }
    }

    private void queueExport(String name, String mime, InputStream source) {
        File temp = null;
        try (InputStream input = source) {
            temp = File.createTempFile("study-export-", ".tmp", getCacheDir());
            try (OutputStream output = new FileOutputStream(temp)) { copy(input, output); }
        } catch (IOException e) {
            if (temp != null) temp.delete();
            runOnUiThread(() -> notifyUser("Could not prepare the export"));
            return;
        }
        final File ready = temp;
        runOnUiThread(() -> {
            if (pendingExport != null) { ready.delete(); notifyUser("Finish the current save first"); return; }
            pendingExport = ready;
            Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE, name);
            try { startActivityForResult(save, SAVE); }
            catch (ActivityNotFoundException e) { clearExport(); notifyUser("File picker unavailable"); }
        });
    }
    private static void copy(InputStream input, OutputStream output) throws IOException {
        byte[] buffer = new byte[8192];
        int n;
        while ((n = input.read(buffer)) != -1) output.write(buffer, 0, n);
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == OPEN && pendingInput != null) {
            pendingInput.onReceiveValue(uri == null ? null : new Uri[]{uri});
            pendingInput = null;
        }
        if (code == SAVE && pendingExport != null) {
            if (uri != null) {
                try (InputStream input = new FileInputStream(pendingExport); OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
                    if (output == null) throw new IOException("Destination unavailable");
                    copy(input, output);
                    notifyUser("File saved");
                } catch (IOException | SecurityException e) { notifyUser("Could not save the selected file"); }
            }
            clearExport();
        }
    }
    private void clearExport() {
        if (pendingExport != null) pendingExport.delete();
        pendingExport = null;
    }
    private void notifyUser(String message) { Toast.makeText(this, message, Toast.LENGTH_SHORT).show(); }
    @Override protected void onSaveInstanceState(Bundle saved) {
        super.onSaveInstanceState(saved);
        webView.saveState(saved);
        if (pendingExport != null) saved.putString("pendingExport", pendingExport.getName());
    }
    @Override public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack(); else super.onBackPressed();
    }
}

