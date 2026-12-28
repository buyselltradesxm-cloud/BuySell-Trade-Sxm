package com.korekdigitalmarketing.buyselltradesxm;

import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.getcapacitor.BridgeActivity;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.ump.UserMessagingPlatform;

/** Native browse/navigation wrapped around the existing authenticated marketplace. */
public class MainActivity extends BridgeActivity {
    private static final int PAPER = Color.rgb(251, 247, 239);
    private static final int SEA = Color.rgb(11, 110, 127);
    private static final int INK = Color.rgb(19, 42, 46);
    private static final String[] TABS = {"browse", "saved", "post", "messages", "profile"};
    private static final int[] ICONS = {R.drawable.tab_home, R.drawable.tab_saved, R.drawable.tab_post, R.drawable.tab_messages, R.drawable.tab_profile};
    private FrameLayout content;
    private LinearLayout bar;
    private SXMBrowseScreen browse;
    private WebView web;
    private LinearLayout pageAdSection;
    private AdView pageAd;
    private boolean compactPageAd;
    private LinearLayout topAdSection; // banner above the Post and Messages pages (the bottom strip stays too)
    private AdView topAd;
    private String selected = "browse";
    private SXMWorkflowScreen workflow; // native Post / Messages (like the iPhone), over the website
    private java.util.function.Consumer<java.util.List<android.net.Uri>> pickedPhotos;
    private java.util.function.Consumer<android.net.Uri> tookPhoto;
    private android.net.Uri cameraUri;
    private final androidx.activity.result.ActivityResultLauncher<androidx.activity.result.PickVisualMediaRequest> photoPicker =
        registerForActivityResult(new androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia(8), uris -> {
            if (pickedPhotos != null) pickedPhotos.accept(uris);
            pickedPhotos = null;
        });
    private final androidx.activity.result.ActivityResultLauncher<android.net.Uri> camera =
        registerForActivityResult(new androidx.activity.result.contract.ActivityResultContracts.TakePicture(), ok -> {
            if (tookPhoto != null) tookPhoto.accept(Boolean.TRUE.equals(ok) ? cameraUri : null);
            tookPhoto = null;
        });
    private boolean french;

    @Override public void onCreate(Bundle savedInstanceState) {
        // "Do not sell" for everyone (US privacy laws): set before the ads SDK starts. 0 = Pangle "no consent".
        sg.bigo.ads.BigoAdSdk.setUserConsent(this, sg.bigo.ads.ConsentOptions.CCPA, false);
        com.google.ads.mediation.pangle.PangleMediationAdapter.setPAConsent(0);
        com.vungle.ads.VunglePrivacySettings.setCCPAStatus(false); // Liftoff: false = opted out
        com.unity3d.ads.metadata.MetaData unityPrivacy = new com.unity3d.ads.metadata.MetaData(this);
        unityPrivacy.set("privacy.consent", false);
        unityPrivacy.commit();
        // Meta: Limited Data Use, applied by Meta in the US states that require it (0, 0 = by location)
        com.facebook.ads.AdSettings.setDataProcessingOptions(new String[] {"LDU"}, 0, 0);
        registerPlugin(PlayBillingPlugin.class);
        registerPlugin(SXMSharePlugin.class);
        registerPlugin(SXMLayoutPlugin.class);
        super.onCreate(savedInstanceState);
        // Disk cache for the feed photos (storage sends max-age 1 year): without it every launch downloaded
        // every card picture again, which is what made Android slow to open compared with the iPhone app.
        try {
            if (android.net.http.HttpResponseCache.getInstalled() == null)
                android.net.http.HttpResponseCache.install(new java.io.File(getCacheDir(), "photos"), 50L * 1024 * 1024);
        } catch (java.io.IOException ignored) {}
        createMessageChannel();
        french = getSharedPreferences("sxm.browse", 0).getBoolean("french", false);
        web = getBridge().getWebView();
        installShell();
        syncWebLanguage(0);
        openListingIntent(getIntent());
    }

