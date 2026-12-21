package com.korekdigitalmarketing.buyselltradesxm;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.HorizontalScrollView;

import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.ump.UserMessagingPlatform;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.HttpURLConnection;
import java.net.URL;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

/** Public listings use the same read-only endpoint and filtering as iOS. */
final class SXMBrowseScreen extends ScrollView {
    private static final int SEA = Color.rgb(11, 110, 127), INK = Color.rgb(19, 42, 46);
    private static final int PAPER = Color.rgb(251, 247, 239);
    private static final String ENDPOINT = "https://szhaxlmronirhnntlwyb.supabase.co/rest/v1/listings" +
        "?select=id,title,title_fr,title_en,details,description,category,subcategory,area,side,currency,price_eur,price_usd,photos,thumb_photos,created_at,search_keywords,is_boosted,is_pro,is_wanted,seller_name,seller_id,vehicle" +
        // Boosted (paid or Pro-included) first, then newest: same rule as the website and iPhone.
        "&seller_id=not.is.null&or=(status.is.null,status.in.(active,reserved))&order=is_boosted.desc.nullslast,created_at.desc&limit=300";
    // Public publishable key; protected writes continue through the signed-in WebView.
    private static final String PUBLIC_KEY = "sb_publishable_2EgfSBNrfE-5rIC2qS__tg_dCoEFyac";
    // Same words as the website's searchAliases(), so "bike" finds a scooter filed under Vehicles.
    private static final java.util.Map<String, String> SEARCH_WORDS = new java.util.HashMap<>();
    static {
        String[][] rows = {
            {"voit", "vehicules vehicles vehicle car cars voiture voitures auto autos camion truck trucks"},
            {"immo", "immobilier property real estate maison apartment appartement rent rental sale vendre louer"},
            {"elec", "electronique electronics electronic phone phones laptop laptops ordinateur telephone"},
            {"meub", "maison meubles home furniture sofa canape table chair chaise"},
            {"mode", "mode fashion"},
            {"job", "emploi jobs job work travail hiring cv resume"},
            {"serv", "services service cleaning plumber plumbing mechanic construction beauty"},
            {"pets", "animaux pets"},
            {"bat", "bateaux boats boat bateau jet ski jetski nautique marine"},
            {"gaming", "gaming"},
            {"beauty", "beaute beauty"},
            {"scoot", "motos scooters motorcycles scooter moto motorcycle bike bikes"},
            {"locvoit", "locations de voitures car rentals cars voiture rental location louer"},
            {"menag", "electromenager appliances appliance frigo refrigerator washer washing"},
            {"dining", "restaurants bars sorties nightlife restaurant bar pub beach club cafe food truck sortie"},
            {"tourism", "excursions activites tours activities tour excursion activite plongee snorkeling diving jet ski spa wellness"},
            {"transport", "taxis transferts transfers taxi transfert airport aeroport chauffeur navette shuttle cruise croisiere"},
            {"food", "alimentation boissons food drinks foods boisson meal repas"},
            {"lois", "loisirs leisure"},
            {"billet", "billetterie tickets"},
            {"pro", "materiel pro business gear"},
            {"scooter-sale", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"motorbike-sale", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"motorbike-parts", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"scooter-mechanic", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"bike-equipment", "velo velos bicycle bicycles bike bikes"}
        };
        for (String[] row : rows) SEARCH_WORDS.put(row[0], row[1]);
    }
    static String fold(String text) {
        return java.text.Normalizer.normalize(text, java.text.Normalizer.Form.NFD)
            .replaceAll("\\p{M}+", "").toLowerCase(java.util.Locale.ROOT);
    }
    // French <-> English search words from the website's search-words.json (same list as the site and iOS):
    // "fridge" also finds "frigo". Empty until loaded (or offline); search then works untranslated.
    static volatile java.util.Map<String, List<String>> TRANSLATIONS = new java.util.HashMap<>();
    static volatile List<String> PHRASES = new ArrayList<>();
    static void loadSearchWords(String json) throws org.json.JSONException {
        JSONObject file = new JSONObject(json);
        Set<String> skip = new HashSet<>();
        JSONArray no = file.optJSONArray("notAsTranslation");
        for (int i = 0; no != null && i < no.length(); i++) skip.add(no.getString(i));
        java.util.Map<String, List<String>> map = new java.util.HashMap<>();
        JSONArray groups = file.getJSONArray("groups");
        for (int g = 0; g < groups.length(); g++) {
            JSONArray group = groups.getJSONArray(g);
            for (int i = 0; i < group.length(); i++) {
                List<String> alts = map.computeIfAbsent(group.getString(i), k -> new ArrayList<>());
                for (int j = 0; j < group.length(); j++) {
                    String other = group.getString(j);
                    if (j != i && !skip.contains(other) && !alts.contains(other)) alts.add(other);
                }
            }
        }
        List<String> phrases = new ArrayList<>();
        for (String k : map.keySet()) if (k.contains(" ")) phrases.add(k);
        phrases.sort((a, b) -> b.length() - a.length());
        TRANSLATIONS = map;
        PHRASES = phrases;
    }
    static String searchText(String text) { return fold(text).replaceAll("[^a-z0-9]+", " ").trim(); }
    /** Query words, keeping known phrases ("washing machine") together so they translate as one. */
    static String[] searchTerms(String query) {
        String q = " " + searchText(query) + " ";
        List<String> terms = new ArrayList<>();
        for (String p : PHRASES) if (q.contains(" " + p + " ")) { terms.add(p); q = q.replace(" " + p + " ", " "); }
        for (String w : q.trim().split(" ")) if (!w.isEmpty()) terms.add(w);
        return terms.toArray(new String[0]);
    }
    static List<String> translations(String word) {
        List<String> alts = TRANSLATIONS.get(word);
        if (alts == null && word.length() > 3 && (word.endsWith("s") || word.endsWith("x")))
            alts = TRANSLATIONS.get(word.substring(0, word.length() - 1));
        return alts == null ? new ArrayList<>() : alts;
    }
    /** Empty until the listing-keywords function has run; optString would turn a JSON null into "null". */
    static String keywords(JSONObject l) { return l.isNull("search_keywords") ? "" : l.optString("search_keywords"); }
    static String displayTitle(JSONObject l, boolean french) {
        String key = french ? "title_fr" : "title_en";
        String translated = l.isNull(key) ? "" : l.optString(key, "").trim();
        return translated.isEmpty() ? l.optString("title", "") : translated;
    }
    static boolean matchesSearch(JSONObject l, String[] terms) {
        // search_keywords: hidden French + English words from the listing-keywords function (never shown).
        String text = fold(displayTitle(l, true) + " " + displayTitle(l, false) + " " + l.optString("title") + " " + l.optString("description") + " " + l.optString("area") + " " + keywords(l)) + " " +
            SEARCH_WORDS.getOrDefault(l.optString("category"), "") + " " + SEARCH_WORDS.getOrDefault(l.optString("subcategory"), "");
        String all = " " + searchText(text) + " ";
        // Translations only look at the seller's own words, so "house" does not find every
        // "Maison & meubles" listing through "maison".
        String padded = " " + searchText(displayTitle(l, true) + " " + displayTitle(l, false) + " " + l.optString("title") + " " + l.optString("description") + " " + keywords(l)) + " ";
        for (String term : terms) {
            if (text.contains(term) || all.contains(term)) continue;
            boolean translated = false;
            // A translation must be a whole word (plural allowed), so "ac" never matches "achat".
            for (String alt : translations(term))
                if (padded.contains(" " + alt + " ") || padded.contains(" " + alt + "s ") || padded.contains(" " + alt + "x ")) { translated = true; break; }
            if (!translated) return false;
        }
        return true;
    }
    private final ExecutorService io = Executors.newFixedThreadPool(4);
    private final List<JSONObject> listings = new ArrayList<>();
    private final List<JSONObject> savedRows = new ArrayList<>();
    private final Set<String> saved;
    private final Consumer<String> open;
    private final Consumer<Boolean> languageChanged;
    private final Runnable post, alerts;
    private boolean french;
    private final LinearLayout grid, filters;
    private final LinearLayout adContainer;
    private final LinearLayout searchAdContainer;
    private AdView searchAd;
    private TextView searchAdDisclosure;
    private final LinearLayout bottomAdContainer;
    private AdView bottomAd;
    private final SXMSponsoredView sponsoredTop, sponsoredFeed, sponsoredRestaurant;
    private AdView inlineAd;
    // Two small banners between posts: created once, then re-attached on every render.
    // Slots 0-1: after posts 8 and 20. Slots 2-9: one at the end of each page of 12 (posts 12 to 96).
    private final LinearLayout[] smallAdContainers = new LinearLayout[10];
    private final AdView[] smallAds = new AdView[10];
    // More posts than drawn: the next page of 12 is drawn when the visitor scrolls near the end.
    private boolean moreToShow;
    private TextView adDisclosure;
    private final Runnable adRetry = this::loadInlineAd;
    private boolean adsAllowed;
    private long lastAdAttemptAt;
    private final TextView heading, status, header, tagline, locationSubtitle, cta;
    private final TextView spotlightEyebrow, spotlightTitle, spotlightCaption, spotlightAction;
    /** Pull-to-refresh: where a downward drag started at the top of the page (-1 = none). */
    private float pullStartY = -1;
    private final LinearLayout spotlight;
    private final TextView frButton, enButton, refreshButton, bellButton, locationCaption;
    private final EditText search;
    private String category = "", side = "", area = "";
    /** Subcategory picked in the chip row (empty = the whole category). */
    private String subcategory = "";
    /** "" all, "user" individuals, "pro", "wanted" (same tabs as the website). */
    private String kindFilter = "";
    /** Pro logos by seller id (seller_brands: running Pro plans, logo in our own storage). */
    private final java.util.Map<String, String> brandLogos = new java.util.concurrent.ConcurrentHashMap<>();
    /** The website's categories and subcategories in its order and language: {"cats":[[id,name]],"subs":{cat:[[id,name]]}}. */
    private JSONObject catalog;
    private TextView locationPicker, locationEyebrow, locationAction;
    private LinearLayout locationCard;
    private ImageView globe;
    private static final String[] AREAS_FR = {"Marigot","Concordia","Agrément","Galisbay","Hameau du Pont","Saint-James","Bellevue","Sandy Ground","Baie Nettlé","Terres Basses","Grand Case","La Savane","Cul-de-Sac","Anse Marcel","Colombier","Rambaud","Saint-Louis","Friar's Bay","Quartier d'Orléans","Oyster Pond","Baie Orientale"};
    private static final String[] AREAS_NL = {"Philipsburg","Simpson Bay","Cole Bay","Maho","Beacon Hill","Cupecoy","Mullet Bay","Lowlands","Pelican Key","Cay Bay","Cay Hill","Little Bay","Belair","Point Blanche","Guana Bay","Dawn Beach","Oyster Pond","Dutch Quarter","Middle Region","Madame Estate","Sucker Garden","Belvedere","Defiance","St. Peters","Saunders","South Reward","Ebenezer","Cul de Sac","St. John's Estate","Mary's Estate / Mary's Fancy","Sentry Hill","Pond Island","Indigo Bay","Orange Grove","Billy Folly","Point Pirouette"};
    private boolean savedOnly;
    private volatile int generation; // read by the photo threads
    private static final int FEED_PAGE = 12;
    private int visibleLimit = FEED_PAGE;
    /** Home feed business cards (owner, 2026-12-21, same as the website): next listing every 8 s. */
    private static final int TURN_MS = 8000;
    private int turn;
    private final int turnSeed = new java.util.Random().nextInt(1000);
    private java.util.Map<String, List<JSONObject>> businessGroups = new java.util.HashMap<>();
    /** Drawn business cards: [row, card view, seller id], swapped in place on each turn. */
    private final List<Object[]> businessSlots = new ArrayList<>();
    private final Runnable turnTick = new Runnable() {
        @Override public void run() {
            postDelayed(this, TURN_MS);
            boolean noMotion = android.provider.Settings.Global.getFloat(getContext().getContentResolver(),
                android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
            if (!isShown() || businessSlots.isEmpty() || noMotion) return;
            turn++;
            for (Object[] slot : businessSlots) {
                LinearLayout row = (LinearLayout) slot[0];
                View old = (View) slot[1];
                String seller = (String) slot[2];
                int index = row.indexOfChild(old);
                List<JSONObject> group = businessGroups.get(seller);
                if (index < 0 || group == null || group.size() < 2) continue;
                View next = businessCard(turnOf(seller, group, turn, turnSeed), seller, group.size(), generation);
                row.removeViewAt(index);
                row.addView(next, index, old.getLayoutParams());
                next.setAlpha(0f); next.animate().alpha(1f).setDuration(600);
                slot[1] = next;
            }
        }
    };

    SXMBrowseScreen(Context context, Consumer<String> open, Runnable post, Runnable alerts,
                    Consumer<Boolean> languageChanged, boolean french) {
        super(context);
        this.open = open; this.post = post; this.alerts = alerts;
        this.languageChanged = languageChanged; this.french = french;
        saved = new HashSet<>(context.getSharedPreferences("sxm.browse", 0).getStringSet("saved", new HashSet<>()));
        try {
            JSONArray stored = new JSONArray(context.getSharedPreferences("sxm.browse", 0).getString("savedRows", "[]"));
            for (int i = 0; i < stored.length(); i++) {
                JSONObject row = stored.optJSONObject(i);
                if (row != null) savedRows.add(row);
            }
        } catch (Exception ignored) {}
        setBackgroundColor(PAPER);
        setFillViewport(true);
        LinearLayout page = new LinearLayout(context);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setPadding(dp(16), dp(16), dp(16), dp(24));
        addView(page);
        // Same order and look as the iPhone home (owner, 2026-12-22): logo + title, search + filters,
        // ad, "Two sides" banner, category icons, area, Individuals / Pro, then "Fresh finds".
        LinearLayout top = new LinearLayout(context);
        top.setGravity(Gravity.CENTER_VERTICAL);
        page.addView(top, new LinearLayout.LayoutParams(-1, dp(56)));
        ImageView logo = new ImageView(context);
        logo.setImageResource(R.drawable.market_logo);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        top.addView(logo, new LinearLayout.LayoutParams(dp(44), dp(44)));
        LinearLayout titleGroup = new LinearLayout(context);
        titleGroup.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(0, -2, 1);
        titleParams.leftMargin = dp(10);
        top.addView(titleGroup, titleParams);
        // "Buy" teal, "Sell" sun, "Trade" coral, then "SXM" spaced: the iPhone SXMBrandTitle colours.
        android.text.SpannableString brandWords = new android.text.SpannableString("Buy Sell Trade");
        brandWords.setSpan(new android.text.style.ForegroundColorSpan(SEA), 0, 3, 0);
        brandWords.setSpan(new android.text.style.ForegroundColorSpan(Color.rgb(242, 183, 5)), 4, 8, 0);
        brandWords.setSpan(new android.text.style.ForegroundColorSpan(Color.rgb(228, 87, 46)), 9, 14, 0);
        TextView brand = label("", 19, true);
        brand.setText(brandWords);
        brand.setTypeface(Typeface.create("sans-serif-black", Typeface.NORMAL));
        brand.setSingleLine(true);
        titleGroup.addView(brand);
        TextView brandPlace = label("SXM", 12, true);
        brandPlace.setTypeface(Typeface.create("sans-serif-black", Typeface.NORMAL));
        brandPlace.setLetterSpacing(.33f);
        titleGroup.addView(brandPlace);
        titleGroup.setContentDescription("Buy Sell Trade SXM");
        header = label("", 1, false);
        tagline = label("", 1, false);
        globe = new ImageView(context);
        globe.setImageResource(R.drawable.ic_globe);
        globe.setColorFilter(SEA);
        globe.setContentDescription(french ? "Langue" : "Language");
        LinearLayout.LayoutParams globeParams = new LinearLayout.LayoutParams(dp(24), dp(24));
        globeParams.rightMargin = dp(8);
        top.addView(globe, globeParams);
        LinearLayout language = new LinearLayout(context);
        language.setGravity(Gravity.CENTER);
        language.setPadding(dp(3), dp(3), dp(3), dp(3));
        language.setBackground(shape(Color.argb(31, 11, 110, 127), 14));
        top.addView(language, new LinearLayout.LayoutParams(dp(86), dp(40)));
        frButton = languageOption("FR"); enButton = languageOption("EN");
        language.addView(frButton, new LinearLayout.LayoutParams(0, -1, 1));
        language.addView(enButton, new LinearLayout.LayoutParams(0, -1, 1));
        frButton.setOnClickListener(v -> changeLanguage(true));
        enButton.setOnClickListener(v -> changeLanguage(false));
        // Pull down at the top of the page refreshes, like the iPhone (no button).
        refreshButton = label("", 1, false);
        bellButton = label("", 1, false);
        bellButton.setGravity(Gravity.CENTER);
        bellButton.setCompoundDrawables(icon(R.drawable.ic_bell, SEA, 24), null, null, null);
        bellButton.setPadding(dp(8), 0, 0, 0);
        bellButton.setOnClickListener(v -> alerts.run());
        top.addView(bellButton, new LinearLayout.LayoutParams(dp(40), dp(44)));

        LinearLayout searchRow = new LinearLayout(context);
        searchRow.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams searchRowParams = new LinearLayout.LayoutParams(-1, dp(50));
        searchRowParams.topMargin = dp(14); page.addView(searchRow, searchRowParams);
        search = new EditText(context);
        search.setSingleLine(true);
        search.setTextSize(16);
        search.setHint(french ? "Que cherchez-vous ?" : "What are you looking for?");
        search.setBackground(shape(Color.WHITE, 16));
        search.setCompoundDrawables(icon(R.drawable.ic_search, SEA, 22), null, null, null);
        search.setCompoundDrawablePadding(dp(10));
        search.setPadding(dp(14), 0, dp(14), 0);
        searchRow.addView(search, new LinearLayout.LayoutParams(0, -1, 1));
        TextView filterButton = label("", 1, false);
        filterButton.setGravity(Gravity.CENTER);
        filterButton.setBackground(shape(SEA, 16));
        filterButton.setCompoundDrawables(icon(R.drawable.ic_tune, Color.WHITE, 24), null, null, null);
        filterButton.setPadding(dp(13), 0, 0, 0);
        filterButton.setContentDescription(french ? "Filtres et catégories" : "Filters and categories");
        filterButton.setOnClickListener(v -> showCategories());
        LinearLayout.LayoutParams filterParams = new LinearLayout.LayoutParams(dp(50), dp(50));
        filterParams.leftMargin = dp(10); searchRow.addView(filterButton, filterParams);
        searchAdContainer = new LinearLayout(context);
        searchAdContainer.setOrientation(LinearLayout.VERTICAL);
        searchAdContainer.setGravity(Gravity.CENTER_HORIZONTAL);
        searchAdContainer.setPadding(dp(10), dp(8), dp(10), dp(8));
        searchAdContainer.setBackground(outlinedShape(Color.rgb(244, 249, 247), 12, Color.rgb(218, 230, 227)));
        searchAdContainer.setVisibility(View.GONE);
        LinearLayout.LayoutParams searchAdParams = new LinearLayout.LayoutParams(-1, -2);
        searchAdParams.topMargin = dp(12);
        page.addView(searchAdContainer, searchAdParams);
        search.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            public void onTextChanged(CharSequence s, int start, int before, int count) { render(); }
            public void afterTextChanged(Editable s) {}
        });

