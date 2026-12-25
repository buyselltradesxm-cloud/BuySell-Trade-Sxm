package com.korekdigitalmarketing.buyselltradesxm;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;

import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.LoadAdError;

/** Hosts one direct-sold campaign using the same renderer as iOS and the web. */
final class SXMSponsoredView extends WebView {
    private final String placement;
    private String page;
    private boolean visible;

    SXMSponsoredView(Context context, String placement) {
        super(context);
        this.placement = placement;
        setBackgroundColor(Color.TRANSPARENT);
        setVerticalScrollBarEnabled(false);
        getSettings().setJavaScriptEnabled(true);
        getSettings().setDomStorageEnabled(true);
        getSettings().setAllowFileAccess(false);
        getSettings().setAllowContentAccess(false);
        getSettings().setMediaPlaybackRequiresUserGesture(false);
        addJavascriptInterface(new HeightBridge(), "AndroidSponsored");
        setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return true;
                Uri url = request.getUrl();
                if (request.hasGesture() && "https".equals(url.getScheme())) {
                    try { getContext().startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                    catch (ActivityNotFoundException ignored) {}
                }
                return !url.toString().equals(page);
            }

            @Override public void onPageFinished(WebView view, String url) { sendVisibility(); }
        });
    }

    /** Sponsor card currently standing in for each empty banner (weak: a closed page frees both). */
    private static final java.util.WeakHashMap<AdView, SXMSponsoredView> BACKUPS = new java.util.WeakHashMap<>();
    private static final long RETRY_MS = 60000;

    /** The iPhone app's sizes (SXMAdSlot): 300x250 for big spots, else Google's anchored banner. Partner
     *  networks sell these, and the height is known before the ad arrives so the space is held. */
    static AdSize size(android.content.Context context, int width, int maxHeight) {
        if (maxHeight >= 250 && width >= 300) return AdSize.MEDIUM_RECTANGLE;
        return AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(context, width);
    }

    /** Google and its partners had no ad: show our own sponsor card (ads/popups/ on the website) where the
     *  banner is, keep the banner hidden underneath, and ask Google again every 60 s while the screen is
     *  on display; the first ad that comes back replaces the card (owner, 2026-12-20).
     *  Parents are LinearLayouts (HeightBridge resizes the card). */
    static void replaceEmptyBanner(AdView banner, boolean french) {
        if (!(banner.getParent() instanceof LinearLayout)) return;
        SXMSponsoredView backup = BACKUPS.get(banner);
        // A refresh that finds nothing keeps the ad already on screen: leave it there.
        // The tag, not the height: the space is held before any ad arrives.
        if (backup == null && Boolean.TRUE.equals(banner.getTag()) && banner.getVisibility() == View.VISIBLE) return;
        if (backup == null) {
            LinearLayout parent = (LinearLayout) banner.getParent();
            backup = new SXMSponsoredView(banner.getContext(), "backup");
            parent.addView(backup, parent.indexOfChild(banner), new LinearLayout.LayoutParams(-1, 1));
            backup.loadCampaign(french);
            BACKUPS.put(banner, backup);
            AdListener page = banner.getAdListener();
            banner.setAdListener(new AdListener() {
                @Override public void onAdLoaded() {
                    SXMSponsoredView card = BACKUPS.remove(banner);
                    if (card != null && card.getParent() instanceof ViewGroup) ((ViewGroup) card.getParent()).removeView(card);
                    banner.setVisibility(View.VISIBLE);
                    if (page != null) page.onAdLoaded();
                }
                // The page's own handler calls back here (if the banner is still its current one).
                @Override public void onAdFailedToLoad(LoadAdError error) { if (page != null) page.onAdFailedToLoad(error); }
                @Override public void onAdClicked() { if (page != null) page.onAdClicked(); }
                @Override public void onAdImpression() { if (page != null) page.onAdImpression(); }
                @Override public void onAdOpened() { if (page != null) page.onAdOpened(); }
                @Override public void onAdClosed() { if (page != null) page.onAdClosed(); }
            });
        }
        banner.setVisibility(View.GONE);
        retryLater(banner);
    }

    private static void retryLater(AdView banner) {
        banner.postDelayed(() -> {
            if (!BACKUPS.containsKey(banner) || !(banner.getParent() instanceof View)) return; // ad came back or page closed
            // Screen not on display, or the app is in the background: wait, ask nobody.
            if (!((View) banner.getParent()).isShown() || banner.getWindowVisibility() != View.VISIBLE) { retryLater(banner); return; }
            banner.loadAd(new AdRequest.Builder().build());
        }, RETRY_MS);
    }

    void loadCampaign(boolean french) {
        page = "https://buyselltradesxm.com/native-sponsored.html?placement=" + placement + "&lang=" + (french ? "fr" : "en");
        loadUrl(page);
    }

    void refreshVisibility() {
        Rect shown = new Rect();
        boolean next = isShown() && hasWindowFocus() && getGlobalVisibleRect(shown) && shown.height() >= getHeight() / 2.0;
        if (visible == next) return;
        visible = next;
        sendVisibility();
    }

    private void sendVisibility() {
        evaluateJavascript("window.setSponsoredVisibility?.(" + visible + ")", null);
    }

    private final class HeightBridge {
        @JavascriptInterface public void setHeight(int cssPixels) {
            if (cssPixels < 0 || cssPixels > 1200) return;
            post(() -> {
                LinearLayout.LayoutParams params = (LinearLayout.LayoutParams) getLayoutParams();
                if (params == null) return;
                params.height = Math.max(1, Math.round(cssPixels * getResources().getDisplayMetrics().density));
                setLayoutParams(params);
                post(SXMSponsoredView.this::refreshVisibility);
            });
        }
    }
}
