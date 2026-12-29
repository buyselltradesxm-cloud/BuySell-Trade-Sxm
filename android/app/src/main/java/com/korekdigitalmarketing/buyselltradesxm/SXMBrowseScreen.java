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
        "?select=id,title,title_fr,title_en,details,description,category,subcategory,area,side,currency,price_eur,price_usd,photos,thumb_photos,created_at,search_keywords,is_boosted,is_pro,is_wanted,seller_name,seller_id,vehicle,condition,delivery,negotiable,seller_phone" +
        // Boosted (paid or Pro-included) first, then newest: same rule as the website and iPhone.
        "&seller_id=not.is.null&or=(status.is.null,status.in.(active,reserved))&order=is_boosted.desc.nullslast,created_at.desc&limit=300";
    // Public publishable key; protected writes continue through the signed-in WebView.
    private static final String PUBLIC_KEY = "sb_publishable_2EgfSBNrfE-5rIC2qS__tg_dCoEFyac";
    // Same broad words as the website's SEARCH_WORDS (no "sofa" or "phone": they would find the whole category).
    private static final java.util.Map<String, String> SEARCH_WORDS = new java.util.HashMap<>();
    static {
        String[][] rows = {
            {"voit", "vehicle vehicles vehicule vehicules car cars voiture voitures auto autos"},
            {"locvoit", "car cars voiture voitures"},
            {"immo", "property real estate immobilier"},
            {"elec", "electronics electronic electronique"},
            {"meub", "furniture meuble meubles"},
            {"menag", "appliance appliances electromenager"},
            {"mode", "fashion mode"},
            {"job", "job jobs emploi work travail hiring"},
            {"serv", "service services"},
            {"beauty", "beauty beaute"},
            {"pets", "pets animaux"},
            {"bat", "boat boats bateau bateaux nautique marine"},
            {"gaming", "gaming"},
            {"lois", "leisure loisirs"},
            {"billet", "tickets billetterie"},
            {"food", "food foods drinks alimentation boissons"},
            {"dining", "restaurant restaurants bar bars nightlife sorties"},
            {"tourism", "tour tours excursion excursions activity activities activite activites"},
            {"transport", "taxi taxis transfer transfers transfert transferts shuttle navette"},
            {"pro", "business gear materiel pro"},
            {"scooter-sale", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"motorbike-sale", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"motorbike-parts", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"scooter-mechanic", "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes"},
            {"looking-work", "looking for work job cherche recherche emploi travail cv resume"},
            {"cv", "looking for work job cherche recherche emploi travail cv resume"},
            {"bicycle-sale", "velo velos bicycle bicycles bike bikes ebike vtt"},
            {"bike-equipment", "velo velos bicycle bicycles bike bikes ebike vtt"}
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
        // "the car", "sofa for sale": little words and "for sale" are not looked for in the listing.
        // "looking for work" keeps "work": refineSearch() puts the job seekers first.
        boolean job = anyIn(terms, JOB_WORDS);
        List<String> useful = new ArrayList<>();
        for (String t : terms) for (String w : t.split(" "))
            if (!FILLER_WORDS.contains(w) && !SALE_WORDS.contains(w) && !(job && SEEKER_WORDS.contains(w))) { useful.add(t); break; }
        return (useful.isEmpty() ? terms : useful).toArray(new String[0]);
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
    private static Set<String> wordSet(String text) { return new HashSet<>(java.util.Arrays.asList(text.split(" "))); }
    private static final Set<String> RENT_WORDS = wordSet("rent rents rental rentals renting hire louer loue location locations loyer");
    private static final Set<String> SALE_WORDS = wordSet("sale vendre vente buy acheter achat");
    private static final Set<String> FILLER_WORDS = wordSet("a an the for in to of my de du des d la le les un une en pour");
    private static final Set<String> CAR_WORDS = wordSet("car cars auto autos automobile automobiles voiture voitures vehicle vehicles vehicule vehicules");
    private static final Set<String> ANY_CAR_WORDS = wordSet("used new occasion neuf neuve second hand");
    private static final Set<String> EXACT_WORDS = wordSet("car cars auto autos automobile automobiles voiture voitures vehicle vehicles vehicule vehicules moto motos motorcycle motorcycles scooter scooters boat boats bateau bateaux jetski nautique house");
    private static final Set<String> JOB_WORDS = wordSet("job jobs emploi emplois travail work hiring");
    private static final Set<String> SEEKER_WORDS = wordSet("looking seeking cherche recherche");
    private static final Set<String> CV_WORDS = wordSet("cv resume");
    private static final Set<String> SEEKER_SUBS = wordSet("looking-work cv");
    private static final Set<String> NOT_JOB_OFFERS = wordSet("paid-job-post training");
    // Just "car", "boat" or "scooter": {its words, the parts, trailers and repairs to hide}.
    private static final List<List<Set<String>>> PLAIN_SEARCHES = java.util.Arrays.asList(
        java.util.Arrays.asList(CAR_WORDS, wordSet("vehicle-trailers auto-parts car-accessories truck-parts mechanic auto-body-repair towing car-installations car-wash vehicle-import dealer-account")),
        java.util.Arrays.asList(wordSet("boat boats bateau bateaux"), wordSet("jet-ski-sale marine-trailer marine-parts marine-service")),
        java.util.Arrays.asList(wordSet("scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes velo velos bicycle bicycles"), wordSet("motorbike-parts helmets-gear scooter-mechanic")));
    private static final Set<String> PLAIN_HIDDEN_CATS = wordSet("serv tourism transport");
    private static final Set<String> RENTAL_EXTRA_SUBS = wordSet("rental-concierge rental-tour");
    static String sub(JSONObject l) { return l.isNull("subcategory") ? "" : l.optString("subcategory"); }
    static boolean isForRent(JSONObject l) {
        return l.optString("category").equals("locvoit") || sub(l).matches("^(rent|vacation-rental|short-term|roommates|hotel-guesthouse|boat-rental).*");
    }
    /** Cars, boats and scooters to rent: shown only to someone who asks for a rental (owner, 2026-12-29). Homes show both. */
    static boolean isRentalPost(JSONObject l) {
        String category = l.optString("category");
        return isForRent(l) && (category.equals("locvoit") || category.equals("bat")) && !RENTAL_EXTRA_SUBS.contains(sub(l));
    }
    static boolean isForSale(JSONObject l) {
        String sub = sub(l);
        return !isForRent(l) && (sub.startsWith("sale") || sub.endsWith("-sale") || sub.equals("dealer-inventory") || sub.startsWith("new-"));
    }
    private static boolean anyIn(List<String> words, Set<String> set) { for (String w : words) if (set.contains(w)) return true; return false; }
    /** "car" means a car to buy, "car rental" a car to rent; "job" companies hiring. Same rules as the website's refineSearch(). */
    static List<JSONObject> refineSearch(List<JSONObject> list, String query, boolean inRentals) {
        List<String> words = new ArrayList<>();
        for (String w : searchText(query).split(" ")) if (!w.isEmpty() && !FILLER_WORDS.contains(w)) words.add(w);
        if (words.isEmpty()) return list;
        boolean renting = inRentals || anyIn(words, RENT_WORDS), buying = anyIn(words, SALE_WORDS), job = anyIn(words, JOB_WORDS);
        boolean seeker = anyIn(words, CV_WORDS) || (job && anyIn(words, SEEKER_WORDS));
        boolean onlyJob = JOB_WORDS.containsAll(words);
        List<Set<String>> vehicle = null;
        for (List<Set<String>> p : PLAIN_SEARCHES) if (vehicle == null && anyIn(words, p.get(0))) vehicle = p;
        boolean plain = vehicle != null;
        if (plain) for (String w : words)
            if (!vehicle.get(0).contains(w) && !SALE_WORDS.contains(w) && !ANY_CAR_WORDS.contains(w)) plain = false;
        List<JSONObject> kept = new ArrayList<>();
        for (JSONObject l : list) {
            if (renting) { if (!isForSale(l)) kept.add(l); continue; }
            String category = l.optString("category"), sub = sub(l);
            if (seeker) { if (SEEKER_SUBS.contains(sub)) kept.add(l); continue; }
            if (job && (SEEKER_SUBS.contains(sub) || (onlyJob && (!category.equals("job") || NOT_JOB_OFFERS.contains(sub))))) continue;
            if (isForRent(l) && (buying || (!category.equals("immo") && vehicle != null) || isRentalPost(l))) continue;
            if (plain && (PLAIN_HIDDEN_CATS.contains(category) || vehicle.get(1).contains(sub))) continue;
            kept.add(l);
        }
        if (renting || !kept.isEmpty()) return kept;
        // Nothing left: the closest results, but never a rental, nor a spray "job" for someone who wants work.
        for (JSONObject l : list)
            if (!isRentalPost(l) && (l.optString("category").equals("job") || !(seeker || onlyJob))) kept.add(l);
        return kept;
    }
    static boolean matchesSearch(JSONObject l, String[] terms) {
        // search_keywords: hidden French + English words from the listing-keywords function (never shown).
        String text = fold(displayTitle(l, true) + " " + displayTitle(l, false) + " " + l.optString("title") + " " + l.optString("description") + " " + l.optString("area") + " " + keywords(l)) + " " +
            SEARCH_WORDS.getOrDefault(l.optString("category"), "") + " " + SEARCH_WORDS.getOrDefault(sub(l), "") + " " + sub(l) + (isForRent(l) ? " rent rental rentals location locations louer" : "");
        String all = " " + searchText(text) + " ";
        // Translations only look at the seller's own words, so "house" does not find every
        // "Maison & meubles" listing through "maison".
        String padded = " " + searchText(displayTitle(l, true) + " " + displayTitle(l, false) + " " + l.optString("title") + " " + l.optString("description") + " " + keywords(l)) + " ";
        for (String term : terms) {
            // From the start of a word only: "table" must not find "comfortable". "car" must be the whole word, and so
            // must one or two letters ("ac", "tv"), or be followed by a number ("ps" finds "ps5").
            if (EXACT_WORDS.contains(term) ? all.contains(" " + term + " ")
                : term.length() < 3 ? java.util.regex.Pattern.compile(" " + term + "\\d* ").matcher(all).find()
                : all.contains(" " + term)) continue;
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
    private final Consumer<String> open, contact;
    private final Consumer<Boolean> languageChanged;
    private final Runnable post, alerts;
    private final Runnable messages;
    private final java.util.function.BiConsumer<String, android.webkit.ValueCallback<String>> scripts;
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
    private java.util.Map<String, List<JSONObject>> businessGroups = new java.util.HashMap<>();
    /** Drawn business cards: [row, card view, seller id], swapped in place on each turn. */
    private final List<Object[]> businessSlots = new ArrayList<>();
    /** Fresh finds carousel (owner 2026-12-28): opens on the latest posts, then every 5 s one card on screen,
     *  never the newest, fades into a post not drawn yet; waits 3 s after a touch. Slots: [row, card, listing]. */
    private static final int FEED_TURN_MS = 5000;
    private final Runnable feedTick = new Runnable() {
        @Override public void run() {
            postDelayed(this, FEED_TURN_MS);
            boolean noMotion = android.provider.Settings.Global.getFloat(getContext().getContentResolver(),
                android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
            if (isShown() && !noMotion) swapFreshCard();
        }
    };
    private final List<Object[]> feedSlots = new ArrayList<>();
    private List<JSONObject> feedPool = new ArrayList<>();
    private long touchedAt;
    private final java.util.Random carousel = new java.util.Random();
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
                View next = businessCard(turnOf(seller, group, turn), seller, group.size(), generation);
                row.removeViewAt(index);
                row.addView(next, index, old.getLayoutParams());
                next.setAlpha(0f); next.animate().alpha(1f).setDuration(600);
                slot[1] = next;
            }
        }
    };

    private void swapFreshCard() {
        if (feedSlots.isEmpty() || android.os.SystemClock.uptimeMillis() - touchedAt < 3000) return;
        java.util.Set<String> drawn = new java.util.HashSet<>();
        for (Object[] slot : feedSlots) drawn.add(((JSONObject) slot[2]).optString("id"));
        List<JSONObject> waiting = new ArrayList<>();
        for (JSONObject l : feedPool) if (!drawn.contains(l.optString("id"))) waiting.add(l);
        List<Object[]> onScreen = new ArrayList<>();
        android.graphics.Rect seen = new android.graphics.Rect();
        for (Object[] slot : feedSlots) if (((View) slot[1]).getGlobalVisibleRect(seen)) onScreen.add(slot);
        if (waiting.isEmpty() || onScreen.isEmpty()) return;
        Object[] slot = onScreen.get(carousel.nextInt(onScreen.size()));
        LinearLayout row = (LinearLayout) slot[0];
        View old = (View) slot[1];
        int index = row.indexOfChild(old);
        if (index < 0) return;
        JSONObject item = waiting.get(carousel.nextInt(waiting.size()));
        View next = card(item, generation);
        row.removeViewAt(index);
        row.addView(next, index, old.getLayoutParams());
        next.setAlpha(0f); next.animate().alpha(1f).setDuration(600);
        slot[1] = next; slot[2] = item;
    }

    SXMBrowseScreen(Context context, Consumer<String> open, Runnable post, Runnable alerts,
                    Consumer<Boolean> languageChanged, boolean french, Runnable messages,
                    java.util.function.BiConsumer<String, android.webkit.ValueCallback<String>> scripts,
                    Consumer<String> contact) {
        super(context);
        this.contact = contact;
        this.open = open; this.post = post; this.alerts = alerts;
        this.messages = messages; this.scripts = scripts;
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
        titleParams.rightMargin = dp(8); // breathing room before FR/EN
        top.addView(titleGroup, titleParams);
        titleGroup.setGravity(Gravity.CENTER_VERTICAL);
        // "Buy" teal, "Sell" sun, "Trade" coral; no "SXM" line (owner, 2026-12-22).
        android.text.SpannableString brandWords = new android.text.SpannableString("Buy Sell Trade");
        brandWords.setSpan(new android.text.style.ForegroundColorSpan(SEA), 0, 3, 0);
        brandWords.setSpan(new android.text.style.ForegroundColorSpan(Color.rgb(242, 183, 5)), 4, 8, 0);
        brandWords.setSpan(new android.text.style.ForegroundColorSpan(Color.rgb(228, 87, 46)), 9, 14, 0);
        TextView brand = label("", 18, true);
        brand.setText(brandWords);
        brand.setTypeface(Typeface.create("sans-serif-black", Typeface.NORMAL));
        brand.setSingleLine(true);
        brand.setGravity(Gravity.CENTER_VERTICAL);
        // Whole name always visible: at most 18 sp (owner 2026-12-22: 22 was too big), down to 12 sp on narrow phones.
        androidx.core.widget.TextViewCompat.setAutoSizeTextTypeUniformWithConfiguration(brand, 12, 18, 1, android.util.TypedValue.COMPLEX_UNIT_SP);
        titleGroup.addView(brand, new LinearLayout.LayoutParams(-1, dp(32)));
        titleGroup.setContentDescription("Buy Sell Trade");
        header = label("", 1, false);
        tagline = label("", 1, false);
        globe = new ImageView(context);
        globe.setImageResource(R.drawable.ic_globe);
        globe.setColorFilter(SEA);
        globe.setContentDescription(french ? "Langue" : "Language");
        LinearLayout.LayoutParams globeParams = new LinearLayout.LayoutParams(dp(24), dp(24));
        globeParams.rightMargin = dp(8);
        top.addView(globe, globeParams);
        globe.setVisibility(View.GONE); // FR/EN already says it; the room goes to the full name (owner, 2026-12-22)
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
        search.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH);
        search.setOnEditorActionListener((v, action, event) -> {
            ((android.view.inputmethod.InputMethodManager) context.getSystemService(Context.INPUT_METHOD_SERVICE))
                .hideSoftInputFromWindow(v.getWindowToken(), 0);
            return true;
        });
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
    /** The listing a business card shows: its newest first, then each turn the next one. */
    static JSONObject turnOf(String seller, List<JSONObject> group, int turn) {
        return group.get(turn % group.size());
    }
    /** One card per grouped business, where its first listing (or page ad) would be; the others are left out. */
    static List<JSONObject> onePerBusiness(List<JSONObject> rows, java.util.Map<String, List<JSONObject>> groups, int turn) {
        java.util.Set<String> placed = new java.util.HashSet<>();
        List<JSONObject> out = new ArrayList<>();
        for (JSONObject l : rows) {
            String seller = l.optString("seller_id", "");
            List<JSONObject> group = l.optBoolean("is_pro") ? groups.get(seller) : null;
            if (group == null) out.add(l);
            // The very first card of the page never turns: it is the latest post.
            else if (placed.add(seller)) out.add(turnOf(seller, group, out.isEmpty() ? 0 : turn));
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
        categoryLists(idList, nameList);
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
        adContainer.setVisibility(adsAllowed && inlineAd != null ? View.VISIBLE : View.GONE);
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
        banner.setAdSize(SXMSponsoredView.size(getContext(), width, 60));
        searchAdDisclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        searchAdDisclosure.setTextColor(SEA);
        searchAdDisclosure.setPadding(0, 0, 0, dp(4));
        searchAdContainer.addView(searchAdDisclosure, new LinearLayout.LayoutParams(-1, -2));
        searchAdContainer.addView(banner, new LinearLayout.LayoutParams(-1, -2));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (searchAd == banner) { banner.setTag(Boolean.TRUE); searchAdContainer.setVisibility(View.VISIBLE); }
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                // Google had no ad: our own sponsor card instead of an empty space (owner, 2026-12-19).
                if (searchAd == banner) { SXMSponsoredView.replaceEmptyBanner(banner, french); searchAdContainer.setVisibility(View.VISIBLE); }
            }
        });
        searchAdContainer.setVisibility(View.VISIBLE); // space held while Google answers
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
        TextView disclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        disclosure.setTextColor(SEA);
        disclosure.setGravity(Gravity.CENTER_HORIZONTAL);
        disclosure.setPadding(0, 0, 0, dp(4));
        box.addView(disclosure, new LinearLayout.LayoutParams(-1, -2));
        AdView banner = new AdView(getContext());
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" :
            getResources().getString(slot == 0 ? R.string.admob_home_feed_rect_id : R.string.admob_home_feed_small_id));
        // Slot 0 (after post 8) is a big 300x250 box, which pays better than a strip (owner, 2026-12-27).
        banner.setAdSize(SXMSponsoredView.size(getContext(), width, slot == 0 ? 300 : 60));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (smallAds[slot] == banner) { banner.setTag(Boolean.TRUE); box.setVisibility(View.VISIBLE); }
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
        banner.setAdSize(SXMSponsoredView.size(getContext(), width, 250));
        TextView disclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        disclosure.setTextColor(SEA);
        disclosure.setPadding(0, 0, 0, dp(6));
        bottomAdContainer.addView(disclosure, new LinearLayout.LayoutParams(-1, -2));
        bottomAdContainer.addView(banner, new LinearLayout.LayoutParams(-1, -2));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (bottomAd == banner) { banner.setTag(Boolean.TRUE); bottomAdContainer.setVisibility(View.VISIBLE); }
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (bottomAd == banner) { SXMSponsoredView.replaceEmptyBanner(banner, french); bottomAdContainer.setVisibility(View.VISIBLE); }
            }
        });
        bottomAdContainer.setVisibility(View.VISIBLE);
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
        view.setAdSize(SXMSponsoredView.size(getContext(), width, 300));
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
        adContainer.setVisibility(View.VISIBLE);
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
        turn = 0; // each load starts again from the latest posts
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
        // Searching looks at every listing and puts the results right under the search box,
        // above the keyboard: the banner and category/area filters step aside until the box is empty.
        boolean searching = terms.length > 0;
        spotlight.setVisibility(savedOnly || searching ? View.GONE : View.VISIBLE);
        filters.setVisibility(searching ? View.GONE : View.VISIBLE);
        for (JSONObject l : savedOnly ? savedRows : listings) {
            String id = l.optString("id");
            if (savedOnly && !saved.contains(id)) continue;
            if (searching) {
                if (matchesSearch(l, terms)) shown.add(l);
                continue;
            }
            if (!category.isEmpty() && !category.equals(l.optString("category"))) continue;
            if (showroomMode().equals("dealer") && !"dealer-inventory".equals(l.optString("subcategory"))) continue;
            if (!subcategory.isEmpty() && !subcategory.equals(l.optString("subcategory"))) continue;
            if (!side.isEmpty() && !side.equals(l.optString("side"))) continue;
            if (!area.isEmpty() && !area.equalsIgnoreCase(l.optString("area"))) continue;
            if (!savedOnly && !kindMatches(l)) continue;
            shown.add(l);
        }
        boolean rentalsFound = false, onlyCars = true;
        if (searching && !savedOnly) for (JSONObject l : shown) if (isRentalPost(l)) {
            rentalsFound = true;
            if (!sub(l).equals("rental-car") && !sub(l).equals("rental-vip")) onlyCars = false;
        }
        if (searching && !savedOnly) shown = refineSearch(shown, search.getText().toString(), category.equals("locvoit"));
        String showroom = searching ? "" : showroomMode();
        businessSlots.clear();
        feedSlots.clear();
        if (!showroom.isEmpty()) { renderShowroom(showroom, shown); return; }
        boolean homeFeed = !savedOnly && category.isEmpty() && subcategory.isEmpty() && side.isEmpty() && area.isEmpty() &&
            terms.length == 0 && kindFilter.isEmpty();
        // Fresh finds always starts with the latest posts (owner, 2026-12-27).
        if (homeFeed) java.util.Collections.sort(shown, (a, b) -> b.optString("created_at").compareTo(a.optString("created_at")));
        businessGroups = homeFeed ? businessGroups(shown) : new java.util.HashMap<>();
        if (!businessGroups.isEmpty()) shown = onePerBusiness(shown, businessGroups, turn);
        // Posts the carousel may bring in: not the newest (it stays first) and not business cards.
        feedPool = new ArrayList<>();
        if (homeFeed) for (int i = 1; i < shown.size(); i++) {
            JSONObject l = shown.get(i);
            if (!l.optBoolean("is_pro") || businessGroups.get(l.optString("seller_id", "")) == null) feedPool.add(l);
        }
        if (category.equals("voit") && !savedOnly && !searching) {
            LinearLayout.LayoutParams entryParams = new LinearLayout.LayoutParams(-1, -2); entryParams.bottomMargin = dp(14);
            grid.addView(showroomEntry(), entryParams);
        }
        if (category.equals("immo") && !savedOnly && !searching) {
            LinearLayout.LayoutParams entryParams = new LinearLayout.LayoutParams(-1, -2); entryParams.bottomMargin = dp(14);
            grid.addView(agencyEntry("estate"), entryParams);
        }
        if (shown.isEmpty()) {
            TextView empty = label(rentalsFound ? (french ? "Personne n'en vend pour le moment." : "Nobody is selling this right now.") :
                french ? "Aucune annonce ici pour le moment. Essayez un autre quartier ou une autre catégorie." :
                "Nothing here yet. Try another area or category.", 15, false);
            empty.setTextColor(Color.rgb(89, 110, 111));
            empty.setPadding(dp(18), dp(22), dp(18), dp(22));
            empty.setBackground(shape(Color.WHITE, 15));
            grid.addView(empty);
            if (rentalsFound) {
                TextView rentals = button(onlyCars ? (french ? "Voir les voitures à louer" : "See cars to rent") : (french ? "Voir les locations" : "See rentals"));
                rentals.setOnClickListener(v -> {
                    search.setText(search.getText().toString().trim() + (french ? " location" : " rental"));
                    search.setSelection(search.length());
                });
                LinearLayout.LayoutParams rentalsParams = new LinearLayout.LayoutParams(-1, dp(48)); rentalsParams.topMargin = dp(12);
                grid.addView(rentals, rentalsParams);
            }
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
                // The first card (the latest post) never moves.
                if (group != null && j > 0) businessSlots.add(new Object[]{row, card, seller});
                else if (group == null && homeFeed && j > 0) feedSlots.add(new Object[]{row, card, item});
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
    /** Listing pages opened over the feed (a "You may also like" card opens one more); the tab bar stays visible. */
    private final List<View> detailPages = new ArrayList<>();
    /** Back button: closes the top listing page. False when none is open. */
    boolean closeDetail() {
        if (detailPages.isEmpty()) return false;
        View page = detailPages.remove(detailPages.size() - 1);
        if (page.getTag() instanceof AdView) ((AdView) page.getTag()).destroy();
        ((ViewGroup) getParent()).removeView(page);
        // Leaving a listing is the natural break for the full-screen ad, like the iPhone's detailClosed;
        // native-admob.js decides (consent, Pro, first after 2 min, then every 5 min).
        scripts.accept("window.__BST_ADMOB_INTERSTITIAL__&&window.__BST_ADMOB_INTERSTITIAL__()", null);
        return true;
    }
    /** A tab was tapped or a website page opened: back to the feed. */
    void closeDetails() { while (closeDetail()) { /* all of them */ } }
    /** Page = top bar + scrolling content + one pinned banner, same as the iPhone listing page. */
    private LinearLayout openPage(String title, LinearLayout topActions, LinearLayout content, boolean withAd) {
        LinearLayout page = new LinearLayout(getContext());
        page.setOrientation(LinearLayout.VERTICAL);
        page.setBackgroundColor(PAPER);
        page.setClickable(true); // taps must not fall through to the feed underneath
        LinearLayout top = new LinearLayout(getContext());
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(6), dp(4), dp(10), dp(4));
        TextView back = label(french ? "Retour" : "Back", 17, false);
        back.setTextColor(SEA);
        back.setCompoundDrawablesRelative(icon(R.drawable.ic_chevron_left, SEA, 28), null, null, null);
        back.setGravity(Gravity.CENTER_VERTICAL); back.setMinHeight(dp(48)); back.setPadding(0, 0, dp(10), 0);
        back.setOnClickListener(v -> closeDetail());
        top.addView(back);
        TextView name = label(title, 17, true);
        name.setSingleLine(true); name.setEllipsize(android.text.TextUtils.TruncateAt.END);
        name.setGravity(Gravity.CENTER);
        top.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
        if (topActions != null) top.addView(topActions);
        else top.addView(new View(getContext()), new LinearLayout.LayoutParams(dp(80), 1));
        page.addView(top, new LinearLayout.LayoutParams(-1, dp(56)));
        ScrollView scroll = new ScrollView(getContext());
        scroll.addView(content);
        page.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        if (withAd) {
            LinearLayout adBox = new LinearLayout(getContext());
            adBox.setOrientation(LinearLayout.VERTICAL);
            adBox.setPadding(dp(16), 0, dp(16), dp(6));
            AdView ad = viewerAd(adBox, R.string.admob_browse_banner_id, SEA);
            if (ad != null) { page.setTag(ad); page.addView(adBox, new LinearLayout.LayoutParams(-1, -2)); }
        }
        ViewGroup parent = (ViewGroup) getParent();
        parent.addView(page, parent.indexOfChild(this) + 1 + detailPages.size(), new android.widget.FrameLayout.LayoutParams(-1, -1));
        detailPages.add(page);
        return page;
    }
    private TextView roundIcon(int res, int color, String description) {
        TextView b = new TextView(getContext());
        b.setBackground(shape(Color.WHITE, 22));
        b.setElevation(dp(2));
        android.graphics.drawable.Drawable d = icon(res, color, 24);
        b.setCompoundDrawablesRelative(d, null, null, null);
        b.setPadding(dp(10), dp(10), dp(10), dp(10));
        b.setContentDescription(description);
        return b;
    }
    private TextView heading(String text) {
        TextView h = label(text, 20, true);
        h.setPadding(0, dp(14), 0, dp(6));
        return h;
    }
    private View divider() {
        View line = new View(getContext());
        line.setBackgroundColor(Color.argb(30, 19, 42, 46));
        line.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(1)));
        return line;
    }
    /** Full-width rounded button: filled (white text) or outlined in the given colour. */
    private TextView wideButton(String text, int iconRes, int color, boolean filled) {
        TextView b = label(text, 16, true);
        b.setTextColor(filled ? Color.WHITE : color);
        b.setGravity(Gravity.CENTER);
        b.setMinHeight(dp(50));
        b.setBackground(filled ? shape(color, 14) : outlinedShape(Color.TRANSPARENT, 14, color));
        if (!filled) ((GradientDrawable) b.getBackground()).setStroke(dp(1.5f), color);
        if (iconRes != 0) {
            b.setCompoundDrawablesRelative(icon(iconRes, filled ? Color.WHITE : color, 20), null, null, null);
            b.setCompoundDrawablePadding(dp(8));
            b.setPadding(dp(16), 0, dp(16), 0);
        }
        return b;
    }
    private LinearLayout.LayoutParams spaced(int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.topMargin = dp(top);
        return p;
    }
    /** Category ids and names: the website's list when it has arrived, otherwise the same list built in. */
    private void categoryLists(List<String> idList, List<String> nameList) {
        JSONArray cats = catalog == null ? null : catalog.optJSONArray("cats");
        if (cats != null && cats.length() > 0) {
            for (int i = 0; i < cats.length(); i++) {
                JSONArray c = cats.optJSONArray(i);
                if (c != null) { idList.add(c.optString(0)); nameList.add(c.optString(1)); }
            }
            return;
        }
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
    private String categoryName(String id) {
        List<String> ids = new ArrayList<>(), names = new ArrayList<>();
        categoryLists(ids, names);
        int at = ids.indexOf(id);
        return at < 0 ? "" : names.get(at);
    }
    private String subcategoryName(String cat, String sub) {
        JSONObject subs = catalog == null ? null : catalog.optJSONObject("subs");
        JSONArray list = subs == null ? null : subs.optJSONArray(cat);
        if (list == null || sub.isEmpty()) return "";
        for (int i = 0; i < list.length(); i++) {
            JSONArray s = list.optJSONArray(i);
            if (s != null && sub.equals(s.optString(0))) return s.optString(1);
        }
        return "";
    }
    /** Full international number for wa.me (same rules as the website's whatsappNumber and the iPhone). */
    static String whatsappNumber(String phone) {
        String raw = phone == null ? "" : phone.trim();
        if (raw.isEmpty() || raw.equals("null")) return null;
        String d = raw.replaceAll("[^0-9]", "");
        if (raw.startsWith("+")) return d.length() >= 8 ? d : null;
        if (d.startsWith("00")) return d.substring(2);
        if (d.length() == 10 && (d.startsWith("0690") || d.startsWith("0691") || d.startsWith("0590"))) return "590" + d.substring(1);
        if (d.length() == 7) return "1721" + d;
        if (d.length() == 10 && d.startsWith("721")) return "1" + d;
        return d.length() >= 10 ? d : null;
    }
    /** Avatar colour from the seller name: same palette and hash as the website and the iPhone. */
    static int avatarColor(String name) {
        int[][] palette = {{11, 110, 127}, {31, 122, 77}, {180, 84, 45}, {107, 79, 160}, {163, 54, 107}, {47, 93, 138}};
        int hash = 0;
        for (int i = 0; i < name.length(); ) {
            int c = name.codePointAt(i);
            hash = hash * 31 + c;
            i += Character.charCount(c);
        }
        int[] rgb = palette[(int) (Integer.toUnsignedLong(hash) % palette.length)];
        return Color.rgb(rgb[0], rgb[1], rgb[2]);
    }
    private static final java.util.Set<String> VEHICLE_SUBS = new java.util.HashSet<>(java.util.Arrays.asList(
        "car-sale", "motorbike-sale", "scooter-sale", "truck-sale", "dealer-inventory", "boat-sale", "jet-ski-sale"));
    /** Same rows, labels and order as the website's vehicleDetailsHTML() and the iPhone. */
    private List<String[]> vehicleSpecs(JSONObject l) {
        List<String[]> rows = new ArrayList<>();
        JSONObject v = l.optJSONObject("vehicle");
        String cat = l.optString("category");
        if (v == null || !(cat.equals("locvoit") || VEHICLE_SUBS.contains(l.optString("subcategory")))) return rows;
        String km = text(v, "km");
        if (km != null) {
            try { km = java.text.NumberFormat.getIntegerInstance(french ? java.util.Locale.FRANCE : java.util.Locale.US)
                .format(Double.parseDouble(km.replace(" ", ""))) + " km"; } catch (NumberFormatException ignored) { /* shown as typed */ }
        }
        String fuel = text(v, "fuel");
        if ("gas".equals(fuel)) fuel = french ? "Essence" : "Gasoline";
        else if ("diesel".equals(fuel)) fuel = "Diesel";
        else if ("hybrid".equals(fuel)) fuel = french ? "Hybride" : "Hybrid";
        else if ("electric".equals(fuel)) fuel = french ? "Électrique" : "Electric";
        else if ("other".equals(fuel)) fuel = french ? "Autre" : "Other";
        String gear = text(v, "transmission");
        if ("automatic".equals(gear)) gear = french ? "Automatique" : "Automatic";
        else if ("manual".equals(gear)) gear = french ? "Manuelle" : "Manual";
        else if ("other".equals(gear)) gear = french ? "Autre" : "Other";
        addRow(rows, french ? "Année" : "Year", text(v, "year"));
        if (!cat.equals("locvoit")) {
            addRow(rows, french ? "Kilométrage" : "Mileage", km);
            addRow(rows, french ? "Couleur" : "Color", text(v, "color"));
        }
        addRow(rows, french ? "Motorisation" : "Engine", fuel);
        addRow(rows, "Transmission", gear);
        addRow(rows, french ? "Intérieur / extérieur" : "Interior / exterior", text(v, "body"));
        addRow(rows, french ? "Mécanique & entretien" : "Mechanics & maintenance", text(v, "mechanical"));
        addRow(rows, french ? "Papiers & disponibilité" : "Paperwork & availability", text(v, "docs"));
        return rows;
    }
    /** "Les informations clés": same rows, labels and order as the website (listing-detail.js) and the iPhone. */
    private List<String[]> keyInfo(JSONObject l) {
        List<String[]> rows = new ArrayList<>();
        String condition = l.optString("condition");
        String c = null;
        if (condition.equals("neuf")) c = french ? "Neuf" : "New";
        else if (condition.equals("tbe")) c = french ? "Très bon état" : "Very good";
        else if (condition.equals("bon")) c = french ? "Bon état" : "Good";
        else if (condition.equals("corr")) c = french ? "État correct" : "Fair";
        else if (condition.equals("piece")) c = french ? "Pour pièces" : "For parts";
        addRow(rows, french ? "État" : "Condition", c);
        String cat = categoryName(l.optString("category"));
        addRow(rows, french ? "Catégorie" : "Category", cat.isEmpty() ? null : cat);
        String type = subcategoryName(l.optString("category"), l.optString("subcategory"));
        addRow(rows, "Type", type.isEmpty() ? null : type);
        List<String> places = new ArrayList<>();
        String area = text(l, "area");
        if (area != null) places.add(area);
        String side = l.optString("side");
        if (side.equals("fr")) places.add(french ? "Côté français" : "French side");
        if (side.equals("nl")) places.add(french ? "Côté Sint Maarten" : "Sint Maarten side");
        addRow(rows, french ? "Lieu" : "Location", places.isEmpty() ? null : android.text.TextUtils.join(" · ", places));
        String delivery = l.optString("delivery");
        String d = null;
        if (delivery.equals("pickup")) d = french ? "Retrait uniquement" : "Pickup only";
        else if (delivery.equals("delivery")) d = french ? "Livraison possible" : "Delivery possible";
        else if (delivery.equals("meetup")) d = french ? "Rendez-vous possible" : "Meetup possible";
        addRow(rows, french ? "Remise" : "Handover", d);
        if (l.optBoolean("negotiable")) addRow(rows, french ? "Prix" : "Price", french ? "Prix négociable" : "Negotiable price");
        return rows;
    }
    private static String text(JSONObject o, String key) {
        if (o.isNull(key)) return null;
        String value = o.optString(key).trim();
        return value.isEmpty() ? null : value;
    }
    private static void addRow(List<String[]> rows, String label, String value) {
        if (value != null) rows.add(new String[]{label, value});
    }
    private void addInfoRows(LinearLayout content, List<String[]> rows, boolean halfAndHalf) {
        for (String[] row : rows) {
            LinearLayout line = new LinearLayout(getContext());
            line.setPadding(0, dp(9), 0, dp(9));
            TextView name = label(row[0], 15, false);
            name.setTextColor(Color.argb(166, 19, 42, 46));
            TextView value = label(row[1], 15, true);
            if (halfAndHalf) {
                line.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
                line.addView(value, new LinearLayout.LayoutParams(0, -2, 1));
            } else {
                value.setGravity(Gravity.END);
                line.addView(name, new LinearLayout.LayoutParams(-2, -2));
                LinearLayout.LayoutParams vp = new LinearLayout.LayoutParams(0, -2, 1);
                vp.setMarginStart(dp(12));
                line.addView(value, vp);
            }
            line.setContentDescription(row[0] + ": " + row[1]);
            content.addView(line);
        }
    }
    /** Runs a line of JavaScript in the signed-in website (MainActivity's WebView) and hands back its result. */
    private void script(String js, Consumer<String> result) {
        if (scripts == null) { result.accept(null); return; }
        scripts.accept(js, value -> post(() -> result.accept(value)));
    }
    private static String unquote(String value) {
        if (value == null || value.equals("null")) return "";
        return value.startsWith("\"") && value.endsWith("\"") && value.length() >= 2 ? value.substring(1, value.length() - 1) : value;
    }
    /** Follow state through the website's SellerFollows (same as the iPhone's follow bridge): "on", "off" or "err". */
    private void follow(String sellerId, boolean change, Consumer<String> done) {
        if (!sellerId.matches("[A-Za-z0-9-]+")) { done.accept("err"); return; }
        String set = change
            ? "SellerFollows.set('" + sellerId + "',false,false).then(function(c){return SellerFollows.set('" + sellerId + "',!c)})"
            : "SellerFollows.set('" + sellerId + "',false,false)";
        script("(function(){window.__sxmFollow='wait';try{" + set + ".then(function(v){window.__sxmFollow=v?'on':'off'}," +
            "function(){window.__sxmFollow='err'})}catch(e){window.__sxmFollow='err'}return 1})()", started -> {
            if (started == null) { done.accept("err"); return; }
            pollFollow(done, 0);
        });
    }
    private void pollFollow(Consumer<String> done, int attempt) {
        script("window.__sxmFollow||''", value -> {
            String state = unquote(value);
            if (!state.equals("wait") && !state.isEmpty()) done.accept(state);
            else if (attempt < 25) postDelayed(() -> pollFollow(done, attempt + 1), 300);
            else done.accept("err");
        });
    }

    /** The listing page: same sections, order and wording as the iPhone (SXMListingDetail). */
    private void showDetail(JSONObject l) {
        String id = l.optString("id");
        String sellerId = l.optString("seller_id");
        String shareLink = "https://buyselltradesxm.com/?listing=" + Uri.encode(id);
        String title = displayTitle(l, french);
        LinearLayout content = new LinearLayout(getContext());
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(0, 0, 0, dp(24));

        // Top bar: save and share, like the iPhone toolbar.
        LinearLayout actions = new LinearLayout(getContext());
        android.widget.ImageButton heart = new android.widget.ImageButton(getContext());
        heart.setBackground(null);
        Runnable paintHeart = () -> {
            boolean on = saved.contains(id);
            heart.setImageResource(on ? R.drawable.ic_heart_filled : R.drawable.tab_saved);
            heart.setColorFilter(on ? Color.rgb(208, 70, 54) : SEA);
            heart.setContentDescription(on ? (french ? "Retirer des favoris" : "Remove from saved") : (french ? "Enregistrer" : "Save"));
        };
        paintHeart.run();
        heart.setOnClickListener(v -> { toggleSaved(id); paintHeart.run(); });
        actions.addView(heart, new LinearLayout.LayoutParams(dp(44), dp(48)));
        android.widget.ImageButton shareIcon = new android.widget.ImageButton(getContext());
        shareIcon.setBackground(null);
        shareIcon.setImageResource(R.drawable.ic_share);
        shareIcon.setColorFilter(SEA);
        shareIcon.setContentDescription(french ? "Partager" : "Share");
        Runnable share = () -> {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, title + " " + shareLink);
            getContext().startActivity(Intent.createChooser(send, null));
        };
        shareIcon.setOnClickListener(v -> share.run());
        actions.addView(shareIcon, new LinearLayout.LayoutParams(dp(44), dp(48)));

        // Photos: swipe or ‹ › between them, tap for full screen.
        JSONArray photos = l.optJSONArray("photos");
        if (photos == null || photos.length() == 0) photos = l.optJSONArray("thumb_photos");
        final JSONArray gallery = photos == null ? new JSONArray() : photos;
        android.widget.FrameLayout frame = new android.widget.FrameLayout(getContext());
        frame.setBackgroundColor(Color.BLACK);
        ImageView photo = new ImageView(getContext());
        photo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        frame.addView(photo, new android.widget.FrameLayout.LayoutParams(-1, -1));
        content.addView(frame, new LinearLayout.LayoutParams(-1, dp(340)));
        final int[] page = {0};
        TextView dots = label("", 11, false);
        dots.setTextColor(Color.WHITE);
        dots.setShadowLayer(dp(2), 0, 0, Color.BLACK);
        Runnable showPhoto = () -> {
            if (gallery.length() == 0) return;
            loadPhoto(gallery.optString(page[0]), photo, generation, 2);
            StringBuilder marks = new StringBuilder();
            for (int i = 0; i < gallery.length(); i++) marks.append(i == page[0] ? "● " : "○ ");
            dots.setText(marks.toString().trim());
        };
        if (gallery.length() > 1) {
            TextView prev = roundIcon(R.drawable.ic_chevron_left, INK, french ? "Photo précédente" : "Previous photo");
            TextView next = roundIcon(R.drawable.ic_chevron_right, INK, french ? "Photo suivante" : "Next photo");
            android.widget.FrameLayout.LayoutParams pp = new android.widget.FrameLayout.LayoutParams(dp(44), dp(44), Gravity.START | Gravity.CENTER_VERTICAL);
            pp.setMarginStart(dp(12));
            android.widget.FrameLayout.LayoutParams np = new android.widget.FrameLayout.LayoutParams(dp(44), dp(44), Gravity.END | Gravity.CENTER_VERTICAL);
            np.setMarginEnd(dp(12));
            frame.addView(prev, pp);
            frame.addView(next, np);
            prev.setOnClickListener(v -> { page[0] = (page[0] + gallery.length() - 1) % gallery.length(); showPhoto.run(); });
            next.setOnClickListener(v -> { page[0] = (page[0] + 1) % gallery.length(); showPhoto.run(); });
            android.widget.FrameLayout.LayoutParams dp2 = new android.widget.FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
            dp2.bottomMargin = dp(10);
            frame.addView(dots, dp2);
            android.view.GestureDetector swipe = new android.view.GestureDetector(getContext(), new android.view.GestureDetector.SimpleOnGestureListener() {
                @Override public boolean onDown(android.view.MotionEvent e) { return true; }
                @Override public boolean onSingleTapUp(android.view.MotionEvent e) { showPhotoViewer(l, gallery, page[0]); return true; }
                @Override public boolean onFling(android.view.MotionEvent a, android.view.MotionEvent b, float vx, float vy) {
                    if (Math.abs(vx) < Math.abs(vy)) return false;
                    page[0] = (page[0] + (vx < 0 ? 1 : gallery.length() - 1)) % gallery.length();
                    showPhoto.run();
                    return true;
                }
            });
            photo.setOnTouchListener((v, e) -> swipe.onTouchEvent(e));
        } else if (gallery.length() == 1) {
            photo.setOnClickListener(v -> showPhotoViewer(l, gallery, 0));
        }
        photo.setContentDescription(french ? "Voir la photo en grand" : "View photo full screen");
        showPhoto.run();

        // Title, price, place, date.
        LinearLayout head = new LinearLayout(getContext());
        head.setOrientation(LinearLayout.VERTICAL);
        head.setPadding(dp(16), dp(14), dp(16), 0);
        head.addView(label(title, 22, true));
        String amount = price(l);
        TextView value = label(amount.isEmpty() ? (french ? "Prix sur demande" : "Price on Request") : amount, 20, true);
        value.setTextColor(SEA);
        head.addView(value, spaced(6));
        if (!weeklyRate(l).isEmpty()) { TextView weekly = label(weeklyRate(l), 15, false); weekly.setTextColor(SEA); head.addView(weekly); }
        String area = l.optString("area");
        String where = (area.isEmpty() ? "" : area + ", ") + (l.optString("side").equals("nl") ? "Sint Maarten" : "Saint-Martin");
        String cat = categoryName(l.optString("category"));
        TextView place = label(where + (cat.isEmpty() ? "" : " · " + cat), 15, false);
        place.setTextColor(Color.argb(178, 19, 42, 46));
        place.setCompoundDrawablesRelative(icon(R.drawable.ic_location, Color.rgb(185, 28, 28), 18), null, null, null);
        place.setCompoundDrawablePadding(dp(6));
        place.setGravity(Gravity.CENTER_VERTICAL);
        head.addView(place, spaced(8));
        String ago = ago(l.optString("created_at"), french);
        if (!ago.isEmpty()) {
            TextView posted = label((french ? "Publiée " : "Posted ") + Character.toLowerCase(ago.charAt(0)) + ago.substring(1), 15, false);
            posted.setTextColor(Color.argb(178, 19, 42, 46));
            head.addView(posted, spaced(4));
        }
        content.addView(head);

        // Contact (or "Manage your listing" for the seller), filled in once the signed-in account is known.
        LinearLayout contact = new LinearLayout(getContext());
        contact.setOrientation(LinearLayout.VERTICAL);
        contact.setPadding(dp(16), 0, dp(16), 0);
        content.addView(contact, spaced(14));

        // Sold by.
        LinearLayout seller = new LinearLayout(getContext());
        seller.setOrientation(LinearLayout.VERTICAL);
        seller.setPadding(dp(16), 0, dp(16), 0);
        content.addView(seller, spaced(14));
        seller.addView(divider());
        seller.addView(heading(french ? "Vendu par" : "Sold by"));
        String sellerName = l.optString("seller_name").trim();
        if (sellerName.isEmpty() || sellerName.equals("null")) sellerName = french ? "Vendeur" : "Seller";
        int count = 0;
        for (JSONObject other : listings) if (!sellerId.isEmpty() && sellerId.equals(other.optString("seller_id"))) count++;
        LinearLayout sellerCard = new LinearLayout(getContext());
        sellerCard.setGravity(Gravity.CENTER_VERTICAL);
        sellerCard.setPadding(dp(14), dp(14), dp(14), dp(14));
        sellerCard.setBackground(outlinedShape(Color.WHITE, 16, Color.argb(51, 19, 42, 46)));
        ((GradientDrawable) sellerCard.getBackground()).setStroke(dp(1.5f), Color.argb(51, 19, 42, 46));
        String initial = sellerName.substring(0, sellerName.offsetByCodePoints(0, 1)).toUpperCase(java.util.Locale.ROOT);
        TextView avatar = label(initial, 22, true);
        avatar.setTextColor(Color.WHITE);
        avatar.setGravity(Gravity.CENTER);
        GradientDrawable circle = new GradientDrawable();
        circle.setShape(GradientDrawable.OVAL);
        circle.setColor(avatarColor(sellerName));
        avatar.setBackground(circle);
        avatar.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        sellerCard.addView(avatar, new LinearLayout.LayoutParams(dp(52), dp(52)));
        LinearLayout who = new LinearLayout(getContext());
        who.setOrientation(LinearLayout.VERTICAL);
        who.setPadding(dp(14), 0, dp(8), 0);
        who.addView(label(sellerName, 17, true));
        if (count > 0) {
            TextView many = label(count == 1 ? (french ? "1 annonce" : "1 listing") : count + (french ? " annonces" : " listings"), 15, false);
            many.setTextColor(Color.argb(166, 19, 42, 46));
            who.addView(many);
        }
        sellerCard.addView(who, new LinearLayout.LayoutParams(0, -2, 1));
        if (count > 0) {
            ImageView chevron = new ImageView(getContext());
            chevron.setImageDrawable(icon(R.drawable.ic_chevron_right, INK, 24));
            sellerCard.addView(chevron, new LinearLayout.LayoutParams(dp(24), dp(24)));
            final String shownName = sellerName;
            sellerCard.setOnClickListener(v -> showSellerListings(sellerId, shownName));
        }
        seller.addView(sellerCard);
        addSellerTrust(seller, sellerId);
        TextView followButton = label(french ? "Suivre" : "Follow", 15, true);
        followButton.setGravity(Gravity.CENTER);
        followButton.setMinHeight(dp(44));
        followButton.setPadding(dp(18), 0, dp(18), 0);
        followButton.setVisibility(View.GONE);
        TextView followNote = label("", 13, false);
        followNote.setTextColor(Color.argb(178, 19, 42, 46));
        followNote.setVisibility(View.GONE);
        LinearLayout.LayoutParams fp = new LinearLayout.LayoutParams(-2, -2);
        fp.topMargin = dp(10);
        seller.addView(followButton, fp);
        seller.addView(followNote, spaced(6));
        Consumer<Boolean> paintFollow = on -> {
            followButton.setText(on ? (french ? "Suivi ✓" : "Following ✓") : (french ? "Suivre" : "Follow"));
            followButton.setTextColor(on ? Color.WHITE : SEA);
            GradientDrawable pill = outlinedShape(on ? SEA : Color.WHITE, 22, SEA);
            pill.setStroke(dp(1.5f), SEA);
            followButton.setBackground(pill);
            followButton.setTag(on);
            followButton.setVisibility(View.VISIBLE);
        };

        // Key information, vehicle details, description.
        LinearLayout details = new LinearLayout(getContext());
        details.setOrientation(LinearLayout.VERTICAL);
        details.setPadding(dp(16), 0, dp(16), 0);
        content.addView(details, spaced(14));
        List<String[]> info = keyInfo(l);
        if (!info.isEmpty()) {
            details.addView(divider());
            details.addView(heading(french ? "Les informations clés" : "Key information"));
            addInfoRows(details, info, true);
        }
        List<String[]> specs = vehicleSpecs(l);
        if (!specs.isEmpty()) {
            TextView vh = label(french ? "Détails véhicule" : "Vehicle details", 17, true);
            vh.setPadding(0, dp(14), 0, dp(4));
            details.addView(vh);
            addInfoRows(details, specs, false);
        }
        String descText = l.optString("description").trim();
        if (!descText.isEmpty() && !descText.equals("null")) {
            LinearLayout box = new LinearLayout(getContext());
            box.setOrientation(LinearLayout.VERTICAL);
            box.setPadding(dp(16), dp(16), dp(16), dp(12));
            // Website colours #EAF4F5 and rgba(11,110,127,.22).
            GradientDrawable tint = outlinedShape(Color.rgb(234, 244, 245), 16, Color.argb(56, 11, 110, 127));
            tint.setStroke(dp(1.5f), Color.argb(56, 11, 110, 127));
            box.setBackground(tint);
            box.addView(label("Description", 20, true));
            TextView body = label(descText, 16, false);
            body.setTextIsSelectable(true);
            box.addView(body, spaced(8));
            boolean long_ = descText.length() > 320 || descText.split("\n").length > 6;
            if (long_) {
                body.setMaxLines(6);
                body.setEllipsize(android.text.TextUtils.TruncateAt.END);
                TextView more = label(french ? "Voir plus" : "See more", 15, true);
                more.setPaintFlags(more.getPaintFlags() | android.graphics.Paint.UNDERLINE_TEXT_FLAG);
                more.setMinHeight(dp(44));
                more.setGravity(Gravity.CENTER_VERTICAL);
                more.setOnClickListener(v -> {
                    boolean open = body.getMaxLines() == 6;
                    body.setMaxLines(open ? Integer.MAX_VALUE : 6);
                    more.setText(open ? (french ? "Voir moins" : "See less") : (french ? "Voir plus" : "See more"));
                });
                box.addView(more);
            }
            details.addView(box, spaced(16));
        }

        // Area: Android has no map in the app, so the button opens the maps app on that area.
        if (!area.isEmpty()) {
            details.addView(heading(french ? "Secteur" : "Area"));
            TextView map = wideButton(french ? "Voir le secteur sur la carte" : "View area on map", R.drawable.ic_location, SEA, false);
            map.setOnClickListener(v -> {
                Uri uri = Uri.parse("geo:0,0?q=" + Uri.encode(area + (l.optString("side").equals("nl") ? ", Sint Maarten" : ", Saint-Martin")));
                try { getContext().startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                catch (android.content.ActivityNotFoundException ignored) { /* no maps app */ }
            });
            details.addView(map);
        }

        // You may also like: same category, same subcategory first (same rule as the website and iPhone).
        List<JSONObject> sameSub = new ArrayList<>(), sameCat = new ArrayList<>();
        String category = l.optString("category"), sub = l.optString("subcategory");
        if (!category.isEmpty()) {
            for (JSONObject other : listings) {
                if (id.equals(other.optString("id")) || !category.equals(other.optString("category"))) continue;
                if (!sub.isEmpty() && sub.equals(other.optString("subcategory"))) sameSub.add(other); else sameCat.add(other);
            }
        }
        sameSub.addAll(sameCat);
        if (!sameSub.isEmpty()) {
            LinearLayout similar = new LinearLayout(getContext());
            similar.setOrientation(LinearLayout.VERTICAL);
            similar.setPadding(dp(16), 0, dp(16), 0);
            similar.addView(divider());
            similar.addView(heading(french ? "Ces annonces peuvent vous intéresser" : "You may also like"));
            content.addView(similar, spaced(14));
            HorizontalScrollView strip = new HorizontalScrollView(getContext());
            strip.setHorizontalScrollBarEnabled(false);
            strip.setClipToPadding(false);
            strip.setPadding(dp(16), 0, dp(16), dp(4));
            LinearLayout row = new LinearLayout(getContext());
            for (int i = 0; i < sameSub.size() && i < 12; i++) {
                LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(dp(164), -1);
                if (i > 0) cp.setMarginStart(dp(14));
                row.addView(card(sameSub.get(i), generation), cp);
            }
            strip.addView(row);
            content.addView(strip);
        }

        openPage("", actions, content, true);

        // Who is signed in decides: "Contact the seller" or "Manage your listing" (same as the iPhone).
        script("(function(){try{return (state.user&&state.user.id)||''}catch(e){return ''}})()", me -> {
            String myId = unquote(me);
            boolean own = !myId.isEmpty() && myId.equals(sellerId);
            int green = Color.rgb(37, 211, 102);
            if (own) {
                LinearLayout panel = new LinearLayout(getContext());
                panel.setOrientation(LinearLayout.VERTICAL);
                panel.setPadding(dp(16), dp(16), dp(16), dp(16));
                GradientDrawable box = outlinedShape(Color.WHITE, 16, Color.argb(51, 19, 42, 46));
                box.setStroke(dp(1.5f), Color.argb(51, 19, 42, 46));
                panel.setBackground(box);
                LinearLayout top = new LinearLayout(getContext());
                top.setGravity(Gravity.CENTER_VERTICAL);
                top.addView(label(french ? "Gérer votre annonce" : "Manage your listing", 20, true), new LinearLayout.LayoutParams(0, -2, 1));
                TextView online = label(french ? "En ligne" : "Online", 13, true);
                online.setTextColor(Color.rgb(21, 128, 61));
                online.setPadding(dp(10), dp(4), dp(10), dp(4));
                online.setBackground(shape(Color.rgb(231, 245, 236), 14));
                top.addView(online);
                panel.addView(top);
                TextView help = label(french ? "Les acheteurs vous écrivent depuis cette page. Leurs messages arrivent dans Messages."
                    : "Buyers write to you from this page. Their messages arrive in Messages.", 15, false);
                help.setTextColor(Color.argb(178, 19, 42, 46));
                panel.addView(help, spaced(8));
                TextView manage = wideButton(french ? "Modifier, marquer vendue ou supprimer" : "Edit, mark as sold or delete", R.drawable.ic_tune, SEA, false);
                manage.setOnClickListener(v -> open.accept(id));
                panel.addView(manage, spaced(10));
                TextView inbox = wideButton(french ? "Messages des acheteurs" : "Messages from buyers", R.drawable.ic_chat, SEA, true);
                inbox.setOnClickListener(v -> messages.run());
                panel.addView(inbox, spaced(10));
                contact.addView(panel);
            } else {
                TextView ask = wideButton(french ? "Contacter le vendeur" : "Contact the seller", R.drawable.ic_chat, SEA, true);
                ask.setOnClickListener(v -> this.contact.accept(id));
                contact.addView(ask);
                String number = whatsappNumber(l.optString("seller_phone"));
                if (number != null) {
                    String hello = french ? "Bonjour, votre annonce « " + title + " » est-elle toujours disponible ? " + shareLink
                        : "Hi, is your listing \"" + title + "\" still available? " + shareLink;
                    TextView wa = wideButton(french ? "WhatsApp le vendeur" : "WhatsApp the seller", R.drawable.ic_chat, green, true);
                    wa.setOnClickListener(v -> openLink("https://wa.me/" + number + "?text=" + Uri.encode(hello)));
                    contact.addView(wa, spaced(10));
                }
            }
            TextView waShare = wideButton(french ? "Partager sur WhatsApp" : "Share on WhatsApp", R.drawable.ic_share, green, false);
            waShare.setOnClickListener(v -> openLink("https://wa.me/?text=" + Uri.encode(title + " - " + shareLink)));
            contact.addView(waShare, spaced(10));
            TextView shareAll = wideButton(french ? "Partager (Facebook, Instagram, Messages…)" : "Share (Facebook, Instagram, Messages…)", R.drawable.ic_share, SEA, false);
            shareAll.setOnClickListener(v -> share.run());
            contact.addView(shareAll, spaced(10));
            if (own || sellerId.isEmpty()) return;
            follow(sellerId, false, state -> paintFollow.accept(state.equals("on")));
            followButton.setOnClickListener(v -> {
                if (myId.isEmpty()) {
                    followNote.setText(french ? "Connectez-vous pour suivre ce vendeur." : "Log in to follow this seller.");
                    followNote.setVisibility(View.VISIBLE);
                    return;
                }
                followButton.setEnabled(false);
                followNote.setVisibility(View.GONE);
                follow(sellerId, true, state -> {
                    followButton.setEnabled(true);
                    if (state.equals("err")) {
                        followNote.setText(french ? "Action non confirmée. Réessayez." : "Not confirmed. Please try again.");
                    } else {
                        paintFollow.accept(state.equals("on"));
                        followNote.setText(state.equals("on") ? (french ? "Vous serez prévenu de ses nouvelles annonces." : "You will be notified of their new listings.") : "");
                    }
                    followNote.setVisibility(followNote.getText().length() > 0 ? View.VISIBLE : View.GONE);
                });
            });
        });
    }
    private void openLink(String link) {
        try { getContext().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(link))); }
        catch (android.content.ActivityNotFoundException ignored) { /* no app for it */ }
    }
    /** All loaded listings of one seller, opened from the "Sold by" card (iPhone SXMSellerListings). */
    private void showSellerListings(String sellerId, String name) {
        LinearLayout content = new LinearLayout(getContext());
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(dp(16), dp(8), dp(16), dp(24));
        LinearLayout row = null;
        int column = 0;
        for (JSONObject other : listings) {
            if (!sellerId.equals(other.optString("seller_id"))) continue;
            if (column == 0) {
                row = new LinearLayout(getContext());
                content.addView(row, spaced(content.getChildCount() == 0 ? 0 : 18));
            }
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(0, -1, 1);
            if (column == 1) cp.setMarginStart(dp(14));
            row.addView(card(other, generation), cp);
            column = 1 - column;
        }
        if (row != null && column == 1) row.addView(new View(getContext()), new LinearLayout.LayoutParams(0, 1, 1));
        openPage(name, null, content, false);
    }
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
    private AdView viewerAd(LinearLayout parent) { return viewerAd(parent, R.string.admob_photo_viewer_id, Color.rgb(140, 214, 226)); }
    private AdView viewerAd(LinearLayout parent, int unit, int labelColor) {
        if (!adsAllowed || !UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds()) return null;
        int width = Math.min(420, getResources().getConfiguration().screenWidthDp - 32);
        if (width < 250) return null;
        boolean debug = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        LinearLayout box = new LinearLayout(getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(0, dp(10), 0, 0);
        TextView disclosure = label(french ? "PUBLICITÉ" : "ADVERTISEMENT", 10, true);
        disclosure.setTextColor(labelColor);
        box.addView(disclosure);
        AdView banner = new AdView(getContext());
        banner.setAdUnitId(debug ? "ca-app-pub-3940256099942544/6300978111" :
            getResources().getString(unit));
        banner.setAdSize(SXMSponsoredView.size(getContext(), width, 60));
        box.addView(banner, new LinearLayout.LayoutParams(-1, -2));
        parent.addView(box, new LinearLayout.LayoutParams(-1, -2));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() { banner.setTag(Boolean.TRUE); box.setVisibility(View.VISIBLE); }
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
        touchedAt = android.os.SystemClock.uptimeMillis(); // the carousel waits while someone touches the page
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
        removeCallbacks(feedTick);
        postDelayed(feedTick, FEED_TURN_MS);
    }
    @Override protected void onDetachedFromWindow() {
        removeCallbacks(turnTick);
        removeCallbacks(feedTick);
        clearSearchAd();
        clearBottomAd();
        super.onDetachedFromWindow();
        io.shutdownNow();
    }
}
