package com.korekdigitalmarketing.buyselltradesxm;

import android.app.Activity;
import android.app.Dialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Full-screen sponsored popup (ads/popups/ on the website). The page picks the flyer, counts the
 *  close button down and calls AndroidPopup.shown() / close(); the window only opens once the
 *  picture is ready, so a slow network never shows an empty black screen. */
final class SXMSponsorPopup {
    private static SXMSponsorPopup current;
    private final Activity activity;
    private final WebView web;
    private final String page;
    private final int seconds;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Dialog dialog;

    static void show(Activity activity, String lang, int seconds) {
        if (current != null || activity.isFinishing()) return;
        current = new SXMSponsorPopup(activity, lang, seconds);
    }

    private SXMSponsorPopup(Activity activity, String lang, int seconds) {
        this.activity = activity;
        this.seconds = seconds;
        page = "https://buyselltradesxm.com/sponsor-popup.html?lang=" + ("fr".equals(lang) ? "fr" : "en");
        web = new WebView(activity);
        web.setBackgroundColor(Color.rgb(11, 20, 22));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "AndroidPopup");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url.toString().equals(page)) return false;
                if (request.hasGesture() && "https".equals(url.getScheme())) {
                    try { SXMSponsorPopup.this.activity.startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                    catch (ActivityNotFoundException ignored) {}
                }
                return true;
            }
        });
        web.loadUrl(page);
        main.postDelayed(() -> { if (dialog == null) close(); }, 10000); // never shown: give up quietly
    }

    private void open() {
        if (dialog != null || current != this || activity.isFinishing()) return;
        dialog = new Dialog(activity, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        dialog.setContentView(web);
        dialog.setCancelable(false); // the back button closes it only after the countdown, like the page's button
        dialog.setOnDismissListener(d -> close());
        dialog.show();
        main.postDelayed(() -> { if (dialog != null) dialog.setCancelable(true); }, seconds * 1000L);
    }

    private void close() {
        if (current != this) return;
        current = null;
        main.removeCallbacksAndMessages(null);
        if (dialog != null && dialog.isShowing()) dialog.dismiss();
        web.destroy();
    }

    private final class Bridge {
        @JavascriptInterface public void shown() { main.post(SXMSponsorPopup.this::open); }
        @JavascriptInterface public void close() { main.post(SXMSponsorPopup.this::close); }
    }
}