    @Override protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        openListingIntent(intent);
    }

    private void openListingIntent(android.content.Intent intent) {
        android.net.Uri uri = intent == null ? null : intent.getData();
        if (uri == null || !"https".equals(uri.getScheme()) || !"buyselltradesxm.com".equals(uri.getHost())) return;
        java.util.List<String> parts = uri.getPathSegments();
        String id = null;
        if (parts.size() == 2 && (parts.get(0).equals("l") || parts.get(0).equals("s")) && parts.get(1).endsWith(".html")) {
            id = parts.get(1).substring(0, parts.get(1).length() - 5);
        } else if ("/".equals(uri.getPath())) { id = uri.getQueryParameter("listing"); }
        if (id == null || !id.matches("[A-Za-z0-9_-]+") || web == null) return;
        closeWorkflow();
        if (browse != null) browse.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        syncWebBanner(false);
        web.loadUrl("https://buyselltradesxm.com/?listing=" + android.net.Uri.encode(id));
    }

    public void reserveBanner(int height) {
        if (content != null) content.setPadding(0, 0, 0, dp(height));
    }

    public void setNativeAdsAllowed(boolean allowed) {
        if (browse != null) browse.setAdsAllowed(allowed);
        if (!allowed) { setPageAdAllowed(false); setTopAdAllowed(false); }
    }

    /** Same rules as the bottom page strip: consent, not on the native home, shown only once Google sends an ad. */
    public void setTopAdAllowed(boolean allowed) {
        if (topAdSection == null) return;
        if (!allowed || isNativeBrowseVisible() || !UserMessagingPlatform.getConsentInformation(this).canRequestAds()) {
            topAdSection.setVisibility(View.GONE);
            if (topAd != null) {
                topAdSection.removeAllViews();
                topAd.destroy();
                topAd = null;
            }
            return;
        }
        if (topAd != null) return;
        int width = Math.min(420, getResources().getConfiguration().screenWidthDp - 40);
        if (width < 250) return;
        TextView label = new TextView(this);
        label.setText(french ? "PUBLICITÉ" : "ADVERTISEMENT");
        label.setTextSize(10);
        label.setTextColor(SEA);
        label.setPadding(0, 0, 0, dp(6));
        topAdSection.addView(label);
        AdView banner = new AdView(this);
        topAd = banner;
        boolean debug = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" : getString(R.string.admob_browse_banner_id));
        banner.setAdSize(SXMSponsoredView.size(this, width, 60));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (topAd == banner) { banner.setTag(Boolean.TRUE); topAdSection.setVisibility(View.VISIBLE); }
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (topAd == banner) { SXMSponsoredView.replaceEmptyBanner(banner, french); topAdSection.setVisibility(View.VISIBLE); }
            }
        });
        topAdSection.addView(banner);
        topAdSection.setVisibility(View.VISIBLE);
        banner.loadAd(new AdRequest.Builder().build());
    }

    public void setPageAdAllowed(boolean allowed) {
        setPageAdAllowed(allowed, false);
    }

    public void setPageAdAllowed(boolean allowed, boolean compact) {
        if (pageAdSection == null) return;
        if (!allowed || isNativeBrowseVisible() || !UserMessagingPlatform.getConsentInformation(this).canRequestAds()) {
            pageAdSection.setVisibility(View.GONE);
            if (pageAd != null) {
                pageAdSection.removeAllViews();
                pageAd.destroy();
                pageAd = null;
            }
            return;
        }
        if (pageAd != null) {
            if (compactPageAd == compact) return;
            setPageAdAllowed(false);
        }
        int width = Math.min(420, getResources().getConfiguration().screenWidthDp - 40);
        if (width < 250) return;
        compactPageAd = compact;
        TextView label = new TextView(this);
        label.setText(french ? "PUBLICITÉ" : "ADVERTISEMENT");
        label.setTextSize(10);
        label.setTextColor(SEA);
        label.setPadding(0, 0, 0, dp(6));
        pageAdSection.addView(label);
        AdView banner = new AdView(this);
        pageAd = banner;
        boolean debug = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" : getString(compact ? R.string.admob_browse_banner_id : R.string.admob_profile_id)); // compact = listing, messages, post
        banner.setAdSize(SXMSponsoredView.size(this, width, 60));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (pageAd == banner) { banner.setTag(Boolean.TRUE); pageAdSection.setVisibility(View.VISIBLE); }
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (pageAd == banner) { SXMSponsoredView.replaceEmptyBanner(banner, french); pageAdSection.setVisibility(View.VISIBLE); }
            }
        });
        pageAdSection.addView(banner);
        pageAdSection.setVisibility(View.VISIBLE);
        banner.loadAd(new AdRequest.Builder().build());
    }

    public boolean isNativeBrowseVisible() {
        return browse != null && browse.getVisibility() == View.VISIBLE;
    }

    private int keyboardBottom, barsBottom;
    /** Some phones also shrink the window for the keyboard: then only the part still under it needs room (checked after each layout). */
    private void fitKeyboard(View v) {
        if (keyboardBottom == 0) return;
        android.graphics.Rect frame = new android.graphics.Rect();
        v.getWindowVisibleDisplayFrame(frame);
        int[] at = new int[2];
        v.getLocationOnScreen(at);
        int hidden = Math.max(0, at[1] + v.getHeight() - frame.bottom);
        // only once the visible area already ends above the keyboard (never on a stale reading)
        if (frame.bottom > 0 && frame.bottom <= v.getRootView().getHeight() - keyboardBottom + barsBottom && hidden < v.getPaddingBottom())
            v.setPadding(v.getPaddingLeft(), v.getPaddingTop(), v.getPaddingRight(), hidden);
    }

    private int dp(float value) { return (int) (value * getResources().getDisplayMetrics().density + .5f); }

    private void installShell() {
        ViewGroup parent = (ViewGroup) web.getParent();
        if (parent == null) return;
        parent.removeView(web);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(PAPER);
        // Reserve both gesture/three-button navigation and the keyboard area.
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            androidx.core.graphics.Insets bars = insets.getInsets(androidx.core.view.WindowInsetsCompat.Type.systemBars() | androidx.core.view.WindowInsetsCompat.Type.displayCutout());
            androidx.core.graphics.Insets ime = insets.getInsets(androidx.core.view.WindowInsetsCompat.Type.ime());
            // Capacitor's SystemBars listener on the parent may already pad for the keyboard; add only what it left, or the gap doubles.
            int covered = ((View) v.getParent()).getPaddingBottom();
            v.setPadding(bars.left, bars.top, bars.right, Math.max(0, Math.max(bars.bottom, ime.bottom) - covered));
            keyboardBottom = insets.isVisible(androidx.core.view.WindowInsetsCompat.Type.ime()) ? ime.bottom : 0;
            barsBottom = bars.bottom;
            fitKeyboard(v);
            // The tab bar above the keyboard squeezed the chat to one line; give that room back while typing.
            boolean typing = insets.isVisible(androidx.core.view.WindowInsetsCompat.Type.ime());
            if (bar != null) bar.setVisibility(typing ? View.GONE : View.VISIBLE);
            // The ad strip under the page squeezed the chat to nothing above the keyboard.
            if (pageAdSection != null && pageAd != null) pageAdSection.setVisibility(typing ? View.GONE : View.VISIBLE);
            return insets;
        });
        androidx.core.view.WindowCompat.getInsetsController(getWindow(), root).setAppearanceLightStatusBars(true);
        androidx.core.view.WindowCompat.getInsetsController(getWindow(), root).setAppearanceLightNavigationBars(true);
        parent.addView(root, new ViewGroup.LayoutParams(-1, -1));
        topAdSection = new LinearLayout(this);
        topAdSection.setOrientation(LinearLayout.VERTICAL);
        topAdSection.setGravity(Gravity.CENTER_HORIZONTAL);
        topAdSection.setPadding(dp(16), dp(8), dp(16), dp(8));
        topAdSection.setVisibility(View.GONE);
        root.addView(topAdSection, new LinearLayout.LayoutParams(-1, -2));
        content = new FrameLayout(this);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        root.getViewTreeObserver().addOnGlobalLayoutListener(() -> fitKeyboard(root));
        content.addView(web, new FrameLayout.LayoutParams(-1, -1));
        browse = new SXMBrowseScreen(this, this::openListing, () -> select("post"),
            () -> select("alerts"), this::setLanguage, french, () -> select("messages"),
            (js, result) -> web.evaluateJavascript(js, result), this::contactSeller);
        content.addView(browse, new FrameLayout.LayoutParams(-1, -1));
        pageAdSection = new LinearLayout(this);
        pageAdSection.setOrientation(LinearLayout.VERTICAL);
        pageAdSection.setGravity(Gravity.CENTER_HORIZONTAL);
        pageAdSection.setPadding(dp(16), dp(8), dp(16), dp(16));
        pageAdSection.setVisibility(View.GONE);
        root.addView(pageAdSection, new LinearLayout.LayoutParams(-1, -2));
        // Floating rounded bar with a pill behind the open tab, like the iPhone tab bar (owner, 2026-12-22).
        bar = new LinearLayout(this);
        android.graphics.drawable.GradientDrawable barShape = new android.graphics.drawable.GradientDrawable();
        barShape.setColor(Color.rgb(253, 251, 247));
        barShape.setCornerRadius(dp(34));
        barShape.setStroke(dp(1), Color.argb(26, 18, 35, 43));
        bar.setBackground(barShape);
        bar.setElevation(dp(6));
        bar.setPadding(dp(6), dp(5), dp(6), dp(5));
        LinearLayout.LayoutParams barParams = new LinearLayout.LayoutParams(-1, dp(68));
        barParams.setMargins(dp(14), dp(4), dp(14), dp(8));
        root.addView(bar, barParams);
        androidx.core.view.ViewCompat.requestApplyInsets(root);
        select("browse");
        // Back closes an open listing page first. A dispatcher callback: Android 16 skips onBackPressed().
        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (browse.getVisibility() == View.VISIBLE && browse.closeDetail()) return;
                if (workflow != null) { if (!workflow.back()) select("browse"); return; }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
        web.postDelayed(this::hideWebNavigation, 800);
    }

    private void hideWebNavigation() {
        if (web == null) return;
        web.evaluateJavascript("(function(){if(!document.getElementById('sxm-android-nav')){" +
            "var s=document.createElement('style');s.id='sxm-android-nav';" +
            "s.textContent='.mobile-nav{display:none!important}body{padding-bottom:0!important}';" +
            "document.head.appendChild(s)}})()", null);
    }

    private void openListing(String id) {
        browse.closeDetails();
        closeWorkflow();
        setPageAdAllowed(false);
        setTopAdAllowed(false);
        selected = "browse";
        browse.setVisibility(View.GONE);
        renderBar();
        syncWebBanner(false);
        // "?agencies=estate" / "?agencies=rental" / "?business=<seller id>" opens that website page; anything else is a listing id.
        boolean page = id.equals("?agencies=estate") || id.equals("?agencies=rental") || id.matches("\\?business=[A-Za-z0-9-]+");
        web.loadUrl("https://buyselltradesxm.com/" + (page ? id : "?listing=" + android.net.Uri.encode(id)));
        web.postDelayed(this::hideWebNavigation, 900);
        web.postDelayed(this::hideWebNavigation, 2500);
        web.postDelayed(this::hideWebNavigation, 5500);
    }

    private void select(String tab) {
        browse.closeDetails();
        if (workflow != null && !workflow.tab().equals(tab)) closeWorkflow();
        if (!selected.equals(tab)) { setPageAdAllowed(false); setTopAdAllowed(false); }
        selected = tab;
        boolean nativeBrowse = tab.equals("browse") || tab.equals("saved");
        browse.setVisibility(nativeBrowse ? View.VISIBLE : View.GONE);
        browse.refreshSponsorVisibility();
        if (nativeBrowse) browse.refreshIfStale();
        syncWebBanner(nativeBrowse);
        if (nativeBrowse) {
            browse.showSaved(tab.equals("saved"));
            web.evaluateJavascript("(function(){document.querySelectorAll('.modal.open').forEach(function(m){" +
                "if(typeof closeModal==='function')closeModal(m.id)})})()", null);
        } else {
            String action = tab.equals("post") ? "openPostModal" : tab.equals("messages") ?
                "openMessages" : tab.equals("alerts") ? "toggleNotifPanel" : "openProfile";
            openWebAction(tab, action, 0);
        }
        renderBar();
        hideWebNavigation();
    }

    private void syncWebBanner(boolean nativeBrowse) {
        if (web == null) return;
        web.evaluateJavascript("if(window.__BST_ADMOB_SET_BROWSE__)window.__BST_ADMOB_SET_BROWSE__(" + nativeBrowse + ")", null);
    }

    private void setLanguage(boolean useFrench) {
        french = useFrench;
        renderBar();
        syncWebLanguage(0);
    }

    public void setCategoryCatalog(String json) {
        if (browse != null && json != null && json.length() < 200000) browse.setCatalog(json);
    }

    public void showFeedAfterPost() {
        browse.refreshNow(); // first: then select() sees a fresh feed and does not load it twice
        select("browse");
    }

    public void applyLanguageFromWeb(boolean useFrench) {
        if (french == useFrench) return;
        french = useFrench;
        if (browse != null) browse.applyLanguage(useFrench);
        renderBar();
    }

    private void syncWebLanguage(int attempt) {
        if (web == null) return;
        final String language = french ? "fr" : "en";
        web.evaluateJavascript("(function(){if(typeof setLang==='function'){setLang('" +
            language + "');return true}return false})()", result -> {
            if ("false".equals(result) && attempt < 25)
                web.postDelayed(() -> syncWebLanguage(attempt + 1), 400);
        });
    }

    /** "Messages" channel at high importance: new-message notifications pop up on screen with sound, also on a locked screen. */
    private void createMessageChannel() {
        if (android.os.Build.VERSION.SDK_INT < 26) return;
        android.app.NotificationChannel channel = new android.app.NotificationChannel("messages",
            "Messages", android.app.NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("New messages from buyers and sellers");
        channel.enableVibration(true);
        channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC); // the text is only "new message from ...", never the message itself
        getSystemService(android.app.NotificationManager.class).createNotificationChannel(channel);
    }

    @Override public void onResume() {
        super.onResume();
        if (browse != null) { browse.resumeAd(); if (browse.getVisibility() == View.VISIBLE) browse.refreshIfStale(); }
    }

    @Override public void onPause() {
        if (browse != null) browse.pauseAd();
        super.onPause();
    }

    @Override public void onDestroy() {
        if (browse != null) browse.destroyAd();
        super.onDestroy();
    }

    private void openWebAction(String tab, String action, int attempt) {
        // A listing deep link may still be loading when a tab is tapped.
        web.evaluateJavascript(WORKFLOW_HOOK, null);
        web.evaluateJavascript("(function(){if(typeof " + action + "==='function'){" +
            "document.querySelectorAll('.modal.open').forEach(function(m){" +
            "if(typeof closeModal==='function')closeModal(m.id)});" + action +
            "();return true}return false})()", result -> {
                if ("false".equals(result) && selected.equals(tab)) {
                    if (attempt < 25)
                        web.postDelayed(() -> { if (selected.equals(tab)) openWebAction(tab, action, attempt + 1); }, 400);
                    else android.widget.Toast.makeText(this,
                        french ? "Écran indisponible. Réessayez." : "Screen unavailable. Please retry.",
                        android.widget.Toast.LENGTH_SHORT).show();
                }
            });
    }

    /** Makes the website's SXM.openWorkflow (iPhone only until now) open the native Android screens for a signed-in member. */
    private static final String WORKFLOW_HOOK = "(function(){var S=window.SXM,C=window.Capacitor;if(!S||S.__androidWf||!C)return;" +
        "S.__androidWf=1;var L=C.Plugins&&C.Plugins.SXMLayout||C.registerPlugin('SXMLayout');" +
        "S.openWorkflow=function(tab,id){if(typeof state==='undefined'||!state.user||!window.SXMNativeWorkflows)return false;" +
        "document.querySelectorAll('.modal.open').forEach(function(m){if(typeof closeModal==='function')closeModal(m.id)});" +
        "L.openWorkflow({tab:tab,listingId:id==null?'':String(id)}).catch(function(){});return true}})()";

    /** "Contact the seller": native chat when signed in, else the website's sign-up, which opens the chat after (like the iPhone). */
    private void contactSeller(String id) {
        web.evaluateJavascript(WORKFLOW_HOOK, null);
        String q = org.json.JSONObject.quote(id);
        web.evaluateJavascript("(function(){try{if(state.user)return window.SXM&&SXM.openWorkflow('messages'," + q + ")?'chat':'';" +
            "if(typeof requireAccount==='function'){requireAccount('native-contact:'+" + q + ");return 'signin'}}catch(e){}return ''})()", result -> {
            if ("\"signin\"".equals(result)) {
                browse.closeDetails();
                setPageAdAllowed(false);
                setTopAdAllowed(false);
                selected = "messages";
                browse.setVisibility(View.GONE);
                renderBar();
            } else if (!"\"chat\"".equals(result)) openListing(id); // page not ready: the website listing page still has its contact button
        });
    }

    public void showWorkflow(String tab, String listingId) {
        if (!tab.equals("post") && !tab.equals("messages")) return;
        if (workflow != null && workflow.tab().equals(tab) && listingId.isEmpty()) return;
        closeWorkflow();
        browse.closeDetails();
        selected = tab;
        browse.setVisibility(View.GONE);
        workflow = new SXMWorkflowScreen(this, new SXMWorkflowScreen.Host() {
            @Override public void request(String action, org.json.JSONObject payload, java.util.function.Consumer<String> reply) {
                workflowRequest(action, payload, reply);
            }
            @Override public void pickPhotos(int max, java.util.function.Consumer<java.util.List<android.net.Uri>> done) {
                pickedPhotos = uris -> done.accept(uris.size() > max ? uris.subList(0, max) : uris);
                photoPicker.launch(new androidx.activity.result.PickVisualMediaRequest.Builder()
                    .setMediaType(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE).build());
            }
            @Override public void takePhoto(java.util.function.Consumer<android.net.Uri> done) {
                try {
                    java.io.File file = java.io.File.createTempFile("post", ".jpg", getCacheDir());
                    cameraUri = androidx.core.content.FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                    tookPhoto = done;
                    camera.launch(cameraUri);
                } catch (Exception e) {
                    android.widget.Toast.makeText(MainActivity.this, french ? "Appareil photo indisponible." : "Camera unavailable.", android.widget.Toast.LENGTH_SHORT).show();
                }
            }
            @Override public void openTab(String next) { select(next); }
            @Override public void published() { browse.refreshNow(); }
            @Override public void adsFor(String page) { setTopAdAllowed(false); setPageAdAllowed(true, true); }
        }, tab, listingId, french);
        content.addView(workflow, new FrameLayout.LayoutParams(-1, -1));
        renderBar();
    }

    private void closeWorkflow() {
        if (workflow == null) return;
        workflow.dispose();
        content.removeView(workflow);
        workflow = null;
        setPageAdAllowed(false);
    }

    private int workflowSeq = 0;
    /** Android WebView has no awaitable script call: start the promise, park its JSON in a window box, collect it. */
    private void workflowRequest(String action, org.json.JSONObject payload, java.util.function.Consumer<String> reply) {
        String id = "w" + (++workflowSeq);
        long deadline = System.currentTimeMillis() + (action.equals("publish") || action.equals("reward") ? 125000 : 35000);
        web.evaluateJavascript("(function(){var b=window.__sxmWf=window.__sxmWf||{};" +
            "if(!window.SXMNativeWorkflows){b." + id + "=JSON.stringify({ok:false,code:'UNAVAILABLE'});return}" +
            "SXMNativeWorkflows.request(" + org.json.JSONObject.quote(action) + "," + payload + ")" +
            ".then(function(r){b." + id + "=JSON.stringify(r)},function(e){b." + id + "=JSON.stringify({ok:false,code:'REQUEST_FAILED'})})})()", null);
        pollWorkflow(id, deadline, reply);
    }

    private void pollWorkflow(String id, long deadline, java.util.function.Consumer<String> reply) {
        web.postDelayed(() -> web.evaluateJavascript("(function(){var b=window.__sxmWf||{},v=b." + id +
            ";if(v!=null)delete b." + id + ";return v==null?'':v})()", value -> {
            String json = "";
            try { json = new org.json.JSONArray("[" + value + "]").optString(0, ""); } catch (org.json.JSONException ignored) {}
            if (!json.isEmpty()) reply.accept(json);
            else if (System.currentTimeMillis() > deadline) reply.accept(null);
            else pollWorkflow(id, deadline, reply);
        }), 250);
    }

    private int messageCount = 0;
    /** Unread messages, sent by the page; shown as a red number on the Messages tab. */
    void setMessageCount(int count) {
        // Nothing unread: drop the message notifications too, otherwise the launcher
        // keeps its dot on the icon (Android has no other way to take a dot away).
        if (count == 0) clearMessageNotifications();
        if (count == messageCount) return;
        messageCount = Math.max(0, count);
        renderBar();
    }
    private void clearMessageNotifications() {
        try {
            android.app.NotificationManager manager = getSystemService(android.app.NotificationManager.class);
            if (manager == null) return;
            for (android.service.notification.StatusBarNotification shown : manager.getActiveNotifications()) {
                // SXMMessagingService tags message notifications "msg:<listing>:<sender>".
                String tag = shown.getTag();
                if (tag != null && tag.startsWith("msg:")) manager.cancel(tag, shown.getId());
            }
        } catch (Exception ignored) {
            // Some launchers refuse to list active notifications: nothing we can do.
        }
    }
    private void renderBar() {
        if (bar == null) return;
        bar.removeAllViews();
        String[] labels = french ? new String[]{"Découvrir", "Favoris", "Publier", "Messages", "Profil"} :
            new String[]{"Discover", "Saved", "Post", "Messages", "Profile"};
        for (int i = 0; i < TABS.length; i++) {
            final String tab = TABS[i];
            TextView item = new TextView(this);
            item.setGravity(Gravity.CENTER);
            item.setText(labels[i]);
            android.graphics.drawable.Drawable icon = androidx.appcompat.content.res.AppCompatResources.getDrawable(this, ICONS[i]).mutate();
            icon.setTint(selected.equals(tab) ? SEA : INK);
            icon.setBounds(0, 0, dp(24), dp(24));
            item.setCompoundDrawables(null, icon, null, null);
            item.setCompoundDrawablePadding(dp(4));
            item.setPadding(0, dp(8), 0, dp(6));
            item.setTypeface(null, selected.equals(tab) ? android.graphics.Typeface.BOLD : android.graphics.Typeface.NORMAL);
            item.setSelected(selected.equals(tab));
            android.graphics.drawable.GradientDrawable pill = new android.graphics.drawable.GradientDrawable();
            pill.setColor(selected.equals(tab) ? Color.rgb(237, 233, 225) : Color.TRANSPARENT);
            pill.setCornerRadius(dp(29));
            item.setBackground(pill);
            item.setTextSize(12);
            item.setContentDescription(labels[i]);
            item.setTextColor(selected.equals(tab) ? SEA : INK);
            item.setOnClickListener(v -> select(tab));
            if (!tab.equals("messages") || messageCount == 0) {
                bar.addView(item, new LinearLayout.LayoutParams(0, -1, 1));
                continue;
            }
            FrameLayout cell = new FrameLayout(this);
            cell.addView(item, new FrameLayout.LayoutParams(-1, -1));
            TextView badge = new TextView(this);
            badge.setText(messageCount > 99 ? "99+" : String.valueOf(messageCount));
            badge.setTextColor(Color.WHITE);
            badge.setTextSize(11);
            badge.setTypeface(null, android.graphics.Typeface.BOLD);
            badge.setGravity(Gravity.CENTER);
            badge.setMinWidth(dp(18));
            badge.setPadding(dp(5), 0, dp(5), 0);
            android.graphics.drawable.GradientDrawable dot = new android.graphics.drawable.GradientDrawable();
            dot.setColor(Color.rgb(220, 38, 38));
            dot.setCornerRadius(dp(9));
            badge.setBackground(dot);
            FrameLayout.LayoutParams at = new FrameLayout.LayoutParams(-2, dp(18), Gravity.TOP | Gravity.CENTER_HORIZONTAL);
            at.topMargin = dp(4);
            at.leftMargin = dp(18);
            cell.addView(badge, at);
            item.setContentDescription(labels[i] + ", " + messageCount + (french ? " non lus" : " unread"));
            bar.addView(cell, new LinearLayout.LayoutParams(0, -1, 1));
        }
    }

    @Override public void onBackPressed() {
        if (!selected.equals("browse") && !selected.equals("saved") ||
            browse != null && browse.getVisibility() != View.VISIBLE) {
            select("browse");
        } else {
            super.onBackPressed();
        }
    }
}