        spotlight = new LinearLayout(context);
        spotlight.setGravity(Gravity.CENTER_VERTICAL);
        spotlight.setPadding(dp(18), dp(18), dp(18), dp(18));
        GradientDrawable glow = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{SEA, INK});
        glow.setCornerRadius(dp(20)); spotlight.setBackground(glow);
        LinearLayout.LayoutParams spotlightParams = new LinearLayout.LayoutParams(-1, -2);
        spotlightParams.topMargin = dp(18); page.addView(spotlight, spotlightParams);
        LinearLayout spotlightCopy = new LinearLayout(context);
        spotlightCopy.setOrientation(LinearLayout.VERTICAL);
        spotlight.addView(spotlightCopy, new LinearLayout.LayoutParams(0, -2, 1));
        spotlightEyebrow = label("", 10, true);
        spotlightEyebrow.setTextColor(Color.argb(204, 255, 255, 255));
        spotlightEyebrow.setLetterSpacing(.12f);
        spotlightCopy.addView(spotlightEyebrow);
        spotlightTitle = label("", 19, true); spotlightTitle.setTextColor(Color.WHITE);
        spotlightTitle.setPadding(0, dp(4), 0, dp(4));
        spotlightCopy.addView(spotlightTitle);
        spotlightCaption = label("", 12, false);
        spotlightCaption.setTextColor(Color.argb(230, 255, 255, 255));
        spotlightCopy.addView(spotlightCaption);
        spotlightAction = label("", 1, false);
        spotlightAction.setBackground(shape(Color.WHITE, 21));
        spotlightAction.setCompoundDrawables(icon(R.drawable.ic_arrow_up_right, SEA, 24), null, null, null);
        spotlightAction.setPadding(dp(9), 0, 0, 0);
        spotlightAction.setGravity(Gravity.CENTER_VERTICAL);
        spotlightAction.setOnClickListener(v -> post.run());
        LinearLayout.LayoutParams spotlightActionParams = new LinearLayout.LayoutParams(dp(42), dp(42));
        spotlightActionParams.leftMargin = dp(12); spotlight.addView(spotlightAction, spotlightActionParams);

        filters = new LinearLayout(context);
        filters.setOrientation(LinearLayout.VERTICAL);
        page.addView(filters);
        locationCard = new LinearLayout(context);
        locationCard.setGravity(Gravity.CENTER_VERTICAL);
        locationCard.setPadding(dp(14), dp(14), dp(14), dp(14));
        locationCard.setBackground(outlinedShape(Color.WHITE, 17, Color.argb(56, 11, 110, 127)));
        // Pin, then "WHERE TO SEARCH?" over the area, then "EXPLORE ⌄" (iPhone locationPicker).
        ImageView pin = new ImageView(context);
        pin.setImageResource(R.drawable.ic_location);
        pin.setColorFilter(SEA);
        locationCard.addView(pin, new LinearLayout.LayoutParams(dp(26), dp(26)));
        LinearLayout locationCopy = new LinearLayout(context);
        locationCopy.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams copyParams = new LinearLayout.LayoutParams(0, -2, 1);
        copyParams.leftMargin = dp(12);
        locationCard.addView(locationCopy, copyParams);
        locationEyebrow = label("", 10, true);
        locationEyebrow.setTextColor(SEA);
        locationEyebrow.setLetterSpacing(0.12f);
        locationCopy.addView(locationEyebrow);
        locationPicker = label("", 16, true);
        locationPicker.setTextColor(INK);
        locationPicker.setSingleLine(true);
        locationPicker.setEllipsize(android.text.TextUtils.TruncateAt.END);
        locationCopy.addView(locationPicker);
        locationCaption = label("", 1, false);
        locationAction = label("", 10, true);
        locationAction.setTextColor(SEA);
        locationAction.setGravity(Gravity.CENTER_VERTICAL);
        locationAction.setCompoundDrawables(null, null, icon(R.drawable.ic_chevron_down, SEA, 18), null);
        locationAction.setCompoundDrawablePadding(dp(4));
        LinearLayout.LayoutParams exploreParams = new LinearLayout.LayoutParams(-2, -2);
        exploreParams.leftMargin = dp(8);
        locationCard.addView(locationAction, exploreParams);
        locationCard.setOnClickListener(v -> showLocations());
        buildFilters();
        sponsoredTop = new SXMSponsoredView(context, "content-1");
        sponsoredFeed = new SXMSponsoredView(context, "feed");
        sponsoredRestaurant = new SXMSponsoredView(context, "restaurant");
        LinearLayout.LayoutParams sponsoredParams = new LinearLayout.LayoutParams(-1, 1);
        sponsoredParams.topMargin = dp(12);
        heading = label("", 25, true);
        heading.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
        LinearLayout.LayoutParams headingParams = new LinearLayout.LayoutParams(-1, -2);
        headingParams.topMargin = dp(18); headingParams.bottomMargin = dp(12);
        page.addView(heading, headingParams);
        locationSubtitle = label("", 1, false); // iPhone: no line under "Fresh finds"
        status = label("", 13, false); page.addView(status);
        adContainer = new LinearLayout(context);
        adContainer.setOrientation(LinearLayout.VERTICAL);
        adContainer.setGravity(Gravity.CENTER_HORIZONTAL);
        adContainer.setPadding(0, dp(12), 0, dp(12));
        adContainer.setBackground(outlinedShape(Color.rgb(244, 249, 247), 16,
            Color.rgb(218, 230, 227)));
        adContainer.setVisibility(View.GONE);
        grid = new LinearLayout(context); grid.setOrientation(LinearLayout.VERTICAL); page.addView(grid);
        page.addView(sponsoredTop, sponsoredParams);
        sponsoredTop.loadCampaign(french);
        cta = button("");
        cta.setBackground(shape(SEA, 18));
        cta.setCompoundDrawables(icon(R.drawable.ic_camera, Color.WHITE, 20), null, null, null);
        cta.setCompoundDrawablePadding(dp(8));
        cta.setPadding(dp(18), 0, dp(18), 0);
        LinearLayout.LayoutParams ctaParams = new LinearLayout.LayoutParams(-1, dp(54));
        ctaParams.topMargin = dp(24); page.addView(cta, ctaParams);
        // Last block of Discover: part of the scrolling page, so it never covers a listing or the tab bar.
        bottomAdContainer = new LinearLayout(context);
        bottomAdContainer.setOrientation(LinearLayout.VERTICAL);
        bottomAdContainer.setGravity(Gravity.CENTER_HORIZONTAL);
        bottomAdContainer.setPadding(dp(10), dp(10), dp(10), dp(10));
        bottomAdContainer.setBackground(outlinedShape(Color.rgb(244, 249, 247), 16, Color.rgb(218, 230, 227)));
        bottomAdContainer.setVisibility(View.GONE);
        LinearLayout.LayoutParams bottomAdParams = new LinearLayout.LayoutParams(-1, -2);
        bottomAdParams.topMargin = dp(24);
        bottomAdParams.bottomMargin = dp(16);
        page.addView(bottomAdContainer, bottomAdParams);
        cta.setOnClickListener(v -> post.run());
        updateLanguageText();
        try {
            JSONArray cached = new JSONArray(context.getSharedPreferences("sxm.browse", 0).getString("feed", "[]"));
            setRows(cached);
        } catch (Exception ignored) {}
        render();
        refresh();
    }

    private void showLocations() {
        String[] choices = french ? new String[]{"Toute l'île", "Côté français", "Côté hollandais"} :
            new String[]{"Whole island", "French side", "Dutch side"};
        new android.app.AlertDialog.Builder(getContext())
            .setTitle(french ? "Où chercher ?" : "Where to search?")
            .setItems(choices, (dialog, which) -> {
                if (which == 0) { chooseLocation("", ""); return; }
                String chosenSide = which == 1 ? "fr" : "nl";
                String[] districts = which == 1 ? AREAS_FR : AREAS_NL;
                String[] items = new String[districts.length + 1];
                items[0] = french ? "Tous les quartiers" : "All areas";
                System.arraycopy(districts, 0, items, 1, districts.length);
                new android.app.AlertDialog.Builder(getContext()).setTitle(choices[which])
                    .setItems(items, (areaDialog, index) -> chooseLocation(chosenSide, index == 0 ? "" : districts[index - 1]))
                    .setNegativeButton(french ? "Annuler" : "Cancel", null).show();
            }).setNegativeButton(french ? "Annuler" : "Cancel", null).show();
    }

    private void chooseLocation(String chosenSide, String chosenArea) {
        side = chosenSide; area = chosenArea; visibleLimit = FEED_PAGE;
        updateLocationText();
        render();
    }

    private void updateLocationText() {
        String label = side.isEmpty() ? (french ? "Toute l'île" : "Whole island") :
            side.equals("fr") ? (french ? "Côté français" : "French side") : (french ? "Côté hollandais" : "Dutch side");
        locationEyebrow.setText(french ? "OÙ CHERCHER ?" : "WHERE TO SEARCH?");
        locationAction.setText(french ? "CHOISIR" : "EXPLORE");
        locationPicker.setText(area.isEmpty() ? label : area);
        locationCaption.setText(area.isEmpty()
            ? (side.isEmpty() ? (french ? "Les bonnes affaires des deux côtés" : "Great finds on both sides")
                : (french ? "Explorez tous les quartiers" : "Explore every neighborhood"))
            : (french ? "Découvrez les annonces du quartier" : "Discover listings in this area"));
        locationCard.setContentDescription((french ? "Choisir une zone : " : "Choose an area: ") + locationPicker.getText());
    }

    private void changeLanguage(boolean useFrench) {
        if (french == useFrench) return;
        applyLanguage(useFrench);
        languageChanged.accept(french);
    }

    void applyLanguage(boolean useFrench) {
        if (french == useFrench) return;
        french = useFrench;
        sponsoredTop.loadCampaign(french);
        if (sponsoredRestaurant.getUrl() != null) sponsoredRestaurant.loadCampaign(french);
        if (sponsoredFeed.getUrl() != null) sponsoredFeed.loadCampaign(french);
        getContext().getSharedPreferences("sxm.browse", 0).edit().putBoolean("french", french).apply();
        status.setText("");
        updateLanguageText();
    }

    private void updateLanguageText() {
        header.setText(savedOnly ? (french ? "Favoris" : "Saved") :
            (french ? "Découvrir" : "Discover"));
        tagline.setText(french ? "Des trouvailles sur toute l'île" : "Good finds across the island");
        search.setHint(french ? "Que cherchez-vous ?" : "What are you looking for?");
        refreshButton.setContentDescription(french ? "Actualiser les annonces" : "Refresh listings");
        bellButton.setContentDescription(french ? "Notifications" : "Notifications");
        frButton.setBackground(shape(french ? SEA : Color.TRANSPARENT, 11));
        enButton.setBackground(shape(french ? Color.TRANSPARENT : SEA, 11));
        frButton.setTextColor(french ? Color.WHITE : INK);
        enButton.setTextColor(french ? INK : Color.WHITE);
        frButton.setContentDescription(french ? "Français sélectionné" : "Switch to French");
        enButton.setContentDescription(french ? "Passer en anglais" : "English selected");
        frButton.setSelected(french); enButton.setSelected(!french);
        if (adDisclosure != null) adDisclosure.setText(french ? "PUBLICITÉ" : "ADVERTISEMENT");
        if (searchAdDisclosure != null) searchAdDisclosure.setText(french ? "PUBLICITÉ" : "ADVERTISEMENT");
        globe.setContentDescription(french ? "Langue" : "Language");
        cta.setText(french ? "Un objet à vendre ? Ajoutez vos photos" : "Selling something? Add your photos");
        spotlightEyebrow.setText(french ? "LE MARCHÉ LOCAL · SXM" : "THE LOCAL MARKET · SXM");
        spotlightTitle.setText(french ? "Deux côtés. Un marché." : "Two sides. One market.");
        spotlightCaption.setText(french ? "Achetez et vendez sur toute l'île" : "Buy and sell across the island");
        spotlightAction.setContentDescription(french ? "Publier" : "Post");
        buildFilters();
        updateLocationText();
        render();
    }

    private int dp(float n) { return (int) (n * getResources().getDisplayMetrics().density + .5f); }
    private GradientDrawable shape(int color, int radius) {
        GradientDrawable d = new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(radius)); return d;
    }
    private GradientDrawable outlinedShape(int color, int radius, int border) {
        GradientDrawable d = shape(color, radius); d.setStroke(dp(1), border); return d;
    }
    private TextView languageOption(String text) {
        TextView option = label(text, 13, true); option.setTextColor(Color.WHITE);
        option.setGravity(Gravity.CENTER); option.setMinHeight(dp(34)); return option;
    }
    private android.graphics.drawable.Drawable icon(int res, int color, int size) {
        android.graphics.drawable.Drawable d = androidx.appcompat.content.res.AppCompatResources.getDrawable(getContext(), res).mutate();
        d.setTint(color); d.setBounds(0, 0, dp(size), dp(size)); return d;
    }
    private TextView label(String text, int size, boolean bold) {
        TextView view = new TextView(getContext()); view.setText(text); view.setTextColor(INK); view.setTextSize(size);
        if (bold) view.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return view;
    }
    private TextView button(String text) {
        TextView b = label(text, 14, true); b.setTextColor(Color.WHITE); b.setGravity(Gravity.CENTER);
        b.setBackground(shape(SEA, 15)); return b;
    }
    /** From the website (SXMLayout.categoryCatalog): categories and subcategories in its order and language. */
    void setCatalog(String json) {
        try { catalog = new JSONObject(json); } catch (Exception e) { return; }
        buildFilters();
        render();
    }
    private void buildFilters() {
        filters.removeAllViews();
        addShortcuts();
        addSubcategoryRow();
        if (locationCard.getParent() != null) ((android.view.ViewGroup) locationCard.getParent()).removeView(locationCard);
        LinearLayout.LayoutParams pickerParams = new LinearLayout.LayoutParams(-1, -2);
        pickerParams.topMargin = dp(14);
        filters.addView(locationCard, pickerParams);
        if (!savedOnly) addKindRow();
    }
    /** iPhone shortcuts row: All, Cars, Homes, Electronics, More (All and More open the full list). */
    private void addShortcuts() {
        LinearLayout row = new LinearLayout(getContext());
        LinearLayout.LayoutParams rowParams = new LinearLayout.LayoutParams(-1, dp(70));
        rowParams.topMargin = dp(14);
        filters.addView(row, rowParams);
        String[] names = french ? new String[]{"Tout", "Véhicules", "Logements", "Électronique", "Plus"} :
            new String[]{"All", "Cars", "Homes", "Electronics", "More"};
        String[] values = {"*", "voit", "immo", "elec", "*"};
        int[] icons = {R.drawable.ic_grid, R.drawable.ic_car, R.drawable.ic_house, R.drawable.ic_laptop, R.drawable.ic_grid};
        for (int i = 0; i < names.length; i++) {
            final String value = values[i];
            boolean active = category.equals(value);
            TextView item = label(names[i], 12, false);
            item.setGravity(Gravity.CENTER);
            item.setSingleLine(true);
            item.setTextColor(active ? SEA : INK);
            item.setCompoundDrawables(null, icon(icons[i], active ? SEA : INK, 28), null, null);
            item.setCompoundDrawablePadding(dp(8));
            item.setBackground(shape(active ? Color.argb(23, 11, 110, 127) : Color.TRANSPARENT, 12));
            item.setSelected(active);
            item.setOnClickListener(v -> {
                if (value.equals("*")) { showCategories(); return; }
                category = category.equals(value) ? "" : value;
                subcategory = "";
                resetShowroom();
                visibleLimit = FEED_PAGE;
                buildFilters();
                render();
            });
            row.addView(item, new LinearLayout.LayoutParams(0, -1, 1));
        }
    }
    private void addKindRow() {
        String[] names = french ? new String[]{"Toutes", "Particuliers", "Pro"} : new String[]{"All", "Individuals", "Pro"};
        String[] values = {"", "user", "pro"};
        HorizontalScrollView horizontal = new HorizontalScrollView(getContext());
        horizontal.setHorizontalScrollBarEnabled(false);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, dp(38));
        params.topMargin = dp(14); filters.addView(horizontal, params);
        LinearLayout row = new LinearLayout(getContext());
        horizontal.addView(row);
        for (int i = 0; i < names.length; i++) {
            final String value = values[i];
            boolean active = kindFilter.equals(value);
            TextView chip = label(names[i], 13, true);
            chip.setGravity(Gravity.CENTER); chip.setSingleLine(true);
            chip.setTextColor(active ? Color.WHITE : INK);
            chip.setPadding(dp(14), 0, dp(14), 0);
            chip.setBackground(outlinedShape(active ? SEA : Color.WHITE, 19, active ? SEA : Color.rgb(219, 229, 226)));
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-2, -1);
            cp.rightMargin = dp(8); row.addView(chip, cp);
            chip.setOnClickListener(v -> { kindFilter = value; visibleLimit = FEED_PAGE; buildFilters(); render(); });
        }
    }
    /** Whole-business page ad (Studio "rentalbiz" / "realbiz"): it stays on the business page. */
    static boolean isBusinessPage(JSONObject l) {
        JSONObject details = l.optJSONObject("details");
        String tpl = details == null ? "" : details.optString("tpl");
        return tpl.equals("rentalbiz") || tpl.equals("realbiz");
    }
    /** Pro sellers with 3+ listings in this list (page ads left out), in feed order. */
    static java.util.Map<String, List<JSONObject>> businessGroups(List<JSONObject> rows) {
        java.util.Map<String, List<JSONObject>> groups = new java.util.LinkedHashMap<>();
        for (JSONObject l : rows) {
            String seller = l.optString("seller_id", "");
            if (!l.optBoolean("is_pro") || seller.isEmpty() || seller.equals("null") || isBusinessPage(l)) continue;
            groups.computeIfAbsent(seller, k -> new ArrayList<>()).add(l);
        }
        groups.values().removeIf(group -> group.size() < 3);
        return groups;
    }
    /** The listing a business card shows: a different start per business and per app launch, then in turn. */
    static JSONObject turnOf(String seller, List<JSONObject> group, int turn, int seed) {
        int start = Math.floorMod(seller.hashCode() + seed, group.size());
        return group.get((start + turn) % group.size());
    }
    /** One card per grouped business, where its first listing (or page ad) would be; the others are left out. */
    static List<JSONObject> onePerBusiness(List<JSONObject> rows, java.util.Map<String, List<JSONObject>> groups, int turn, int seed) {
        java.util.Set<String> placed = new java.util.HashSet<>();
        List<JSONObject> out = new ArrayList<>();
        for (JSONObject l : rows) {
            String seller = l.optString("seller_id", "");
            List<JSONObject> group = l.optBoolean("is_pro") ? groups.get(seller) : null;
            if (group == null) out.add(l);
            else if (placed.add(seller)) out.add(turnOf(seller, group, turn, seed));
        }
        return out;
    }
    /** The card plus the website's "See all 8 cars" button that opens the business page. */
    private View businessCard(JSONObject l, String seller, int count, int currentGeneration) {
        LinearLayout box = new LinearLayout(getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        box.addView(card(l, currentGeneration), new LinearLayout.LayoutParams(-1, 0, 1));
        String cat = l.optString("category");
        String word = cat.equals("locvoit") ? (french ? "voitures" : "cars") : cat.equals("immo") ? (french ? "biens" : "properties") :
            "dealer-inventory".equals(l.optString("subcategory")) ? (french ? "véhicules" : "vehicles") : (french ? "annonces" : "listings");
        String name = l.optString("seller_name", "").trim();
        String action = (french ? "Voir les " + count + " " : "See all " + count + " ") + word + " ›";
        TextView more = label((name.isEmpty() || name.equals("null") ? "" : name + "\n") + action, 14, true);
        more.setTextColor(Color.rgb(10, 90, 102));
        more.setGravity(Gravity.CENTER);
        more.setMaxLines(2);
        more.setEllipsize(android.text.TextUtils.TruncateAt.END);
        more.setMinHeight(dp(44));
        more.setPadding(dp(8), dp(6), dp(8), dp(6));
        GradientDrawable fill = new GradientDrawable();
        fill.setColor(Color.rgb(227, 241, 242)); fill.setCornerRadius(dp(12)); fill.setStroke(dp(2), SEA);
        more.setBackground(fill);
        more.setOnClickListener(v -> open.accept("?business=" + seller));
        LinearLayout.LayoutParams mp = new LinearLayout.LayoutParams(-1, -2); mp.topMargin = dp(6);
        box.addView(more, mp);
        return box;
    }
    private boolean kindMatches(JSONObject l) {
        switch (kindFilter) {
            case "pro": return l.optBoolean("is_pro");
            case "user": return !l.optBoolean("is_pro");
            case "wanted": return l.optBoolean("is_wanted");
            default: return true;
        }
    }
    /** Chips for the subcategories that have listings in the picked category, with their count. */
    private void addSubcategoryRow() {
        if (category.isEmpty() || savedOnly || showroomMode().equals("dealer") || catalog == null) return;
        JSONObject subs = catalog.optJSONObject("subs");
        JSONArray list = subs == null ? null : subs.optJSONArray(category);
        if (list == null) return;
        java.util.Map<String, Integer> counts = new java.util.HashMap<>();
        for (JSONObject l : listings) {
            if (category.equals(l.optString("category"))) counts.merge(l.optString("subcategory"), 1, Integer::sum);
        }
        List<String> names = new ArrayList<>(), values = new ArrayList<>();
        names.add(french ? "Tout" : "All"); values.add("");
        for (int i = 0; i < list.length(); i++) {
            JSONArray s = list.optJSONArray(i);
            Integer n = s == null ? null : counts.get(s.optString(0));
            if (n == null || n == 0) continue;
            names.add(s.optString(1) + " · " + n); values.add(s.optString(0));
        }
        if (values.size() < 2) return;
        HorizontalScrollView horizontal = new HorizontalScrollView(getContext());
        horizontal.setHorizontalScrollBarEnabled(false);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, dp(40));
        params.topMargin = dp(8); filters.addView(horizontal, params);
        LinearLayout row = new LinearLayout(getContext());
        horizontal.addView(row);
        for (int i = 0; i < names.size(); i++) {
            final String value = values.get(i);
            boolean active = subcategory.equals(value);
            TextView chip = label(names.get(i), 13, active);
            chip.setGravity(Gravity.CENTER); chip.setSingleLine(true);
            chip.setTextColor(active ? Color.WHITE : INK);
            chip.setPadding(dp(15), 0, dp(15), 0);
            chip.setBackground(outlinedShape(active ? SEA : Color.WHITE, 13, active ? SEA : Color.rgb(219, 229, 226)));
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-2, -1);
            cp.rightMargin = dp(8); row.addView(chip, cp);
            chip.setOnClickListener(v -> {
                subcategory = subcategory.equals(value) ? "" : value;
                visibleLimit = FEED_PAGE;
                buildFilters();
                render();
            });
        }
    }
    private void showCategories() {
        // The website's list (order and names) when it has arrived; otherwise the same list built in.
        List<String> idList = new ArrayList<>(), nameList = new ArrayList<>();
        idList.add(""); nameList.add(french ? "Toutes" : "All");
        JSONArray cats = catalog == null ? null : catalog.optJSONArray("cats");
        if (cats != null && cats.length() > 0) {
            for (int i = 0; i < cats.length(); i++) {
                JSONArray c = cats.optJSONArray(i);
                if (c != null) { idList.add(c.optString(0)); nameList.add(c.optString(1)); }
            }
        } else {
            String[] ids = {"voit", "scoot", "locvoit", "immo", "elec", "meub", "menag", "mode", "job", "serv",
                "beauty", "pets", "bat", "gaming", "lois", "billet", "food", "dining", "tourism", "transport",
                "pro", "autres"};
            String[] fr = {"Véhicules", "Motos, scooters & vélos", "Location de voitures", "Immobilier", "Électronique",
                "Maison & meubles", "Électroménager", "Mode", "Emploi", "Services", "Beauté", "Animaux", "Bateaux",
                "Jeux vidéo", "Loisirs & sport", "Billetterie", "Alimentation", "Restaurants & bars",
                "Excursions & activités", "Taxis & transferts", "Matériel pro", "Plus"};
            String[] en = {"Vehicles", "Motorbikes, scooters & bikes", "Car rentals", "Property", "Electronics",
                "Home & furniture", "Household equipment", "Fashion", "Jobs", "Services", "Beauty", "Pets", "Boats",
                "Gaming", "Leisure & sport", "Tickets", "Food & drinks", "Restaurants & bars", "Tours & activities",
                "Taxis & transfers", "Business gear", "More"};
            for (int i = 0; i < ids.length; i++) { idList.add(ids[i]); nameList.add(french ? fr[i] : en[i]); }
        }
        new android.app.AlertDialog.Builder(getContext())
            .setTitle(french ? "Catégorie" : "Category")
            .setItems(nameList.toArray(new String[0]), (dialog, which) -> {
                category = idList.get(which); subcategory = ""; resetShowroom(); visibleLimit = FEED_PAGE; buildFilters(); render();
            }).show();
    }
    void showSaved(boolean value) {
        savedOnly = value; search.setText(""); render(); scrollTo(0, 0);
        syncSearchAd();
        syncBottomAd();
        spotlight.setVisibility(savedOnly ? View.GONE : View.VISIBLE);
        sponsoredTop.setVisibility(savedOnly ? View.GONE : View.VISIBLE);
        sponsoredRestaurant.setVisibility(savedOnly ? View.GONE : View.VISIBLE);
        sponsoredTop.refreshVisibility();
        sponsoredRestaurant.refreshVisibility();
        sponsoredFeed.refreshVisibility();
        header.setText(savedOnly ? (french ? "Favoris" : "Saved") : (french ? "Découvrir" : "Discover"));
        adContainer.setVisibility(adsAllowed && inlineAd != null && inlineAd.getTag() == Boolean.TRUE ? View.VISIBLE : View.GONE);
        loadInlineAd();
    }

    void setAdsAllowed(boolean allowed) {
        boolean changed = adsAllowed != allowed;
        adsAllowed = allowed;
        syncSearchAd();
        syncBottomAd();
        if (!allowed) clearSmallAds();
        if (changed) render(); // puts the small banners between the posts, or takes them out
        if (!allowed) {
            removeCallbacks(adRetry);
            adContainer.setVisibility(View.GONE);
            if (inlineAd != null) { inlineAd.destroy(); inlineAd = null; adContainer.removeAllViews(); adDisclosure = null; }
            lastAdAttemptAt = 0;
        } else loadInlineAd();
    }

    private void clearSearchAd() {
        searchAdContainer.setVisibility(View.GONE);
        if (searchAd != null) {
            searchAdContainer.removeAllViews();
            searchAd.destroy();
            searchAd = null;
            searchAdDisclosure = null;
        }
    }

    private void syncSearchAd() {
        if (!adsAllowed || savedOnly || !UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds()) {
            clearSearchAd();
            return;
        }
        if (searchAd != null) return;
        int width = Math.min(420, getResources().getConfiguration().screenWidthDp - 52);
        if (width < 250) return;
        boolean debug = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        AdView banner = new AdView(getContext());
        searchAd = banner;
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" :
            getResources().getString(R.string.admob_home_top_id));
        banner.setAdSize(AdSize.getInlineAdaptiveBannerAdSize(width, 60));
        searchAdDisclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        searchAdDisclosure.setTextColor(SEA);
        searchAdDisclosure.setPadding(0, 0, 0, dp(4));
        searchAdContainer.addView(searchAdDisclosure, new LinearLayout.LayoutParams(-1, -2));
        searchAdContainer.addView(banner, new LinearLayout.LayoutParams(-1, -2));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (searchAd == banner) searchAdContainer.setVisibility(View.VISIBLE);
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                // Google had no ad: our own sponsor card instead of an empty space (owner, 2026-12-19).
                if (searchAd == banner) { SXMSponsoredView.replaceEmptyBanner(banner, french); searchAdContainer.setVisibility(View.VISIBLE); }
            }
        });
        banner.loadAd(new AdRequest.Builder().build());
    }

    private void addSmallAd(int slot) {
        View banner = smallAd(slot);
        if (banner == null) return;
        if (banner.getParent() != null) ((ViewGroup) banner.getParent()).removeView(banner);
        LinearLayout.LayoutParams smallParams = new LinearLayout.LayoutParams(-1, -2);
        smallParams.bottomMargin = dp(12);
        grid.addView(banner, smallParams);
    }

    // Same rules as the other banners: consent, not Pro (adsAllowed). Shown only once Google sends an ad.
    private View smallAd(int slot) {
        if (!adsAllowed || !UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds()) return null;
        if (smallAdContainers[slot] != null) return smallAdContainers[slot];
        int width = Math.min(420, getResources().getConfiguration().screenWidthDp - 52);
        if (width < 250) return null;
        boolean debug = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        LinearLayout box = new LinearLayout(getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(0, dp(8), 0, dp(8));
        box.setBackground(shape(Color.WHITE, 16));
        box.setVisibility(View.GONE);
        TextView disclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        disclosure.setTextColor(SEA);
        disclosure.setGravity(Gravity.CENTER_HORIZONTAL);
        disclosure.setPadding(0, 0, 0, dp(4));
        box.addView(disclosure, new LinearLayout.LayoutParams(-1, -2));
        AdView banner = new AdView(getContext());
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" :
            getResources().getString(R.string.admob_home_feed_small_id));
        banner.setAdSize(AdSize.getInlineAdaptiveBannerAdSize(width, 60));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (smallAds[slot] == banner) box.setVisibility(View.VISIBLE);
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (smallAds[slot] == banner) { SXMSponsoredView.replaceEmptyBanner(banner, french); box.setVisibility(View.VISIBLE); }
            }
        });
        box.addView(banner, new LinearLayout.LayoutParams(-1, -2));
        smallAds[slot] = banner;
        smallAdContainers[slot] = box;
        banner.loadAd(new AdRequest.Builder().build());
        return box;
    }

    private void clearSmallAds() {
        for (int slot = 0; slot < smallAds.length; slot++) {
            if (smallAds[slot] == null) continue;
            if (smallAdContainers[slot].getParent() != null) ((ViewGroup) smallAdContainers[slot].getParent()).removeView(smallAdContainers[slot]);
            smallAds[slot].destroy();
            smallAds[slot] = null;
            smallAdContainers[slot] = null;
        }
    }

    private void clearBottomAd() {
        bottomAdContainer.setVisibility(View.GONE);
        if (bottomAd != null) {
            bottomAdContainer.removeAllViews();
            bottomAd.destroy();
            bottomAd = null;
        }
    }

    // Same rules as the search banner: consent, not Pro (adsAllowed), Discover only. Shown only once Google sends an ad.
    private void syncBottomAd() {
        if (!adsAllowed || savedOnly || !UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds()) {
            clearBottomAd();
            return;
        }
        if (bottomAd != null) return;
        int width = Math.min(420, getResources().getConfiguration().screenWidthDp - 52);
        if (width < 250) return;
        boolean debug = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        AdView banner = new AdView(getContext());
        bottomAd = banner;
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" :
            getResources().getString(R.string.admob_home_bottom_id));
        banner.setAdSize(AdSize.getInlineAdaptiveBannerAdSize(width, 250));
        TextView disclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        disclosure.setTextColor(SEA);
        disclosure.setPadding(0, 0, 0, dp(6));
        bottomAdContainer.addView(disclosure, new LinearLayout.LayoutParams(-1, -2));
        bottomAdContainer.addView(banner, new LinearLayout.LayoutParams(-1, -2));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (bottomAd == banner) bottomAdContainer.setVisibility(View.VISIBLE);
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (bottomAd == banner) { SXMSponsoredView.replaceEmptyBanner(banner, french); bottomAdContainer.setVisibility(View.VISIBLE); }
            }
        });
        banner.loadAd(new AdRequest.Builder().build());
    }

    private void loadInlineAd() {
        if (!adsAllowed || inlineAd != null ||
            !UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds() ||
            (lastAdAttemptAt != 0 && android.os.SystemClock.elapsedRealtime() - lastAdAttemptAt < 60000)) return;
        lastAdAttemptAt = android.os.SystemClock.elapsedRealtime();
        boolean debug = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        AdView view = new AdView(getContext());
        inlineAd = view;
        view.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" :
            getResources().getString(R.string.admob_home_feed_rect_id));
        int width = Math.max(250, (int) ((getResources().getDisplayMetrics().widthPixels - dp(36)) /
            getResources().getDisplayMetrics().density));
        view.setAdSize(AdSize.getInlineAdaptiveBannerAdSize(width, 300));
        view.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (inlineAd == view) {
                    view.setTag(Boolean.TRUE);
                    adContainer.setVisibility(adsAllowed ? View.VISIBLE : View.GONE);
                }
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (inlineAd == view) {
                    // Our own sponsor card stands in; Google is asked again every 60 s (SXMSponsoredView).
                    SXMSponsoredView.replaceEmptyBanner(view, french);
                    view.setTag(Boolean.TRUE);
                    adContainer.setVisibility(adsAllowed ? View.VISIBLE : View.GONE);
                }
            }
        });
        adDisclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        adDisclosure.setTextColor(SEA);
        adDisclosure.setLetterSpacing(.1f);
        LinearLayout.LayoutParams disclosureParams = new LinearLayout.LayoutParams(-1, -2);
        disclosureParams.leftMargin = dp(12);
        disclosureParams.bottomMargin = dp(8);
        adContainer.addView(adDisclosure, disclosureParams);
        adContainer.addView(view, new LinearLayout.LayoutParams(-1, -2));
        view.loadAd(new AdRequest.Builder().build());
    }

    // Hiding this screen must also hide and pause the ad, or its video layer can keep painting over the web listing page.
    @Override protected void onVisibilityChanged(View changed, int visibility) {
        super.onVisibilityChanged(changed, visibility);
        if (changed == this && bottomAd != null) {
            if (visibility == View.VISIBLE) { bottomAd.setVisibility(View.VISIBLE); bottomAd.resume(); }
            else { bottomAd.pause(); bottomAd.setVisibility(View.GONE); }
        }
        for (AdView small : smallAds) {
            if (changed != this || small == null) continue;
            if (visibility == View.VISIBLE) { small.setVisibility(View.VISIBLE); small.resume(); }
            else { small.pause(); small.setVisibility(View.GONE); }
        }
        if (changed != this || inlineAd == null) return;
        if (visibility == View.VISIBLE) { inlineAd.setVisibility(View.VISIBLE); inlineAd.resume(); }
        else { inlineAd.pause(); inlineAd.setVisibility(View.GONE); }
    }

    // Coming back to the app must not restart the ad while this screen is hidden behind the web page.
    void resumeAd() {
        if (getVisibility() != View.VISIBLE) return;
        if (inlineAd != null) inlineAd.resume();
        if (bottomAd != null) bottomAd.resume();
        for (AdView small : smallAds) if (small != null) small.resume();
    }
    void pauseAd() { if (inlineAd != null) inlineAd.pause(); if (bottomAd != null) bottomAd.pause(); for (AdView small : smallAds) if (small != null) small.pause(); }
    void destroyAd() { removeCallbacks(adRetry); clearSmallAds(); if (inlineAd != null) { inlineAd.destroy(); inlineAd = null; } io.shutdownNow(); }
    private void setRows(JSONArray rows) {
        listings.clear();
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row != null && !row.optString("title").isEmpty()) listings.add(row);
        }
    }
    private long lastRefreshAt = 0;
    /** Reload the feed when coming back to Home or to the app, at most every 20 s, so new posts show without the ↻ button. */
    /** After posting: load the feed now, so the new post is at the top. */
    void refreshNow() { refresh(); }
    void refreshIfStale() {
        if (android.os.SystemClock.elapsedRealtime() - lastRefreshAt > 20000) refresh();
    }
    private void refresh() {
        lastRefreshAt = android.os.SystemClock.elapsedRealtime();
        status.setText(french ? "Chargement des annonces…" : "Loading listings…");
        // shortcut: the word list is not kept offline, so offline search is untranslated; cache it like the feed if that matters.
        if (TRANSLATIONS.isEmpty()) io.execute(() -> {
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL("https://buyselltradesxm.com/search-words.json").openConnection();
                connection.setConnectTimeout(12000); connection.setReadTimeout(12000);
                try {
                    if (connection.getResponseCode() != 200) return;
                    BufferedReader reader = new BufferedReader(new InputStreamReader(
                        connection.getInputStream(), java.nio.charset.StandardCharsets.UTF_8));
                    StringBuilder body = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) body.append(line);
                    loadSearchWords(body.toString());
                    post(() -> { if (search.getText().length() > 0) render(); });
                } finally { connection.disconnect(); }
            } catch (Exception ignored) { /* search keeps working, untranslated */ }
        });
        io.execute(() -> {
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL(ENDPOINT).openConnection();
                connection.setConnectTimeout(12000); connection.setReadTimeout(12000);
                connection.setRequestProperty("apikey", PUBLIC_KEY);
                connection.setRequestProperty("Authorization", "Bearer " + PUBLIC_KEY);
                try {
                    if (connection.getResponseCode() != 200) throw new Exception("HTTP " + connection.getResponseCode());
                    BufferedReader reader = new BufferedReader(new InputStreamReader(
                        connection.getInputStream(), java.nio.charset.StandardCharsets.UTF_8));
                    StringBuilder body = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) body.append(line);
                    String json = body.toString();
                    JSONArray rows = new JSONArray(json);
                    post(() -> {
                        setRows(rows);
                        for (int i = 0; i < savedRows.size(); i++) {
                            String id = savedRows.get(i).optString("id");
                            for (JSONObject current : listings) {
                                if (id.equals(current.optString("id"))) { savedRows.set(i, current); break; }
                            }
                        }
                        getContext().getSharedPreferences("sxm.browse", 0).edit()
                            .putString("savedRows", new JSONArray(savedRows).toString()).apply();
                        getContext().getSharedPreferences("sxm.browse", 0).edit().putString("feed", json).apply();
                        status.setText(""); render();
                        loadBrandLogos(rows);
                    });
                } finally { connection.disconnect(); }
            } catch (Exception error) {
                post(() -> status.setText(french ? "Hors ligne : annonces enregistrées" : "Offline: saved listings"));
            }
        });
    }
    private void loadBrandLogos(JSONArray rows) {
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            String id = row == null ? "" : row.optString("seller_id");
            if (row != null && row.optBoolean("is_pro") && !id.isEmpty() && !ids.contains(id) && ids.size() < 200) ids.add(id);
        }
        if (ids.isEmpty()) return;
        io.execute(() -> {
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL("https://szhaxlmronirhnntlwyb.supabase.co/rest/v1/rpc/seller_brands").openConnection();
                connection.setConnectTimeout(12000); connection.setReadTimeout(12000);
                connection.setRequestMethod("POST"); connection.setDoOutput(true);
                connection.setRequestProperty("apikey", PUBLIC_KEY);
                connection.setRequestProperty("Authorization", "Bearer " + PUBLIC_KEY);
                connection.setRequestProperty("Content-Type", "application/json");
                try {
                    connection.getOutputStream().write(new JSONObject().put("p_ids", new JSONArray(ids)).toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
                    if (connection.getResponseCode() != 200) return;
                    BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream(), java.nio.charset.StandardCharsets.UTF_8));
                    StringBuilder body = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) body.append(line);
                    JSONArray list = new JSONArray(body.toString());
                    String own = "https://szhaxlmronirhnntlwyb.supabase.co/storage/v1/object/public/";
                    java.util.Map<String, String> found = new java.util.HashMap<>();
                    for (int i = 0; i < list.length(); i++) {
                        JSONObject b = list.optJSONObject(i);
                        String logo = b == null ? "" : b.optString("business_logo");
                        if (logo.startsWith(own)) found.put(b.optString("id"), logo);
                    }
                    if (found.isEmpty()) return;
                    post(() -> { brandLogos.clear(); brandLogos.putAll(found); render(); });
                } finally { connection.disconnect(); }
            } catch (Exception ignored) { /* no logos: the cards stay as they are */ }
        });
    }
    private void render() {
        if (grid == null) return;
        generation++;
        moreToShow = false;
        grid.removeAllViews();
        heading.setText(savedOnly ? (french ? "Vos favoris" : "Your saved finds") :
            (french ? "Annonces récentes" : "Fresh finds"));
        locationSubtitle.setText(savedOnly ? (french ? "Les annonces que vous aimez" : "Listings you love") :
            (french ? "Trouvez votre prochain coup de cœur" : "Find your next favorite thing"));
        List<JSONObject> shown = new ArrayList<>();
        String[] terms = searchTerms(search.getText().toString());
        for (JSONObject l : savedOnly ? savedRows : listings) {
            String id = l.optString("id");
            if (savedOnly && !saved.contains(id)) continue;
            if (!category.isEmpty() && !category.equals(l.optString("category"))) continue;
            if (showroomMode().equals("dealer") && !"dealer-inventory".equals(l.optString("subcategory"))) continue;
            if (!subcategory.isEmpty() && !subcategory.equals(l.optString("subcategory"))) continue;
            if (!side.isEmpty() && !side.equals(l.optString("side"))) continue;
            if (!area.isEmpty() && !area.equalsIgnoreCase(l.optString("area"))) continue;
            if (terms.length > 0 && !matchesSearch(l, terms)) continue;
            if (!savedOnly && !kindMatches(l)) continue;
            shown.add(l);
        }
        String showroom = showroomMode();
        businessSlots.clear();
        if (!showroom.isEmpty()) { renderShowroom(showroom, shown); return; }
        boolean homeFeed = !savedOnly && category.isEmpty() && subcategory.isEmpty() && side.isEmpty() && area.isEmpty() &&
            terms.length == 0 && kindFilter.isEmpty();
        businessGroups = homeFeed ? businessGroups(shown) : new java.util.HashMap<>();
        if (!businessGroups.isEmpty()) shown = onePerBusiness(shown, businessGroups, turn, turnSeed);
        if (category.equals("voit") && !savedOnly) {
            LinearLayout.LayoutParams entryParams = new LinearLayout.LayoutParams(-1, -2); entryParams.bottomMargin = dp(14);
            grid.addView(showroomEntry(), entryParams);
        }
        if (category.equals("immo") && !savedOnly) {
            LinearLayout.LayoutParams entryParams = new LinearLayout.LayoutParams(-1, -2); entryParams.bottomMargin = dp(14);
            grid.addView(agencyEntry("estate"), entryParams);
        }
        if (shown.isEmpty()) {
            TextView empty = label(french ? "Aucune annonce ici pour le moment. Essayez un autre quartier ou une autre catégorie." :
                "Nothing here yet. Try another area or category.", 15, false);
            empty.setTextColor(Color.rgb(89, 110, 111));
            empty.setPadding(dp(18), dp(22), dp(18), dp(22));
            empty.setBackground(shape(Color.WHITE, 15));
            grid.addView(empty);
            if (savedOnly) addSavedAd();
            return;
        }
        int width = getResources().getDisplayMetrics().widthPixels;
        boolean twoColumns = width >= dp(300);
        for (int i = 0; i < Math.min(shown.size(), visibleLimit); i += twoColumns ? 2 : 1) {
            LinearLayout row = new LinearLayout(getContext());
            LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(-1, -2); rp.bottomMargin = dp(16);
            grid.addView(row, rp);
            for (int j = i; j < Math.min(shown.size(), Math.min(visibleLimit, i + (twoColumns ? 2 : 1))); j++) {
                JSONObject item = shown.get(j);
                String seller = item.optString("seller_id", "");
                List<JSONObject> group = item.optBoolean("is_pro") ? businessGroups.get(seller) : null;
                View card = group == null ? card(item, generation) : businessCard(item, seller, group.size(), generation);
                if (group != null) businessSlots.add(new Object[]{row, card, seller});
                // Full row height, so the location badge and date line up across the two cards.
                LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(0, -1, 1);
                if (j > i) cp.leftMargin = dp(14); row.addView(card, cp);
                if (twoColumns && j == i && i + 1 >= Math.min(shown.size(), visibleLimit)) {
                    View spacer = new View(getContext());
                    LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(0, 1, 1); sp.leftMargin = dp(14); row.addView(spacer, sp);
                }
            }
            // Order (owner, 2026-12-03, same as the website and iOS): 2 posts, the Google ad,
            // 2 posts, the sponsor box (Majesty), small banners after posts 8 and 20, restaurant after 16.
            int posts = i + (twoColumns ? 2 : 1); // posts drawn so far
            if (!savedOnly && shown.size() > posts && (posts == 8 || posts == 20)) addSmallAd(posts == 8 ? 0 : 1);
            // Where the "show more" button was (owner, 2026-12-14): a banner after every page of 12.
            if (!savedOnly && shown.size() > posts && posts % FEED_PAGE == 0 && posts / FEED_PAGE + 1 < smallAds.length) {
                addSmallAd(posts / FEED_PAGE + 1);
            }
            if (!savedOnly && posts == 2 && shown.size() > 2) {
                LinearLayout.LayoutParams adParams = new LinearLayout.LayoutParams(-1, -2);
                adParams.topMargin = dp(6);
                adParams.bottomMargin = dp(18);
                grid.addView(adContainer, adParams);
            }
            if (!savedOnly && posts == 4 && shown.size() > 4) {
                int previousHeight = sponsoredFeed.getLayoutParams() == null ? 1 : sponsoredFeed.getLayoutParams().height;
                grid.addView(sponsoredFeed, new LinearLayout.LayoutParams(-1, previousHeight));
                if (sponsoredFeed.getUrl() == null) sponsoredFeed.loadCampaign(french);
                sponsoredFeed.post(sponsoredFeed::refreshVisibility);
            }
            if (!savedOnly && i + (twoColumns ? 2 : 1) == 16 && shown.size() > 16) {
                int previousHeight = sponsoredRestaurant.getLayoutParams() == null ? 1 : sponsoredRestaurant.getLayoutParams().height;
                LinearLayout.LayoutParams restaurantParams = new LinearLayout.LayoutParams(-1, previousHeight);
                restaurantParams.topMargin = dp(8);
                restaurantParams.bottomMargin = dp(18);
                grid.addView(sponsoredRestaurant, restaurantParams);
                if (sponsoredRestaurant.getUrl() == null) sponsoredRestaurant.loadCampaign(french);
                sponsoredRestaurant.post(sponsoredRestaurant::refreshVisibility);
            }
        }
        if (savedOnly) addSavedAd();
        moreToShow = shown.size() > visibleLimit;
    }
    // Saved list: always one banner after the last card, even with only a few favourites.
    private void addSavedAd() {
        LinearLayout.LayoutParams adParams = new LinearLayout.LayoutParams(-1, -2);
        adParams.topMargin = dp(6);
        adParams.bottomMargin = dp(18);
        grid.addView(adContainer, adParams);
    }
    // ---- Showrooms (Vehicles > Dealer inventory, Car rentals), same as the website's dealer-showroom.js ----
    private static final int GOLD = Color.rgb(242, 183, 5);
    private boolean dealerShowroom;
    private String showroomSeller = "";

    private String showroomMode() {
        if (savedOnly) return "";
        if (category.equals("locvoit")) return "rental";
        if (category.equals("voit") && dealerShowroom) return "dealer";
        return "";
    }
    private void resetShowroom() { dealerShowroom = false; showroomSeller = ""; }

    private String showroomWord(String key) {
        switch (key) {
            case "inspection": return french ? "Contrôle OK" : "Inspected";
            case "financing": return french ? "Financement" : "Financing";
            case "trade-in": return french ? "Reprise" : "Trade-in";
            case "delivery": return french ? "Livraison" : "Delivery";
            case "registration": return french ? "Immatriculation prise en charge" : "Registration handled";
            case "insurance": return french ? "Aide à l'assurance" : "Insurance assistance";
            case "ac": return french ? "Climatisation" : "Air conditioning";
            case "4x4": return "4x4";
            case "convertible": return french ? "Cabriolet" : "Convertible";
            case "child-seat": return french ? "Siège enfant" : "Child seat";
            case "carplay": return "CarPlay";
            case "airport-sxm": return french ? "Aéroport Juliana" : "Juliana Airport";
            case "airport-gce": return french ? "Aéroport Grand Case" : "Grand Case Airport";
            case "port": return "Port";
            case "hotel": return french ? "À l'hôtel" : "At your hotel";
            default: return null;
        }
    }
    private String rentalType(String sub) {
        switch (sub) {
            case "rental-economy": return french ? "Économique" : "Economy";
            case "rental-compact": return french ? "Compacte" : "Compact";
            case "rental-sedan": return french ? "Berline" : "Sedan";
            case "rental-suv": return french ? "SUV et 4×4" : "SUV & 4×4";
            case "rental-convertible": return french ? "Cabriolet" : "Convertible";
            case "rental-minivan": return french ? "Monospace 7+" : "Minivan 7+";
            case "rental-van": return french ? "Minibus" : "Passenger van";
            case "rental-luxury": return french ? "Luxe" : "Luxury";
            case "rental-vip": return french ? "VIP avec chauffeur" : "VIP with driver";
            case "rental-pickup": return "Pick-up";
            case "rental-scooter": return french ? "Scooter / moto" : "Scooter / motorbike";
            default: return null;
        }
    }
    private List<String> showroomPerks(JSONObject l, String mode) {
        JSONObject details = l.optJSONObject("details");
        JSONObject f = details == null ? new JSONObject() : details.optJSONObject("f");
        if (f == null) f = new JSONObject();
        List<String> out = new ArrayList<>();
        String warranty = f.optString("warranty", "").trim();
        if (mode.equals("dealer") && !warranty.isEmpty())
            out.add((french ? "Garantie " : "Warranty ") + (warranty.length() > 24 ? warranty.substring(0, 24) : warranty));
        String[] keys = mode.equals("rental") ? new String[]{"handover", "equipment"} : new String[]{"perks"};
        for (String key : keys) {
            JSONArray values = f.optJSONArray(key);
            for (int i = 0; values != null && i < values.length(); i++) {
                String word = showroomWord(values.optString(i));
                if (word != null) out.add(word);
            }
        }
        return out.size() > 4 ? out.subList(0, 4) : out;
    }
    private List<String> showroomSpecs(JSONObject l, String mode) {
        JSONObject v = l.optJSONObject("vehicle");
        if (v == null) v = new JSONObject();
        JSONObject details = l.optJSONObject("details");
        JSONObject f = details == null ? null : details.optJSONObject("f");
        List<String> out = new ArrayList<>();
        if (mode.equals("rental")) {
            String type = rentalType(l.optString("subcategory"));
            if (type != null) out.add(type);
            int seats = f == null ? 0 : f.optInt("seats", 0);
            if (seats > 0) out.add(seats + (french ? " places" : " seats"));
        } else {
            if (!v.optString("year").isEmpty()) out.add(v.optString("year"));
            try {
                double km = Double.parseDouble(v.optString("km").replace(" ", ""));
                if (km > 0) out.add(java.text.NumberFormat.getIntegerInstance(french ? java.util.Locale.FRANCE : java.util.Locale.US).format(km) + " km");
            } catch (NumberFormatException ignored) { }
        }
        String gear = v.optString("transmission");
        if (gear.equals("automatic")) out.add("Auto"); else if (gear.equals("manual")) out.add(french ? "Manuelle" : "Manual");
        switch (v.optString("fuel")) {
            case "gas": out.add(french ? "Essence" : "Gas"); break;
            case "diesel": out.add("Diesel"); break;
            case "hybrid": out.add(french ? "Hybride" : "Hybrid"); break;
            case "electric": out.add(french ? "Électrique" : "Electric"); break;
            default: break;
        }
        return out;
    }
    private String showroomSellerName(JSONObject l, String mode) {
        String name = l.optString("seller_name", "").trim();
        if (!name.isEmpty() && !name.equals("null")) return name;
        if (mode.equals("rental")) return french ? "Loueur" : "Rental";
        return french ? "Concessionnaire" : "Dealer";
    }
    private String showroomKey(JSONObject l, String mode) {
        String id = l.optString("seller_id", "");
        return id.isEmpty() || id.equals("null") ? showroomSellerName(l, mode) : id;
    }
    private GradientDrawable showroomGradient(int radius) {
        GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{INK, Color.rgb(11, 74, 85), SEA});
        d.setCornerRadius(dp(radius)); return d;
    }
    private TextView pill(String text, int fill, int color, int size) {
        TextView t = label(text, size, true); t.setTextColor(color); t.setSingleLine(true);
        t.setEllipsize(android.text.TextUtils.TruncateAt.END);
        t.setPadding(dp(9), dp(4), dp(9), dp(4)); t.setBackground(shape(fill, 8)); return t;
    }
    // shortcut: two labels per line keeps each readable on a narrow phone; measure widths if longer rows matter.
    private LinearLayout pillRows(List<String> items, int fill, int color) {
        LinearLayout column = new LinearLayout(getContext()); column.setOrientation(LinearLayout.VERTICAL);
        for (int i = 0; i < items.size(); i += 2) {
            LinearLayout row = new LinearLayout(getContext());
            for (int j = i; j < Math.min(i + 2, items.size()); j++) {
                LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
                if (j > i) p.leftMargin = dp(6);
                row.addView(pill(items.get(j), fill, color, 12), p);
            }
            LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(-1, -2); rp.topMargin = dp(6);
            column.addView(row, rp);
        }
        return column;
    }

    /** Vehicles: the banner that opens the dealer showroom. */
    private View showroomEntry() {
        int count = 0;
        for (JSONObject l : listings) if ("dealer-inventory".equals(l.optString("subcategory"))) count++;
        LinearLayout box = new LinearLayout(getContext()); box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(18), dp(16), dp(18), dp(16)); box.setBackground(showroomGradient(18));
        TextView kicker = label(french ? "SHOWROOM CONCESSIONNAIRES" : "DEALER SHOWROOM", 12, true); kicker.setTextColor(GOLD);
        TextView title = label(french ? "Les voitures des concessionnaires Pro de l'île" : "Cars from the island's Pro dealers", 17, true);
        title.setTextColor(Color.WHITE); title.setPadding(0, dp(4), 0, dp(10));
        String go = count == 0 ? (french ? "Découvrir le showroom" : "Visit the showroom")
            : french ? "Voir les " + count + " voitures" : "See " + count + (count == 1 ? " car" : " cars");
        TextView action = pill(go + " ›", GOLD, INK, 14); action.setPadding(dp(14), dp(7), dp(14), dp(7));
        action.setBackground(shape(GOLD, 20));
        box.addView(kicker); box.addView(title);
        box.addView(action, new LinearLayout.LayoutParams(-2, -2));
        box.setOnClickListener(v -> { dealerShowroom = true; showroomSeller = ""; visibleLimit = FEED_PAGE; render(); });
        box.setContentDescription(title.getText() + ". " + go);
        return box;
    }

    /** Button to the website's directory of agencies (?agencies=estate | rental), same look as the showroom entry. */
    private View agencyEntry(String trade) {
        boolean estate = trade.equals("estate");
        LinearLayout box = new LinearLayout(getContext()); box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(18), dp(16), dp(18), dp(16)); box.setBackground(showroomGradient(18));
        TextView kicker = label(estate ? (french ? "AGENCES IMMOBILIÈRES" : "REAL ESTATE AGENCIES")
            : (french ? "AGENCES DE LOCATION" : "CAR RENTAL AGENCIES"), 12, true);
        kicker.setTextColor(GOLD);
        TextView title = label(estate ? (french ? "Toutes les agences de l'île et leurs biens" : "Every agency on the island and its properties")
            : (french ? "Tous les loueurs de l'île et leur flotte" : "Every rental company on the island and its fleet"), 17, true);
        title.setTextColor(Color.WHITE); title.setPadding(0, dp(4), 0, dp(10));
        String go = french ? "Voir les agences" : "See the agencies";
        TextView action = pill(go + " ›", GOLD, INK, 14); action.setPadding(dp(14), dp(7), dp(14), dp(7));
        action.setBackground(shape(GOLD, 20));
        box.addView(kicker); box.addView(title);
        box.addView(action, new LinearLayout.LayoutParams(-2, -2));
        box.setOnClickListener(v -> open.accept("?agencies=" + trade));
        box.setContentDescription(kicker.getText() + ". " + title.getText());
        return box;
    }

    /** The showroom: banner, row of dealers / agencies, big car cards. */
    private void renderShowroom(String mode, List<JSONObject> shown) {
        boolean rental = mode.equals("rental");
        if (rental) {
            LinearLayout.LayoutParams entryParams = new LinearLayout.LayoutParams(-1, -2); entryParams.bottomMargin = dp(14);
            grid.addView(agencyEntry("rental"), entryParams);
        }
        List<JSONObject> ordered = new ArrayList<>();
        if (rental) {
            for (JSONObject l : shown) if (l.optBoolean("is_pro")) ordered.add(l);
            for (JSONObject l : shown) if (!l.optBoolean("is_pro")) ordered.add(l);
        } else ordered.addAll(shown);
        java.util.LinkedHashMap<String, int[]> counts = new java.util.LinkedHashMap<>();
        java.util.Map<String, String> names = new java.util.HashMap<>();
        java.util.Set<String> proSellers = new HashSet<>();
        for (JSONObject l : ordered) {
            String key = showroomKey(l, mode);
            int[] c = counts.get(key);
            if (c == null) { c = new int[1]; counts.put(key, c); names.put(key, showroomSellerName(l, mode)); }
            c[0]++;
            if (l.optBoolean("is_pro")) proSellers.add(key);
        }
        if (!showroomSeller.isEmpty() && !counts.containsKey(showroomSeller)) showroomSeller = "";

        LinearLayout hero = new LinearLayout(getContext()); hero.setOrientation(LinearLayout.VERTICAL);
        hero.setPadding(dp(20), dp(20), dp(20), dp(20)); hero.setBackground(showroomGradient(22));
        TextView kicker = label(rental ? (french ? "LOCATION DE VOITURES" : "CAR RENTALS") : (french ? "SHOWROOM CONCESSIONNAIRES" : "DEALER SHOWROOM"), 12, true);
        kicker.setTextColor(GOLD); hero.addView(kicker);
        TextView title = label(rental ? (french ? "Louez votre voiture à Saint-Martin" : "Rent your car in St. Martin")
            : (french ? "Les voitures des concessionnaires Pro de Saint-Martin" : "Cars from Pro dealers across St. Martin"), 22, true);
        title.setTextColor(Color.WHITE); title.setPadding(0, dp(6), 0, dp(6)); hero.addView(title);
        TextView text = label(rental ? (french ? "Agences de l'île, prix par jour et par semaine, remise à l'aéroport selon l'agence." : "Island agencies, daily and weekly rates, airport hand-over depending on the agency.")
            : (french ? "Des professionnels vérifiés : garantie, financement et reprise selon le garage." : "Verified businesses: warranty, financing and trade-in, depending on the dealer."), 14, false);
        text.setTextColor(Color.argb(220, 255, 255, 255)); hero.addView(text);
        LinearLayout stats = new LinearLayout(getContext());
        stats.addView(pill(ordered.size() + (french ? " voitures" : " cars"), Color.argb(31, 255, 255, 255), Color.WHITE, 14));
        TextView sellers = pill(counts.size() + (rental ? (french ? " agences" : " agencies") : (french ? " concessionnaires" : " dealers")), Color.argb(31, 255, 255, 255), Color.WHITE, 14);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-2, -2); sp.leftMargin = dp(8); stats.addView(sellers, sp);
        LinearLayout.LayoutParams statsParams = new LinearLayout.LayoutParams(-2, -2); statsParams.topMargin = dp(14); statsParams.bottomMargin = dp(16);
        hero.addView(stats, statsParams);
        TextView action = label(rental ? (french ? "Loueur ? Publiez votre flotte" : "A rental agency? List your fleet")
            : (french ? "Concessionnaire ? Publiez vos voitures" : "A dealer? List your cars"), 15, true);
        action.setGravity(Gravity.CENTER); action.setPadding(dp(18), 0, dp(18), 0); action.setBackground(shape(GOLD, 14));
        action.setOnClickListener(v -> post.run());
        hero.addView(action, new LinearLayout.LayoutParams(-2, dp(46)));
        LinearLayout.LayoutParams heroParams = new LinearLayout.LayoutParams(-1, -2); heroParams.bottomMargin = dp(14);
        grid.addView(hero, heroParams);

        if (counts.size() > 1) {
            android.widget.HorizontalScrollView scroller = new android.widget.HorizontalScrollView(getContext());
            scroller.setHorizontalScrollBarEnabled(false);
            LinearLayout row = new LinearLayout(getContext());
            for (java.util.Map.Entry<String, int[]> e : counts.entrySet()) {
                String key = e.getKey(), name = names.get(key);
                boolean picked = key.equals(showroomSeller);
                LinearLayout chip = new LinearLayout(getContext()); chip.setGravity(Gravity.CENTER_VERTICAL);
                chip.setPadding(dp(4), dp(4), dp(14), dp(4));
                chip.setBackground(outlinedShape(picked ? SEA : Color.WHITE, 24, picked ? SEA : Color.rgb(219, 229, 226)));
                TextView initial = label(name.isEmpty() ? "?" : name.substring(0, 1).toUpperCase(java.util.Locale.ROOT), 14, true);
                initial.setTextColor(GOLD); initial.setGravity(Gravity.CENTER);
                GradientDrawable circle = shape(INK, 17);
                if (proSellers.contains(key)) circle.setStroke(dp(2), GOLD);
                initial.setBackground(circle);
                chip.addView(initial, new LinearLayout.LayoutParams(dp(34), dp(34)));
                TextView label = label(name + "  " + e.getValue()[0], 14, true);
                label.setTextColor(picked ? Color.WHITE : INK); label.setPadding(dp(8), 0, 0, 0);
                chip.addView(label);
                chip.setMinimumHeight(dp(44));
                chip.setOnClickListener(v -> { showroomSeller = picked ? "" : key; render(); });
                chip.setContentDescription(name + ", " + e.getValue()[0]);
                LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-2, -2); cp.rightMargin = dp(8);
                row.addView(chip, cp);
            }
            scroller.addView(row);
            LinearLayout.LayoutParams rowParams = new LinearLayout.LayoutParams(-1, -2); rowParams.bottomMargin = dp(14);
            grid.addView(scroller, rowParams);
        }

        int drawn = 0;
        for (JSONObject l : ordered) {
            if (!showroomSeller.isEmpty() && !showroomSeller.equals(showroomKey(l, mode))) continue;
            if (drawn >= visibleLimit) break;
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-1, -2); cp.bottomMargin = dp(16);
            grid.addView(showroomCard(l, mode, generation), cp);
            drawn++;
        }
        if (drawn == 0) {
            TextView empty = label(rental ? (french ? "Aucune voiture à louer ici. Essayez une autre zone." : "No rental cars here. Try another area.")
                : (french ? "Le showroom ouvre bientôt : les premiers concessionnaires Pro y présenteront leurs voitures." : "The showroom opens soon: the first Pro dealers will show their cars here."), 15, false);
            empty.setPadding(dp(18), dp(22), dp(18), dp(22)); empty.setBackground(shape(Color.WHITE, 15));
            grid.addView(empty);
        } else if (ordered.size() > visibleLimit && showroomSeller.isEmpty()) {
            moreToShow = true;
        }
    }

    private View showroomCard(JSONObject l, String mode, int currentGeneration) {
        boolean rental = mode.equals("rental");
        String badge = !rental ? (french ? "Concessionnaire Pro" : "Pro dealer") : l.optBoolean("is_pro") ? (french ? "Agence Pro" : "Pro agency") : null;
        LinearLayout box = new LinearLayout(getContext()); box.setOrientation(LinearLayout.VERTICAL);
        box.setBackground(outlinedShape(Color.WHITE, 20, badge != null ? Color.argb(166, 242, 183, 5) : Color.rgb(219, 229, 226)));
        box.setClipToOutline(true); box.setElevation(dp(3));
        box.setOnClickListener(v -> showDetail(l));
        android.widget.FrameLayout frame = new android.widget.FrameLayout(getContext());
        frame.setBackgroundColor(Color.rgb(233, 238, 233));
        ImageView photo = new ImageView(getContext()); photo.setScaleType(ImageView.ScaleType.CENTER_CROP);
        frame.addView(photo, new android.widget.FrameLayout.LayoutParams(-1, -1));
        int width = getResources().getDisplayMetrics().widthPixels - dp(40);
        box.addView(frame, new LinearLayout.LayoutParams(-1, width * 10 / 16));
        loadPhoto(cardPhoto(l), photo, currentGeneration);
        if (badge != null) {
            TextView tag = pill("✓ " + badge, GOLD, INK, 12); tag.setBackground(shape(GOLD, 14));
            tag.setPadding(dp(11), dp(6), dp(11), dp(6));
            android.widget.FrameLayout.LayoutParams tp = new android.widget.FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.START);
            tp.setMargins(dp(12), dp(12), dp(12), dp(12)); frame.addView(tag, tp);
        }
        String id = l.optString("id");
        android.widget.ImageButton heart = new android.widget.ImageButton(getContext());
        heart.setImageResource(R.drawable.tab_saved);
        heart.setColorFilter(saved.contains(id) ? Color.rgb(208, 70, 54) : INK);
        heart.setBackground(shape(Color.WHITE, 24)); heart.setPadding(dp(10), dp(10), dp(10), dp(10));
        heart.setContentDescription(saved.contains(id) ? (french ? "Retirer des favoris" : "Remove from saved") : (french ? "Enregistrer" : "Save listing"));
        heart.setOnClickListener(v -> toggleSaved(id));
        android.widget.FrameLayout.LayoutParams hp = new android.widget.FrameLayout.LayoutParams(dp(44), dp(44), Gravity.TOP | Gravity.END);
        hp.setMargins(dp(10), dp(10), dp(10), dp(10)); frame.addView(heart, hp);

        LinearLayout body = new LinearLayout(getContext()); body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(16), dp(14), dp(16), dp(16));
        TextView seller = label(showroomSellerName(l, mode).toUpperCase(french ? java.util.Locale.FRANCE : java.util.Locale.US), 12, true);
        seller.setTextColor(SEA); body.addView(seller);
        TextView title = label(displayTitle(l, french), 18, true); title.setMaxLines(2);
        title.setEllipsize(android.text.TextUtils.TruncateAt.END); title.setPadding(0, dp(4), 0, 0); body.addView(title);
        List<String> specs = showroomSpecs(l, mode);
        if (!specs.isEmpty()) body.addView(pillRows(specs, Color.rgb(241, 237, 229), INK));
        List<String> perks = new ArrayList<>();
        for (String p : showroomPerks(l, mode)) perks.add("✓ " + p);
        if (!perks.isEmpty()) body.addView(pillRows(perks, Color.argb(26, 11, 110, 127), Color.rgb(7, 86, 99)));
        LinearLayout foot = new LinearLayout(getContext()); foot.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout prices = new LinearLayout(getContext()); prices.setOrientation(LinearLayout.VERTICAL);
        String priceText = price(l);
        prices.addView(label(priceText.isEmpty() ? (french ? "Prix sur demande" : "Price on Request") : priceText, priceText.isEmpty() ? 16 : 20, true));
        String weekly = weeklyRate(l);
        if (!weekly.isEmpty()) { TextView w = label(weekly, 12, false); w.setTextColor(SEA); prices.addView(w); }
        foot.addView(prices, new LinearLayout.LayoutParams(0, -2, 1));
        TextView cta = label((rental ? (french ? "Réserver" : "Book") : (french ? "Voir la voiture" : "View car")) + " ›", 14, true);
        cta.setTextColor(Color.WHITE); cta.setBackground(shape(SEA, 12)); cta.setPadding(dp(14), dp(8), dp(14), dp(8));
        foot.addView(cta);
        LinearLayout.LayoutParams fp = new LinearLayout.LayoutParams(-1, -2); fp.topMargin = dp(10);
        body.addView(foot, fp);
        TextView location = locationLabel(l, 12); location.setPadding(0, dp(8), 0, 0); body.addView(location);
        box.addView(body);
        box.setContentDescription(showroomSellerName(l, mode) + ", " + displayTitle(l, french) + ", " + priceText);
        return box;
    }

    private View card(JSONObject l, int currentGeneration) {
        LinearLayout box = new LinearLayout(getContext()); box.setOrientation(LinearLayout.VERTICAL);
        box.setBackground(shape(Color.WHITE, 18)); box.setClipToOutline(true);
        box.setElevation(dp(1)); box.setPadding(0, 0, 0, dp(12));
        String id = l.optString("id"); box.setOnClickListener(v -> showDetail(l));
        ImageView photo = new ImageView(getContext());
        photo.setScaleType(ImageView.ScaleType.CENTER_CROP);
        photo.setBackgroundColor(Color.rgb(233, 238, 233));
        android.widget.FrameLayout imageFrame = new android.widget.FrameLayout(getContext());
        int imageHeight = Math.max(dp(130), (getResources().getDisplayMetrics().widthPixels - dp(46)) / 2);
        imageFrame.setBackground(shape(Color.rgb(233, 238, 233), 18));
        imageFrame.setClipToOutline(true);
        imageFrame.addView(photo, new android.widget.FrameLayout.LayoutParams(-1, -1));
        box.addView(imageFrame, new LinearLayout.LayoutParams(-1, imageHeight));
        String photoURL = cardPhoto(l);
        loadPhoto(photoURL, photo, currentGeneration);
        android.widget.ImageButton heart = new android.widget.ImageButton(getContext());
        heart.setImageResource(R.drawable.tab_saved);
        heart.setColorFilter(saved.contains(id) ? Color.rgb(208, 70, 54) : INK);
        heart.setBackground(new android.graphics.drawable.InsetDrawable(shape(Color.WHITE, 18), dp(5)));
        heart.setPadding(dp(12), dp(12), dp(12), dp(12));
        heart.setContentDescription(saved.contains(id) ? (french ? "Retirer des favoris" : "Remove from saved") : (french ? "Enregistrer" : "Save listing"));
        heart.setOnClickListener(v -> toggleSaved(id));
        android.widget.FrameLayout.LayoutParams hp = new android.widget.FrameLayout.LayoutParams(dp(44), dp(44), Gravity.TOP | Gravity.END);
        hp.setMargins(dp(8), dp(8), dp(8), dp(8));
        imageFrame.addView(heart, hp);
        LinearLayout badges = new LinearLayout(getContext());
        if (l.optBoolean("is_wanted")) badges.addView(badge(french ? "Recherche" : "Wanted", Color.rgb(217, 119, 6)));
        if (l.optBoolean("is_boosted")) badges.addView(badge(french ? "Sponsorisé" : "Sponsored", Color.rgb(217, 119, 6)));
        if (l.optBoolean("is_pro")) badges.addView(badge("Pro", SEA));
        String logoURL = brandLogos.get(l.optString("seller_id"));
        if (logoURL != null) {
            ImageView logo = new ImageView(getContext());
            logo.setScaleType(ImageView.ScaleType.CENTER_CROP);
            android.graphics.drawable.GradientDrawable ring = new android.graphics.drawable.GradientDrawable();
            ring.setShape(android.graphics.drawable.GradientDrawable.OVAL); ring.setColor(Color.WHITE);
            logo.setBackground(ring); logo.setClipToOutline(true); logo.setPadding(dp(2), dp(2), dp(2), dp(2));
            android.widget.FrameLayout.LayoutParams lp = new android.widget.FrameLayout.LayoutParams(dp(34), dp(34), Gravity.BOTTOM | Gravity.START);
            lp.setMargins(dp(8), dp(8), dp(8), dp(8));
            imageFrame.addView(logo, lp);
            loadPhoto(logoURL, logo, currentGeneration, 1);
        }
        if (badges.getChildCount() > 0) {
            android.widget.FrameLayout.LayoutParams bp = new android.widget.FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
            bp.setMargins(dp(8), dp(8), dp(8), dp(8));
            imageFrame.addView(badges, bp);
        }
        TextView title = label(displayTitle(l, french), 17, true);
        title.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        title.setMaxLines(2);
        title.setEllipsize(android.text.TextUtils.TruncateAt.END);
        title.setPadding(dp(12), dp(12), dp(12), 0); box.addView(title);
        String priceText = price(l);
        TextView value = label(priceText.isEmpty() ? (french ? "Prix sur demande" : "Price on Request") : priceText, priceText.isEmpty() ? 15 : 22, true);
        value.setTextColor(SEA); value.setPadding(dp(12), dp(6), dp(12), 0); box.addView(value);
        TextView weekly = label(weeklyRate(l), 12, false);
        if (!weeklyRate(l).isEmpty()) { weekly.setTextColor(SEA); weekly.setPadding(dp(12), dp(4), dp(12), 0); box.addView(weekly); }
        // Flexible gap: pushes the location badge and the date to the bottom of the card.
        box.addView(new View(getContext()), new LinearLayout.LayoutParams(-1, 0, 1));
        TextView location = locationLabel(l, 12);
        location.setPadding(dp(9), dp(7), dp(9), dp(7));
        location.setBackground(shape(Color.rgb(234, 244, 245), 12));
        LinearLayout.LayoutParams placeParams = new LinearLayout.LayoutParams(-1, -2);
        placeParams.setMargins(dp(12), dp(8), dp(12), 0);
        box.addView(location, placeParams);
        // "3 days ago · [camera] 8", like the website cards (camera = ic_camera, same icon as the site).
        JSONArray all = l.optJSONArray("photos");
        int count = all == null ? 0 : all.length();
        String ago = ago(l.optString("created_at"), french);
        if (!ago.isEmpty() || count > 0) {
            int muted = Color.argb(140, 18, 35, 43);
            LinearLayout footerRow = new LinearLayout(getContext());
            footerRow.setGravity(Gravity.CENTER_VERTICAL);
            footerRow.setPadding(dp(12), dp(6), dp(12), 0);
            if (!ago.isEmpty()) { TextView when = label(ago + (count > 0 ? "  ·  " : ""), 12, false); when.setTextColor(muted); footerRow.addView(when); }
            if (count > 0) {
                TextView photos = label(String.valueOf(count), 12, false);
                photos.setTextColor(muted);
                android.graphics.drawable.Drawable cam = androidx.appcompat.content.res.AppCompatResources.getDrawable(getContext(), R.drawable.ic_camera).mutate();
                cam.setTint(muted); cam.setBounds(0, 0, dp(13), dp(13));
                photos.setCompoundDrawablesRelative(cam, null, null, null);
                photos.setCompoundDrawablePadding(dp(4));
                photos.setContentDescription(count + " photos");
                footerRow.addView(photos);
            }
            box.addView(footerRow);
        }
        return box;
    }
    /** "Just now", "5 h ago", "3 days ago" (website agoHTML wording); "" when the date is unreadable. */
    static String ago(String iso, boolean french) {
        long then;
        // Supabase sends UTC ("2026-11-30T01:10:15.458783+00:00"); java.time needs Android 8, minSdk is 7.
        try {
            java.text.SimpleDateFormat format = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US);
            format.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            then = format.parse(iso.substring(0, 19)).getTime();
        } catch (Exception e) { return ""; }
        long hours = Math.max(0, (System.currentTimeMillis() - then) / 3600000L);
        if (hours == 0) return french ? "À l'instant" : "Just now";
        if (hours < 24) return french ? "Il y a " + hours + " h" : hours + " h ago";
        long days = hours / 24;
        if (french) return days == 1 ? "Il y a 1 jour" : "Il y a " + days + " jours";
        return days == 1 ? "1 day ago" : days + " days ago";
    }
    private TextView badge(String text, int color) {
        TextView view = label(text, 11, true);
        view.setTextColor(Color.WHITE);
        view.setPadding(dp(7), dp(3), dp(7), dp(3));
        view.setBackground(shape(color, 12));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMarginEnd(dp(4));
        view.setLayoutParams(lp);
        return view;
    }
    private TextView locationLabel(JSONObject listing, int size) {
        TextView row = label(place(listing), size, false);
        row.setTextColor(INK);
        android.graphics.drawable.Drawable pin = androidx.appcompat.content.res.AppCompatResources.getDrawable(getContext(), R.drawable.ic_location).mutate();
        pin.setTint(SEA);
        pin.setBounds(0, 0, dp(14), dp(14));
        row.setCompoundDrawablesRelative(pin, null, null, null);
        row.setCompoundDrawablePadding(dp(4));
        row.setGravity(Gravity.CENTER_VERTICAL);
        return row;
    }
    private String place(JSONObject l) {
        String area = l.optString("area");
        return area + (area.isEmpty() ? "" : " · ") + (l.optString("side").equals("nl") ?
            (french ? "Côté hollandais" : "Dutch side") : (french ? "Côté français" : "French side"));
    }
    private String weeklyRate(JSONObject l) {
        if (!l.optString("category").equals("locvoit")) return "";
        JSONObject details = l.optJSONObject("details");
        JSONObject fields = details == null ? null : details.optJSONObject("f");
        double rate = fields == null ? 0 : fields.optDouble("week", 0);
        if (!(rate > 0)) return "";
        return (l.optString("currency").equals("usd") ? "$" : "€") + java.text.NumberFormat.getNumberInstance().format(rate) + (french ? " / semaine (7 jours)" : " / week (7 days)");
    }
    private String price(JSONObject l) {
        if (l.optString("category").equals("food")) return "";
        boolean usd = l.optString("currency").equals("usd");
        double amount = l.optDouble(usd ? "price_usd" : "price_eur", 0);
        return amount > 0 ? (usd ? "$" : "€") + java.text.NumberFormat.getIntegerInstance().format(amount) + (l.optString("category").equals("locvoit") ? (french ? " / jour" : " / day") : "") : "";
    }
    private void toggleSaved(String id) {
        if (!saved.add(id)) saved.remove(id);
        savedRows.removeIf(row -> id.equals(row.optString("id")));
        if (saved.contains(id)) {
            for (JSONObject row : listings) if (id.equals(row.optString("id"))) { savedRows.add(0, row); break; }
        }
        getContext().getSharedPreferences("sxm.browse", 0).edit()
            .putStringSet("saved", new HashSet<>(saved))
            .putString("savedRows", new JSONArray(savedRows).toString()).apply();
        render();
    }
    private void loadPhoto(String photoURL, ImageView photo, int currentGeneration) {
        // Thumbnails are already ~480 px: shrinking them 4x made blurry 120 px cards. Full photos (1600 px) still /4.
        boolean small = photoURL.contains("-thumb.") || photoURL.contains("-card480.");
        loadPhoto(photoURL, photo, currentGeneration, small ? 1 : 4);
    }
    /** Card picture: the small thumbnail when there is one, else the photo itself (same rule as the iPhone app and the website). */
    static String cardPhoto(JSONObject l) {
        JSONArray thumbs = l.optJSONArray("thumb_photos");
        String thumb = thumbs == null ? "" : thumbs.optString(0, "");
        if (thumb.startsWith("https://")) return thumb;
        JSONArray photos = l.optJSONArray("photos");
        return photos == null ? "" : photos.optString(0, "");
    }
    /** Photos already downloaded this session: a screen refresh (heart, banner, filter) shows them at once instead of downloading again. */
    private static final android.util.LruCache<String, Bitmap> PHOTOS =
        new android.util.LruCache<String, Bitmap>((int) Math.min(Runtime.getRuntime().maxMemory() / 8, 48L * 1024 * 1024)) {
            @Override protected int sizeOf(String key, Bitmap value) { return value.getByteCount(); }
        };
    /** sampleSize 4 for grid cards, 2 for the detail sheet, 1 for the full-screen viewer. */
    private void loadPhoto(String photoURL, ImageView photo, int currentGeneration, int sampleSize) {
        photo.setTag(photoURL);
        String key = sampleSize + "|" + photoURL;
        Bitmap cached = PHOTOS.get(key);
        if (cached != null) { photo.setImageBitmap(cached); return; }
        if (photoURL.startsWith("https://")) io.execute(() -> {
            // The list was redrawn or the card reused while this waited: skip, the new card asked again.
            if (generation != currentGeneration || !photoURL.equals(photo.getTag())) return;
            Bitmap bitmap = PHOTOS.get(key); // another card may have fetched it meanwhile
            // Three tries with short waits: a phone network often drops for a second, then works.
            for (int attempt = 0; bitmap == null && attempt < 3; attempt++) {
                try {
                    if (attempt > 0) Thread.sleep(attempt * 1500L);
                    HttpURLConnection conn = (HttpURLConnection) new URL(photoURL).openConnection();
                    conn.setConnectTimeout(8000); conn.setReadTimeout(15000);
                    try {
                        BitmapFactory.Options options = new BitmapFactory.Options();
                        options.inSampleSize = sampleSize;
                        bitmap = BitmapFactory.decodeStream(conn.getInputStream(), null, options);
                    } finally { conn.disconnect(); }
                } catch (Exception | OutOfMemoryError ignored) {} // a huge full-size photo must not crash the app
            }
            if (bitmap == null) {
                // Still failing (weak signal): try again later while this card is still in the list, instead of leaving it grey for good.
                // shortcut: retries every 10 s with no cap while the card stays on screen; add a cap if battery use shows up.
                postDelayed(() -> { if (photo.isAttachedToWindow() && photoURL.equals(photo.getTag()))
                    loadPhoto(photoURL, photo, generation, sampleSize); }, 10000);
                return;
            }
            // Kept even if the screen was redrawn meanwhile: the new card finds it in the cache.
            PHOTOS.put(key, bitmap);
            Bitmap ready = bitmap;
            post(() -> { if (photoURL.equals(photo.getTag())) photo.setImageBitmap(ready); });
        });
    }
    private void showDetail(JSONObject l) {
        String id = l.optString("id");
        LinearLayout content = new LinearLayout(getContext());
        content.setOrientation(LinearLayout.VERTICAL); content.setPadding(dp(18), dp(12), dp(18), dp(20));
        ImageView photo = new ImageView(getContext()); photo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        content.addView(photo, new LinearLayout.LayoutParams(-1, dp(260)));
        JSONArray photos = l.optJSONArray("photos");
        if (photos == null || photos.length() == 0) photos = l.optJSONArray("thumb_photos");
        final JSONArray gallery = photos;
        final int[] page = {0};
        // This window is only a quick preview: after PREVIEW_MS the full listing page opens
        // (all details + chat). Opening the full-screen photo viewer keeps the preview.
        final boolean[] stay = {false};
        TextView opening = label(french ? "Ouverture de l’annonce complète…" : "Opening the full listing…", 13, true);
        opening.setTextColor(SEA);
        content.addView(opening);
        if (gallery != null && gallery.length() > 0) {
            loadPhoto(gallery.optString(0), photo, generation, 2);
            photo.setContentDescription(french ? "Voir la photo en grand" : "View photo full screen");
            photo.setOnClickListener(v -> { stay[0] = true; opening.setVisibility(View.GONE); showPhotoViewer(l, gallery, page[0]); });
        }
        if (gallery != null && gallery.length() > 1) {
            LinearLayout controls = new LinearLayout(getContext());
            TextView prev = label("◀", 22, true), next = label("▶", 22, true);
            prev.setContentDescription(french ? "Photo précédente" : "Previous photo");
            next.setContentDescription(french ? "Photo suivante" : "Next photo");
            controls.addView(prev, new LinearLayout.LayoutParams(0, dp(48), 1));
            controls.addView(next, new LinearLayout.LayoutParams(0, dp(48), 1));
            content.addView(controls);
            prev.setOnClickListener(v -> {
                page[0] = (page[0] + gallery.length() - 1) % gallery.length();
                loadPhoto(gallery.optString(page[0]), photo, generation, 2);
            });
            next.setOnClickListener(v -> {
                page[0] = (page[0] + 1) % gallery.length();
                loadPhoto(gallery.optString(page[0]), photo, generation, 2);
            });
        }
        TextView title = label(displayTitle(l, french), 22, true); content.addView(title);
        content.addView(locationLabel(l, 14));
        String amount = price(l);
        // No price: "Price on Request" in the price spot, like the cards and the website.
        TextView value = label(amount.isEmpty() ? (french ? "Prix sur demande" : "Price on Request") : amount, 20, true);
        value.setTextColor(SEA); content.addView(value);
        if (!weeklyRate(l).isEmpty()) content.addView(label(weeklyRate(l), 15, false));
        addSellerTrust(content, l.optString("seller_id"));
        String descText = l.optString("description").trim();
        if (!descText.isEmpty()) {
            // Own tinted box so the description stands apart (website colours #EAF4F5, rgba(11,110,127,.22)).
            TextView description = label(descText, 15, false);
            description.setPadding(dp(14), dp(12), dp(14), dp(12));
            description.setBackground(outlinedShape(Color.rgb(234, 244, 245), 16, Color.argb(56, 11, 110, 127)));
            LinearLayout.LayoutParams desc = new LinearLayout.LayoutParams(-1, -2);
            desc.topMargin = dp(12); content.addView(description, desc);
        }
        TextView save = label("", 16, true);
        Runnable paintSave = () -> {
            boolean on = saved.contains(id);
            save.setText(on ? (french ? "Enregistré" : "Saved") : (french ? "Enregistrer" : "Save"));
            actionIcon(save, on ? R.drawable.ic_heart_filled : R.drawable.tab_saved, on ? Color.rgb(208, 70, 54) : INK);
        };
        paintSave.run();
        save.setOnClickListener(v -> { toggleSaved(id); paintSave.run(); });
        content.addView(save);
        TextView share = label(french ? "Partager l’annonce" : "Share listing", 16, true);
        actionIcon(share, R.drawable.ic_share, INK);
        share.setOnClickListener(v -> {
            stay[0] = true; opening.setVisibility(View.GONE);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, "https://buyselltradesxm.com/?listing=" + Uri.encode(id));
            getContext().startActivity(Intent.createChooser(send, null));
        });
        content.addView(share);
        String area = l.optString("area");
        if (!area.isEmpty()) {
            TextView map = label(french ? "Voir le secteur sur la carte" : "View area on map", 16, true);
            actionIcon(map, R.drawable.ic_location, INK);
            map.setOnClickListener(v -> {
                stay[0] = true; opening.setVisibility(View.GONE);
                Uri uri = Uri.parse("geo:0,0?q=" + Uri.encode(area +
                    (l.optString("side").equals("nl") ? ", Sint Maarten" : ", Saint-Martin")));
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                try { getContext().startActivity(intent); }
                catch (android.content.ActivityNotFoundException ignored) {}
            });
            content.addView(map);
        }
        TextView contact = button(french ? "Voir l’annonce complète" : "View full listing");
        LinearLayout.LayoutParams contactParams = new LinearLayout.LayoutParams(-1, dp(52));
        contactParams.topMargin = dp(18); content.addView(contact, contactParams);
        ScrollView scroll = new ScrollView(getContext());
        scroll.addView(content);
        android.app.AlertDialog dialog = new android.app.AlertDialog.Builder(getContext()).setView(scroll)
            .setNegativeButton(french ? "Fermer" : "Close", (d, which) -> {}).create();
        contact.setOnClickListener(v -> { dialog.dismiss(); open.accept(id); });
        dialog.show();
        postDelayed(() -> {
            if (dialog.isShowing() && !stay[0]) { dialog.dismiss(); open.accept(id); }
        }, PREVIEW_MS);
    }
    private static final long PREVIEW_MS = 3000;
    /** Stars and "Trusted seller", set by the admin (seller_trust). Stays hidden for a seller not judged yet. */
    private void addSellerTrust(LinearLayout content, String sellerId) {
        TextView line = label("", 15, true);
        line.setVisibility(View.GONE);
        content.addView(line);
        if (sellerId.isEmpty()) return;
        io.execute(() -> {
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL("https://szhaxlmronirhnntlwyb.supabase.co/rest/v1/rpc/seller_trust").openConnection();
                connection.setConnectTimeout(12000); connection.setReadTimeout(12000);
                connection.setRequestMethod("POST"); connection.setDoOutput(true);
                connection.setRequestProperty("apikey", PUBLIC_KEY);
                connection.setRequestProperty("Authorization", "Bearer " + PUBLIC_KEY);
                connection.setRequestProperty("Content-Type", "application/json");
                try {
                    JSONObject ask = new JSONObject().put("p_ids", new JSONArray().put(sellerId));
                    connection.getOutputStream().write(ask.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
                    if (connection.getResponseCode() != 200) return;
                    BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream(), java.nio.charset.StandardCharsets.UTF_8));
                    StringBuilder body = new StringBuilder();
                    String part;
                    while ((part = reader.readLine()) != null) body.append(part);
                    JSONObject mark = new JSONArray(body.toString()).optJSONObject(0);
                    if (mark == null) return;
                    int stars = Math.max(0, Math.min(5, mark.optInt("stars", 0)));
                    boolean trusted = mark.optBoolean("trusted", false);
                    if (stars == 0 && !trusted) return;
                    post(() -> showSellerTrust(line, stars, trusted));
                } finally { connection.disconnect(); }
            } catch (Exception ignored) { /* no stars: the preview stays as it is */ }
        });
    }
    private void showSellerTrust(TextView line, int stars, boolean trusted) {
        android.text.SpannableStringBuilder text = new android.text.SpannableStringBuilder();
        if (stars > 0) {
            text.append("\u2605\u2605\u2605\u2605\u2605");
            text.setSpan(new android.text.style.ForegroundColorSpan(Color.rgb(242, 183, 5)), 0, stars, 0);
            text.setSpan(new android.text.style.ForegroundColorSpan(Color.rgb(216, 210, 196)), stars, 5, 0);
            text.append("  ");
        }
        String badge = trusted ? (french ? "\u2713 Vendeur de confiance" : "\u2713 Trusted seller") : "";
        text.append(badge);
        text.append(french ? "\nÉvalué par Buy Sell Trade SXM" : "\nRated by Buy Sell Trade SXM");
        line.setTextColor(Color.rgb(7, 86, 99));
        line.setText(text);
        String spoken = (stars > 0 ? stars + "/5. " : "") + badge;
        line.setContentDescription(spoken);
        line.setVisibility(View.VISIBLE);
    }
    /** Full-screen black viewer: full-quality photo, ◀ ▶ between photos, tap the photo or ✕ to close.
     *  The listing title, price and one small banner fill the space under the photo (same as iOS). */
    private void showPhotoViewer(JSONObject l, JSONArray gallery, int start) {
        android.app.Dialog viewer = new android.app.Dialog(getContext(), android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        LinearLayout root = new LinearLayout(getContext());
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.BLACK);
        android.widget.FrameLayout frame = new android.widget.FrameLayout(getContext());
        frame.setBackgroundColor(Color.BLACK);
        root.addView(frame, new LinearLayout.LayoutParams(-1, 0, 1));
        ImageView big = new ImageView(getContext());
        big.setScaleType(ImageView.ScaleType.FIT_CENTER);
        frame.addView(big, new android.widget.FrameLayout.LayoutParams(-1, -1));
        TextView counter = new TextView(getContext());
        counter.setTextColor(Color.WHITE); counter.setTextSize(15);
        android.widget.FrameLayout.LayoutParams top = new android.widget.FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        top.topMargin = dp(22); frame.addView(counter, top);
        TextView close = viewerButton("✕", french ? "Fermer" : "Close");
        frame.addView(close, new android.widget.FrameLayout.LayoutParams(dp(56), dp(56), Gravity.TOP | Gravity.END));
        final int[] at = {start};
        Runnable show = () -> {
            counter.setText((at[0] + 1) + " / " + gallery.length());
            loadPhoto(gallery.optString(at[0]), big, generation, 1);
        };
        if (gallery.length() > 1) {
            TextView prev = viewerButton("◀", french ? "Photo précédente" : "Previous photo");
            TextView next = viewerButton("▶", french ? "Photo suivante" : "Next photo");
            frame.addView(prev, new android.widget.FrameLayout.LayoutParams(dp(56), dp(72), Gravity.START | Gravity.CENTER_VERTICAL));
            frame.addView(next, new android.widget.FrameLayout.LayoutParams(dp(56), dp(72), Gravity.END | Gravity.CENTER_VERTICAL));
            prev.setOnClickListener(v -> { at[0] = (at[0] + gallery.length() - 1) % gallery.length(); show.run(); });
            next.setOnClickListener(v -> { at[0] = (at[0] + 1) % gallery.length(); show.run(); });
        } else counter.setVisibility(View.GONE);
        close.setOnClickListener(v -> viewer.dismiss());
        big.setOnClickListener(v -> viewer.dismiss());
        show.run();
        LinearLayout bottom = new LinearLayout(getContext());
        bottom.setOrientation(LinearLayout.VERTICAL);
        bottom.setPadding(dp(16), dp(10), dp(16), dp(14));
        TextView name = label(displayTitle(l, french), 16, true);
        name.setTextColor(Color.WHITE);
        name.setMaxLines(2);
        bottom.addView(name);
        String amount = price(l);
        TextView value = label(amount.isEmpty() ? (french ? "Prix sur demande" : "Price on Request") : amount, 18, true);
        value.setTextColor(Color.rgb(140, 214, 226));
        bottom.addView(value);
        AdView ad = viewerAd(bottom);
        root.addView(bottom, new LinearLayout.LayoutParams(-1, -2));
        viewer.setOnDismissListener(d -> { if (ad != null) ad.destroy(); });
        viewer.setContentView(root);
        viewer.show();
    }
    /** One small banner (max 60dp) under the viewer's caption; stays hidden until Google fills it. */
    private AdView viewerAd(LinearLayout parent) {
        if (!adsAllowed || !UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds()) return null;
        int width = Math.min(420, getResources().getConfiguration().screenWidthDp - 32);
        if (width < 250) return null;
        boolean debug = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        LinearLayout box = new LinearLayout(getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        box.setVisibility(View.GONE);
        box.setPadding(0, dp(10), 0, 0);
        TextView disclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        disclosure.setTextColor(Color.rgb(140, 214, 226));
        box.addView(disclosure);
        AdView banner = new AdView(getContext());
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" :
            getResources().getString(R.string.admob_photo_viewer_id));
        banner.setAdSize(AdSize.getInlineAdaptiveBannerAdSize(width, 60));
        box.addView(banner, new LinearLayout.LayoutParams(-1, -2));
        parent.addView(box, new LinearLayout.LayoutParams(-1, -2));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() { box.setVisibility(View.VISIBLE); }
            @Override public void onAdFailedToLoad(LoadAdError error) { SXMSponsoredView.replaceEmptyBanner(banner, french); box.setVisibility(View.VISIBLE); }
        });
        banner.loadAd(new AdRequest.Builder().build());
        return banner;
    }
    private TextView viewerButton(String symbol, String description) {
        TextView b = new TextView(getContext());
        b.setText(symbol); b.setTextColor(Color.WHITE); b.setTextSize(24);
        b.setGravity(Gravity.CENTER); b.setContentDescription(description);
        b.setBackgroundColor(Color.argb(90, 0, 0, 0));
        return b;
    }
    /** Puts a 24dp icon before a detail action and gives the row a 48dp tap height. */
    private void actionIcon(TextView row, int icon, int color) {
        android.graphics.drawable.Drawable d = androidx.appcompat.content.res.AppCompatResources.getDrawable(getContext(), icon).mutate();
        d.setTint(color);
        d.setBounds(0, 0, dp(24), dp(24));
        row.setCompoundDrawablesRelative(d, null, null, null);
        row.setCompoundDrawablePadding(dp(12));
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setMinHeight(dp(48));
    }
    /** Pull down from the top of the page to refresh (the iPhone gesture; replaces the old ↻ button). */
    @Override public boolean dispatchTouchEvent(android.view.MotionEvent ev) {
        int action = ev.getActionMasked();
        if (action == android.view.MotionEvent.ACTION_DOWN) pullStartY = getScrollY() == 0 ? ev.getY() : -1;
        else if (action == android.view.MotionEvent.ACTION_UP) {
            if (pullStartY >= 0 && getScrollY() == 0 && ev.getY() - pullStartY > dp(110)) refresh();
            pullStartY = -1;
        } else if (action == android.view.MotionEvent.ACTION_CANCEL) pullStartY = -1;
        return super.dispatchTouchEvent(ev);
    }
    @Override protected void onScrollChanged(int x, int y, int previousX, int previousY) {
        super.onScrollChanged(x, y, previousX, previousY);
        refreshSponsorVisibility();
        // Near the end of the drawn posts: draw the next 12 (no button to tap).
        if (moreToShow && getChildCount() > 0 && getChildAt(0).getBottom() - (y + getHeight()) < dp(900)) {
            moreToShow = false;
            visibleLimit += FEED_PAGE;
            post(this::render);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        refreshSponsorVisibility();
    }

    void refreshSponsorVisibility() {
        if (sponsoredTop != null) sponsoredTop.refreshVisibility();
        if (sponsoredRestaurant != null) sponsoredRestaurant.refreshVisibility();
        if (sponsoredFeed != null) sponsoredFeed.refreshVisibility();
    }

    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        removeCallbacks(turnTick);
        postDelayed(turnTick, TURN_MS);
    }
    @Override protected void onDetachedFromWindow() {
        removeCallbacks(turnTick);
        clearSearchAd();
        clearBottomAd();
        super.onDetachedFromWindow();
        io.shutdownNow();
    }
}
