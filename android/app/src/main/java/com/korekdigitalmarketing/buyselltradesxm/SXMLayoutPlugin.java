package com.korekdigitalmarketing.buyselltradesxm;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
@CapacitorPlugin(name = "SXMLayout")
public class SXMLayoutPlugin extends Plugin {
    @PluginMethod public void requestReview(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            android.content.SharedPreferences prefs = getContext().getSharedPreferences("sxm.review", 0);
            long now = System.currentTimeMillis(), first = prefs.getLong("first", now);
            int count = prefs.getInt("successes", 0) + 1;
            prefs.edit().putLong("first", first).putInt("successes", count).apply();
            JSObject result = new JSObject(); result.put("requested", false);
            if (count < 2 || now - first < 7L * 86400000 || now - prefs.getLong("last", 0) < 120L * 86400000) {
                call.resolve(result); return;
            }
            com.google.android.play.core.review.ReviewManager manager = com.google.android.play.core.review.ReviewManagerFactory.create(getContext());
            manager.requestReviewFlow().addOnCompleteListener(task -> {
                if (!task.isSuccessful() || getActivity().isFinishing()) { call.resolve(result); return; }
                prefs.edit().putLong("last", now).apply();
                manager.launchReviewFlow(getActivity(), task.getResult());
                result.put("requested", true); call.resolve(result);
            });
        });
    }
    /** The website asks for native Post or Messages (it already checked sign-in, Pro and limits). */
    @PluginMethod public void openWorkflow(PluginCall call) {
        String tab = call.getString("tab", "");
        String listingId = call.getString("listingId", "");
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).showWorkflow(tab, listingId == null ? "" : listingId);
            call.resolve();
        });
    }
    @PluginMethod public void getBrowseState(PluginCall call) {
        JSObject result = new JSObject();
        result.put("visible", ((MainActivity)getActivity()).isNativeBrowseVisible());
        result.put("placementAds", true);
        result.put("compactListingAds", true);
        call.resolve(result);
    }
    @PluginMethod public void bannerSize(PluginCall call) {
        int height = Math.max(0, Math.min(200, call.getInt("height", 0)));
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).reserveBanner(height);
            call.resolve();
        });
    }
    @PluginMethod public void nativeAdsState(PluginCall call) {
        boolean allowed = call.getBoolean("allowed", false);
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).setNativeAdsAllowed(allowed);
            call.resolve();
        });
    }
    @PluginMethod public void messageCount(PluginCall call) {
        int count = call.getInt("count", 0);
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).setMessageCount(count);
            call.resolve();
        });
    }
    /** Popup sponsored ad (native-admob.js decides when). */
    @PluginMethod public void sponsorPopup(PluginCall call) {
        String lang = call.getString("lang", "en");
        int seconds = Math.max(0, Math.min(15, call.getInt("seconds", 5)));
        getActivity().runOnUiThread(() -> {
            SXMSponsorPopup.show(getActivity(), lang, seconds);
            call.resolve();
        });
    }
    @PluginMethod public void nativePageAd(PluginCall call) {
        boolean allowed = call.getBoolean("allowed", false);
        boolean compact = call.getBoolean("compact", false);
        boolean top = call.getBoolean("top", false); // second banner above the page (Messages)
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).setPageAdAllowed(allowed, compact);
            ((MainActivity)getActivity()).setTopAdAllowed(allowed && top);
            call.resolve();
        });
    }
    /** The website's categories and subcategories (order + names in its language) for the home screen filters. */
    @PluginMethod public void categoryCatalog(PluginCall call) {
        String json = call.getString("json", "");
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).setCategoryCatalog(json);
            call.resolve();
        });
    }
    /** This build draws notifications with the logo (SXMMessagingService): the page registers it as "fcm2:". */
    @PluginMethod public void pushStyle(PluginCall call) {
        JSObject result = new JSObject();
        result.put("logo", true);
        call.resolve(result);
    }
    /** A post was just published on the website form: show the native feed, refreshed, like the iPhone app. */
    @PluginMethod public void showFeed(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).showFeedAfterPost();
            call.resolve();
        });
    }
    @PluginMethod public void nativeLanguageState(PluginCall call) {
        boolean french = call.getBoolean("french", true);
        getActivity().runOnUiThread(() -> {
            ((MainActivity)getActivity()).applyLanguageFromWeb(french);
            call.resolve();
        });
    }
}
