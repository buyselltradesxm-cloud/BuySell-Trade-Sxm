package com.korekdigitalmarketing.buyselltradesxm;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.function.Consumer;

/**
 * Post and Messages built into the app, like the iPhone (SXMWorkflows.swift).
 * Sign-in stays in the website: every read and write goes through its SXMNativeWorkflows.request(),
 * the same adapter the iPhone uses, so no password or token is ever held here.
 */
final class SXMWorkflowScreen extends FrameLayout {
    interface Host {
        /** Calls SXMNativeWorkflows.request(action, payload) in the website; the reply is its JSON (null = no answer). */
        void request(String action, JSONObject payload, Consumer<String> reply);
        void pickPhotos(int max, Consumer<List<Uri>> done);
        void takePhoto(Consumer<Uri> done);
        void openTab(String tab);
        void published();
        void adsFor(String page); // "post", "inbox" or "thread"
    }

    // plain ARGB numbers (not Color.rgb) so the static helpers can be checked off-device
    private static final int SEA = 0xFF0B6E7F, INK = 0xFF132A2E;
    private static final int PAPER = 0xFFFBF7EF, CHAT_PAPER = 0xFFF6F3EC;
    private static final int GREEN = 0xFF15803D, GOLD = 0xFFF2B705, RED = 0xFFB91C1C;
    private static final int MUTED = 0x96132A2E;

    private final Host host;
    private final String tab;
    private final String listingId;
    private final java.util.concurrent.ExecutorService io = java.util.concurrent.Executors.newSingleThreadExecutor();
    private boolean french;
    private JSONObject session;
    private String userId = "";
    private boolean alive = true;
    private final List<View> pages = new ArrayList<>();

    SXMWorkflowScreen(Context context, Host host, String tab, String listingId, boolean french) {
        super(context);
        this.host = host;
        this.tab = tab;
        this.listingId = listingId == null || listingId.isEmpty() ? null : listingId;
        this.french = french;
        setBackgroundColor(PAPER);
        setClickable(true); // the website underneath must not get the taps
        start();
    }

    String tab() { return tab; }

    void dispose() {
        alive = false;
        removeCallbacks(inboxTick);
        removeCallbacks(threadTick);
        removeCallbacks(saveDraft);
        if (draftDirty) writeDraft();
        io.shutdown();
    }

    /** Back button: closes an open conversation. False when there is nothing to close here. */
    boolean back() {
        if (pages.size() <= 1) return false;
        closeTop();
        return true;
    }

    private String text(String fr, String en) { return french ? fr : en; }
    private int dp(float n) { return (int) (n * getResources().getDisplayMetrics().density + .5f); }

    // ---------------------------------------------------------------- bridge

    private interface Reply { void done(JSONObject data, String error, String code); }

    private void call(String action, JSONObject payload, Reply reply) {
        try {
            if (!action.equals("session")) {
                if (userId.isEmpty()) { reply.done(null, text("Connectez-vous pour continuer.", "Sign in to continue."), "AUTH_REQUIRED"); return; }
                payload.put("userId", userId);
            }
        } catch (JSONException ignored) { /* put of a string never fails */ }
        String expected = userId;
        host.request(action, payload, json -> {
            if (!alive) return;
            if (!expected.equals(userId)) { reply.done(null, text("Le compte a changé.", "The account changed."), "AUTH_REQUIRED"); return; }
            try {
                if (json == null) throw new JSONException("no reply");
                JSONObject r = new JSONObject(json);
                if (r.optBoolean("ok")) { reply.done(r.optJSONObject("data") == null ? new JSONObject().put("list", r.optJSONArray("data")) : r.optJSONObject("data"), null, null); return; }
                reply.done(null, r.optString("error", text("Service indisponible.", "Service unavailable.")), r.optString("code", "REQUEST_FAILED"));
            } catch (JSONException e) {
                // A lost answer after a write may hide a saved post or message.
                boolean write = action.equals("publish") || action.equals("send");
                reply.done(null, text("Connexion interrompue. Vérifiez votre profil ou la conversation avant de réessayer.",
                    "Connection interrupted. Check your profile or conversation before retrying."), write ? "UNCERTAIN_WRITE" : "REQUEST_FAILED");
            }
        });
    }

    private void start() {
        removeAllViews();
        pages.clear();
        LinearLayout waiting = page(tab.equals("post") ? text("Publier", "Post") : "Messages", false, null);
        LinearLayout box = new LinearLayout(getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(dp(24), dp(60), dp(24), dp(24));
        box.addView(new android.widget.ProgressBar(getContext()));
        body(waiting).addView(box);
        call("session", new JSONObject(), (data, error, code) -> {
            if (data == null) { status(error); return; }
            session = data;
            french = data.optBoolean("french", french);
            userId = data.isNull("userId") ? "" : data.optString("userId");
            if (userId.isEmpty()) { status(text("Connectez-vous pour continuer.", "Sign in to continue.")); return; }
            removeAllViews();
            pages.clear();
            if (tab.equals("post")) showPost();
            else if (listingId != null) {
                JSONObject ask = new JSONObject();
                try { ask.put("listingId", listingId); } catch (JSONException ignored) { /* string */ }
                call("contact", ask, (thread, failure, c) -> {
                    if (thread == null) status(failure); else { showInbox(); showThread(thread); }
                });
            } else showInbox();
        });
    }

    /** Signed out or the service did not answer: retry, or open the profile to sign in. */
    private void status(String message) {
        removeAllViews();
        pages.clear();
        LinearLayout p = page(tab.equals("post") ? text("Publier", "Post") : "Messages", false, null);
        LinearLayout box = new LinearLayout(getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(dp(24), dp(48), dp(24), dp(24));
        TextView note = label(message == null ? text("Service indisponible.", "Service unavailable.") : message, 16, false);
        note.setGravity(Gravity.CENTER);
        box.addView(note);
        TextView retry = wide(text("Réessayer", "Try again"), SEA, true);
        retry.setOnClickListener(v -> start());
        box.addView(retry, spaced(20));
        TextView profile = wide(text("Ouvrir mon profil", "Open my profile"), SEA, false);
        profile.setOnClickListener(v -> host.openTab("profile"));
        box.addView(profile, spaced(10));
        body(p).addView(box);
    }

    // ---------------------------------------------------------------- page frame

    /** A page: top bar (Close or Back, title, optional action) and a body. Pages stack like iPhone navigation. */
    private LinearLayout page(String title, boolean backButton, View action) {
        LinearLayout p = new LinearLayout(getContext());
        p.setOrientation(LinearLayout.VERTICAL);
        p.setBackgroundColor(PAPER);
        p.setClickable(true);
        LinearLayout top = new LinearLayout(getContext());
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(6), dp(4), dp(8), dp(4));
        TextView left = label(backButton ? text("Retour", "Back") : text("Fermer", "Close"), 17, false);
        left.setTextColor(SEA);
        left.setGravity(Gravity.CENTER_VERTICAL);
        left.setMinHeight(dp(48));
        left.setPadding(backButton ? 0 : dp(10), 0, dp(10), 0);
        if (backButton) left.setCompoundDrawablesRelative(icon(R.drawable.ic_chevron_left, SEA, 28), null, null, null);
        left.setOnClickListener(v -> { if (backButton) closeTop(); else host.openTab("browse"); });
        top.addView(left, new LinearLayout.LayoutParams(dp(110), -2));
        TextView name = label(title, 17, true);
        name.setGravity(Gravity.CENTER);
        name.setSingleLine(true);
        name.setEllipsize(android.text.TextUtils.TruncateAt.END);
        top.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
        if (action != null) top.addView(action, new LinearLayout.LayoutParams(dp(110), dp(48)));
        else top.addView(new View(getContext()), new LinearLayout.LayoutParams(dp(110), 1));
        p.addView(top, new LinearLayout.LayoutParams(-1, dp(56)));
        View line = new View(getContext());
        line.setBackgroundColor(Color.argb(24, 19, 42, 46));
        p.addView(line, new LinearLayout.LayoutParams(-1, dp(1)));
        LinearLayout body = new LinearLayout(getContext());
        body.setOrientation(LinearLayout.VERTICAL);
        p.addView(body, new LinearLayout.LayoutParams(-1, 0, 1));
        p.setTag(body);
        addView(p, new FrameLayout.LayoutParams(-1, -1));
        pages.add(p);
        return p;
    }
    private LinearLayout body(LinearLayout page) { return (LinearLayout) page.getTag(); }
    private void closeTop() {
        View top = pages.remove(pages.size() - 1);
        removeView(top);
        removeCallbacks(threadTick);
        if (!pages.isEmpty() && tab.equals("messages")) { host.adsFor("inbox"); post(inboxTick); }
    }

    // ---------------------------------------------------------------- small views

    private TextView label(String s, int size, boolean bold) {
        TextView t = new TextView(getContext());
        t.setText(s);
        t.setTextColor(INK);
        t.setTextSize(size);
        if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return t;
    }
    private GradientDrawable shape(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(radius));
        return d;
    }
    private GradientDrawable outlined(int fill, int radius, int stroke) {
        GradientDrawable d = shape(fill, radius);
        d.setStroke(dp(1.5f), stroke);
        return d;
    }
    private android.graphics.drawable.Drawable icon(int res, int color, int size) {
        android.graphics.drawable.Drawable d = androidx.appcompat.content.res.AppCompatResources.getDrawable(getContext(), res).mutate();
        d.setTint(color);
        d.setBounds(0, 0, dp(size), dp(size));
        return d;
    }
    private TextView wide(String s, int color, boolean filled) {
        TextView b = label(s, 16, true);
        b.setTextColor(filled ? Color.WHITE : color);
        b.setGravity(Gravity.CENTER);
        b.setMinHeight(dp(50));
        b.setPadding(dp(14), 0, dp(14), 0);
        b.setBackground(filled ? shape(color, 14) : outlined(Color.TRANSPARENT, 14, color));
        return b;
    }
    private LinearLayout.LayoutParams spaced(int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.topMargin = dp(top);
        return p;
    }
    private void confirm(String question, String yes, Runnable action) {
        new android.app.AlertDialog.Builder(getContext()).setMessage(question)
            .setPositiveButton(yes, (d, w) -> action.run())
            .setNegativeButton(text("Annuler", "Cancel"), null).show();
    }

    // ---------------------------------------------------------------- Post

    private JSONObject draft = new JSONObject();
    private final List<String> photos = new ArrayList<>(); // base64 JPEG, cover first
    private boolean draftDirty, publishing, addingPhotos, publishedNow;
    private TextView notice;
    private final Runnable saveDraft = this::writeDraft;

    private File draftFile() {
        File dir = new File(getContext().getNoBackupFilesDir(), "ListingDrafts");
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        return new File(dir, userId + ".json");
    }
    private void readDraft() {
        draft = new JSONObject();
        photos.clear();
        if (!userId.matches("[0-9a-fA-F-]{36}")) return;
        try {
            File f = draftFile();
            if (!f.exists()) return;
            byte[] bytes = java.nio.file.Files.readAllBytes(f.toPath());
            JSONObject saved = new JSONObject(new String(bytes, java.nio.charset.StandardCharsets.UTF_8));
            JSONArray list = saved.optJSONArray("photos");
            saved.remove("photos");
            draft = saved;
            if (list != null) for (int i = 0; i < list.length() && i < 8; i++) photos.add(list.optString(i));
        } catch (Exception e) { draft = new JSONObject(); photos.clear(); }
    }
    private void changed() {
        draftDirty = true;
        removeCallbacks(saveDraft);
        postDelayed(saveDraft, 700);
    }
    private void writeDraft() {
        if (!userId.matches("[0-9a-fA-F-]{36}") || publishedNow) return;
        draftDirty = false;
        try {
            JSONObject copy = new JSONObject(draft.toString());
            copy.put("photos", new JSONArray(photos));
            java.nio.file.Files.write(draftFile().toPath(), copy.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
        } catch (Exception ignored) { /* the form still holds everything; a later change saves again */ }
    }
    private void discardDraft() {
        //noinspection ResultOfMethodCallIgnored
        draftFile().delete();
        draft = new JSONObject();
        photos.clear();
    }
    private String d(String key) { return draft.optString(key, ""); }
    private void set(String key, Object value) {
        try { draft.put(key, value); } catch (JSONException ignored) { /* never for strings */ }
        changed();
    }

    private JSONArray categories() {
        JSONObject schema = session == null ? null : session.optJSONObject("schema");
        JSONArray list = schema == null ? null : schema.optJSONArray("categories");
        return list == null ? new JSONArray() : list;
    }
    private JSONObject category() {
        JSONArray all = categories();
        for (int i = 0; i < all.length(); i++) if (all.optJSONObject(i).optString("id").equals(d("category"))) return all.optJSONObject(i);
        return null;
    }
    /** Which fields this category/subcategory asks for (price, condition, vehicle…), from the website. */
    private JSONObject fields() {
        JSONObject cat = category();
        if (cat == null) return null;
        JSONArray subs = cat.optJSONArray("subs");
        if (subs != null) for (int i = 0; i < subs.length(); i++)
            if (subs.optJSONObject(i).optString("id").equals(d("subcategory"))) return subs.optJSONObject(i).optJSONObject("fields");
        return cat.optJSONObject("fields");
    }

    private void showPost() {
        host.adsFor("post");
        readDraft();
        LinearLayout p = page(text("Publier", "Post"), false, null);
        ScrollView scroll = new ScrollView(getContext());
        LinearLayout form = new LinearLayout(getContext());
        form.setOrientation(LinearLayout.VERTICAL);
        form.setPadding(dp(16), dp(8), dp(16), dp(28));
        scroll.addView(form);
        body(p).addView(scroll, new LinearLayout.LayoutParams(-1, -1));
        if (publishedNow) { publishedView(form); return; }
        fillForm(form);
    }
    private void redrawForm(LinearLayout form) {
        form.removeAllViews();
        fillForm(form);
    }

    private TextView sectionHeader(LinearLayout form, String s) {
        TextView h = label(s.toUpperCase(java.util.Locale.ROOT), 13, false);
        h.setTextColor(MUTED);
        h.setPadding(dp(14), dp(18), dp(14), dp(6));
        form.addView(h);
        return h;
    }
    private LinearLayout section(LinearLayout form) {
        LinearLayout box = new LinearLayout(getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        box.setBackground(shape(Color.WHITE, 12));
        form.addView(box);
        return box;
    }
    private void footer(LinearLayout form, String s) {
        TextView f = label(s, 13, false);
        f.setTextColor(MUTED);
        f.setPadding(dp(14), dp(6), dp(14), 0);
        form.addView(f);
    }
    private void rowDivider(LinearLayout box) {
        if (box.getChildCount() == 0) return;
        View line = new View(getContext());
        line.setBackgroundColor(Color.argb(24, 19, 42, 46));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(1));
        lp.setMarginStart(dp(14));
        box.addView(line, lp);
    }
    private EditText input(LinearLayout box, String hint, String key, int type) {
        rowDivider(box);
        EditText e = new EditText(getContext());
        e.setHint(hint);
        e.setText(d(key));
        e.setTextSize(16);
        e.setTextColor(INK);
        e.setBackground(null);
        e.setInputType(type);
        e.setPadding(dp(14), dp(12), dp(14), dp(12));
        e.setMinHeight(dp(50));
        e.setContentDescription(hint);
        e.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void afterTextChanged(Editable s) { set(key, s.toString()); }
        });
        box.addView(e);
        return e;
    }
    /** "Label ........ Value ›" row that opens a list to choose from (iPhone Picker). */
    private void choice(LinearLayout box, String name, String key, List<String> ids, List<String> names, Runnable after) {
        rowDivider(box);
        LinearLayout row = new LinearLayout(getContext());
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(14), 0, dp(10), 0);
        row.setMinimumHeight(dp(50));
        row.addView(label(name, 16, false), new LinearLayout.LayoutParams(0, -2, 1));
        int at = ids.indexOf(d(key));
        TextView value = label(at < 0 ? text("Choisir", "Choose") : names.get(at), 16, false);
        value.setTextColor(SEA);
        value.setGravity(Gravity.END);
        value.setCompoundDrawablesRelative(null, null, icon(R.drawable.ic_chevron_right, MUTED, 20), null);
        LinearLayout.LayoutParams vp = new LinearLayout.LayoutParams(0, -2, 1.4f);
        row.addView(value, vp);
        row.setContentDescription(name + ": " + value.getText());
        row.setOnClickListener(v -> new android.app.AlertDialog.Builder(getContext()).setTitle(name)
            .setItems(names.toArray(new String[0]), (dlg, which) -> {
                set(key, ids.get(which));
                if (after != null) after.run();
            }).show());
        box.addView(row);
    }

    private void fillForm(LinearLayout form) {
        sectionHeader(form, text("Votre annonce", "Your listing"));
        LinearLayout main = section(form);
        input(main, text("Titre", "Title"), "title", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        List<String> catIds = new ArrayList<>(), catNames = new ArrayList<>();
        JSONArray cats = categories();
        for (int i = 0; i < cats.length(); i++) { catIds.add(cats.optJSONObject(i).optString("id")); catNames.add(cats.optJSONObject(i).optString("name")); }
        choice(main, text("Catégorie", "Category"), "category", catIds, catNames, () -> { set("subcategory", ""); redrawForm(form); });
        JSONObject cat = category();
        JSONArray subs = cat == null ? null : cat.optJSONArray("subs");
        if (subs != null && subs.length() > 0) {
            List<String> subIds = new ArrayList<>(), subNames = new ArrayList<>();
            for (int i = 0; i < subs.length(); i++) { subIds.add(subs.optJSONObject(i).optString("id")); subNames.add(subs.optJSONObject(i).optString("name")); }
            choice(main, text("Sous-catégorie", "Subcategory"), "subcategory", subIds, subNames, () -> redrawForm(form));
        }
        List<String> areas = new ArrayList<>();
        JSONArray areaList = session.optJSONObject("schema") == null ? null : session.optJSONObject("schema").optJSONArray("areas");
        if (areaList != null) for (int i = 0; i < areaList.length(); i++) areas.add(areaList.optString(i));
        choice(main, text("Secteur", "Area"), "area", areas, areas, () -> redrawForm(form));

        sectionHeader(form, "Description");
        LinearLayout descBox = section(form);
        EditText desc = input(descBox, text("Description", "Description"), "description",
            InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        desc.setMinLines(6);
        desc.setGravity(Gravity.TOP | Gravity.START);
        String hint = text("Au moins une phrase complète : état, caractéristiques, ce qui est inclus et comment le récupérer.",
            "At least one full sentence: condition, main features, what is included and how to collect it.");
        TextView count = label("", 13, false);
        count.setTextColor(MUTED);
        count.setPadding(dp(14), dp(6), dp(14), 0);
        form.addView(count);
        Runnable counter = () -> {
            int n = d("description").trim().length();
            count.setText(hint + (n >= 20 ? " (" + n + ")" : " " + n + " / 20"));
        };
        counter.run();
        desc.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void afterTextChanged(Editable s) { counter.run(); }
        });

        sectionHeader(form, "Photos");
        LinearLayout photoBox = section(form);
        for (int i = 0; i < photos.size(); i++) photoRow(form, photoBox, i);
        if (photos.size() < 8) {
            rowDivider(photoBox);
            TextView library = label(text("Photothèque", "Photo library"), 16, false);
            library.setTextColor(SEA);
            library.setCompoundDrawablesRelative(icon(R.drawable.ic_grid, SEA, 22), null, null, null);
            library.setCompoundDrawablePadding(dp(10));
            library.setGravity(Gravity.CENTER_VERTICAL);
            library.setMinHeight(dp(50));
            library.setPadding(dp(14), 0, dp(14), 0);
            library.setOnClickListener(v -> { if (!addingPhotos) host.pickPhotos(8 - photos.size(), uris -> addPhotos(form, uris)); });
            photoBox.addView(library);
            rowDivider(photoBox);
            TextView camera = label(text("Prendre une photo", "Take a photo"), 16, false);
            camera.setTextColor(SEA);
            camera.setCompoundDrawablesRelative(icon(R.drawable.ic_camera, SEA, 22), null, null, null);
            camera.setCompoundDrawablePadding(dp(10));
            camera.setGravity(Gravity.CENTER_VERTICAL);
            camera.setMinHeight(dp(50));
            camera.setPadding(dp(14), 0, dp(14), 0);
            camera.setOnClickListener(v -> { if (!addingPhotos) host.takePhoto(uri -> { List<Uri> one = new ArrayList<>(); if (uri != null) one.add(uri); addPhotos(form, one); }); });
            photoBox.addView(camera);
        }
        if (addingPhotos) {
            rowDivider(photoBox);
            TextView wait = label(text("Préparation des photos…", "Preparing photos…"), 15, false);
            wait.setPadding(dp(14), dp(12), dp(14), dp(12));
            photoBox.addView(wait);
        }
        footer(form, text("Jusqu'à 8 photos. La première est la photo principale.", "Up to 8 photos. The first is the cover photo."));

        JSONObject fields = fields();
        if (fields != null && (fields.optBoolean("price") || fields.optBoolean("condition") || fields.optBoolean("vehicle") || fields.optBoolean("urgent"))) {
            sectionHeader(form, text("Détails", "Details"));
            LinearLayout details = section(form);
            int decimal = InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL;
            if (fields.optBoolean("price")) {
                boolean rental = d("category").equals("locvoit");
                input(details, rental ? text("Tarif par jour (facultatif)", "Daily rate (optional)")
                    : fields.optBoolean("priceRequired") ? text("Prix", "Price") : text("Prix (facultatif)", "Price (optional)"), "amount", decimal);
                if (rental) input(details, text("Tarif par semaine (7 jours, facultatif)", "Weekly rate (7 days, optional)"), "weeklyRate", decimal);
                if (d("currency").isEmpty()) set("currency", "usd");
                List<String> cur = java.util.Arrays.asList("usd", "eur");
                choice(details, text("Devise", "Currency"), "currency", cur, java.util.Arrays.asList("USD ($)", "EUR (€)"), () -> redrawForm(form));
            }
            if (fields.optBoolean("condition")) {
                List<String> ids = new ArrayList<>(), names = new ArrayList<>();
                JSONArray conds = session.optJSONObject("schema").optJSONArray("conditions");
                if (conds != null) for (int i = 0; i < conds.length(); i++) { ids.add(conds.optJSONObject(i).optString("id")); names.add(conds.optJSONObject(i).optString("name")); }
                choice(details, text("État", "Condition"), "condition", ids, names, () -> redrawForm(form));
            }
            if (fields.optBoolean("vehicle")) {
                input(details, text("Année", "Year"), "year", InputType.TYPE_CLASS_NUMBER);
                if (fields.optBoolean("mileage")) {
                    input(details, text("Kilométrage", "Mileage (km)"), "km", InputType.TYPE_CLASS_NUMBER);
                    input(details, text("Couleur", "Color"), "color", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                }
                if (d("fuel").isEmpty()) set("fuel", "gas");
                if (d("transmission").isEmpty()) set("transmission", "automatic");
                choice(details, text("Carburant", "Fuel"), "fuel", java.util.Arrays.asList("gas", "diesel", "hybrid", "electric"),
                    java.util.Arrays.asList(text("Essence", "Gasoline"), "Diesel", text("Hybride", "Hybrid"), text("Électrique", "Electric")), () -> redrawForm(form));
                choice(details, "Transmission", "transmission", java.util.Arrays.asList("automatic", "manual"),
                    java.util.Arrays.asList(text("Automatique", "Automatic"), text("Manuelle", "Manual")), () -> redrawForm(form));
            }
            if (fields.optBoolean("urgent")) {
                rowDivider(details);
                android.widget.Switch urgent = new android.widget.Switch(getContext());
                urgent.setText(text("Vente urgente", "Urgent sale"));
                urgent.setTextSize(16);
                urgent.setTextColor(INK);
                urgent.setChecked(draft.optBoolean("urgent"));
                urgent.setMinHeight(dp(50));
                urgent.setPadding(dp(14), 0, dp(14), 0);
                urgent.setOnCheckedChangeListener((b, on) -> set("urgent", on));
                details.addView(urgent);
            }
        }

        // Always shown, never required (same as the website's optional seller phone).
        sectionHeader(form, text("Téléphone (facultatif)", "Phone (optional)"));
        LinearLayout phoneBox = section(form);
        input(phoneBox, text("Ex. +590 690 12 34 56", "Ex. +1 721 555 1234"), "phone", InputType.TYPE_CLASS_PHONE);
        footer(form, text("Facultatif. Ce numéro sera visible par les acheteurs sur cette annonce.", "Optional. Buyers will see this number on this listing."));

        notice = label("", 15, false);
        notice.setVisibility(View.GONE);
        form.addView(notice, spaced(18));
        if (draft.optBoolean("uncertain")) {
            TextView check = label(text("Vérifiez vos annonces avant de recommencer pour éviter un doublon.", "Check your listings before starting again to avoid a duplicate."), 15, false);
            form.addView(check, spaced(12));
            TextView profile = wide(text("Vérifier mon profil", "Check my profile"), SEA, false);
            profile.setOnClickListener(v -> host.openTab("profile"));
            form.addView(profile, spaced(10));
        } else {
            // Green like the website's publish button (post-form.css).
            TextView publish = wide(publishing ? text("Publication…", "Publishing…") : text("Publier maintenant", "Publish now"), GREEN, true);
            publish.setEnabled(!publishing && !addingPhotos);
            publish.setAlpha(publishing || addingPhotos ? 0.6f : 1f);
            publish.setOnClickListener(v -> publish(form));
            form.addView(publish, spaced(14));
        }
        TextView discard = label(text("Effacer le brouillon", "Discard draft"), 16, false);
        discard.setTextColor(RED);
        discard.setGravity(Gravity.CENTER);
        discard.setMinHeight(dp(48));
        discard.setOnClickListener(v -> { if (!publishing) confirm(text("Effacer le brouillon et ses photos ?", "Discard this draft and its photos?"),
            text("Effacer le brouillon", "Discard draft"), () -> { discardDraft(); redrawForm(form); }); });
        form.addView(discard, spaced(6));
        TextView kept = label(text("Brouillon enregistré sur cet appareil", "Draft saved on this device"), 13, false);
        kept.setTextColor(MUTED);
        kept.setGravity(Gravity.CENTER);
        form.addView(kept);
    }

    private void photoRow(LinearLayout form, LinearLayout box, int index) {
        rowDivider(box);
        LinearLayout row = new LinearLayout(getContext());
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(14), dp(8), dp(6), dp(8));
        ImageView thumb = new ImageView(getContext());
        thumb.setScaleType(ImageView.ScaleType.CENTER_CROP);
        thumb.setBackground(shape(Color.rgb(233, 238, 233), 8));
        thumb.setClipToOutline(true);
        thumb.setContentDescription(text("Photo", "Photo") + " " + (index + 1));
        String data = photos.get(index);
        io.execute(() -> {
            try {
                byte[] bytes = Base64.decode(data, Base64.DEFAULT);
                BitmapFactory.Options o = new BitmapFactory.Options();
                o.inSampleSize = 8;
                Bitmap small = BitmapFactory.decodeByteArray(bytes, 0, bytes.length, o);
                post(() -> thumb.setImageBitmap(small));
            } catch (Exception ignored) { /* the grey box stays */ }
        });
        row.addView(thumb, new LinearLayout.LayoutParams(dp(64), dp(64)));
        TextView name = label(index == 0 ? text("Principale", "Cover") : String.valueOf(index + 1), 16, false);
        name.setPadding(dp(12), 0, 0, 0);
        row.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
        TextView up = label("↑", 22, true);
        up.setTextColor(index == 0 ? MUTED : SEA);
        up.setGravity(Gravity.CENTER);
        up.setEnabled(index > 0);
        up.setContentDescription(text("Avancer la photo", "Move photo earlier"));
        up.setOnClickListener(v -> { java.util.Collections.swap(photos, index, index - 1); changed(); redrawForm(form); });
        row.addView(up, new LinearLayout.LayoutParams(dp(48), dp(48)));
        TextView remove = label("✕", 20, true);
        remove.setTextColor(RED);
        remove.setGravity(Gravity.CENTER);
        remove.setContentDescription(text("Retirer la photo", "Remove photo"));
        remove.setOnClickListener(v -> { photos.remove(index); changed(); redrawForm(form); });
        row.addView(remove, new LinearLayout.LayoutParams(dp(48), dp(48)));
        box.addView(row);
    }

    /** Big camera photos are shrunk to 1600 px, turned upright and saved as JPEG, one at a time (memory). */
    private void addPhotos(LinearLayout form, List<Uri> uris) {
        if (uris == null || uris.isEmpty()) return;
        addingPhotos = true;
        redrawForm(form);
        String owner = userId;
        io.execute(() -> {
            List<String> ready = new ArrayList<>();
            boolean failed = false;
            for (Uri uri : uris) {
                String jpeg = jpeg(uri);
                if (jpeg == null) failed = true; else ready.add(jpeg);
            }
            boolean anyFailed = failed;
            post(() -> {
                addingPhotos = false;
                if (!alive || !owner.equals(userId)) return;
                for (String p : ready) if (photos.size() < 8) photos.add(p);
                changed();
                redrawForm(form);
                if (anyFailed) showNotice(text("Photo illisible. Choisissez une autre photo.", "Could not read this photo. Choose another photo."));
            });
        });
    }
    static int sampleFor(int width, int height, int max) {
        int sample = 1;
        while (Math.max(width, height) / (sample * 2) >= max) sample *= 2;
        return sample;
    }
    private String jpeg(Uri uri) {
        try {
            android.content.ContentResolver resolver = getContext().getContentResolver();
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            try (java.io.InputStream in = resolver.openInputStream(uri)) { BitmapFactory.decodeStream(in, null, bounds); }
            if (bounds.outWidth <= 0) return null;
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inSampleSize = sampleFor(bounds.outWidth, bounds.outHeight, 1600);
            Bitmap bitmap;
            try (java.io.InputStream in = resolver.openInputStream(uri)) { bitmap = BitmapFactory.decodeStream(in, null, o); }
            if (bitmap == null) return null;
            int turn = 0;
            try (java.io.InputStream in = resolver.openInputStream(uri)) {
                int orientation = new android.media.ExifInterface(in).getAttributeInt(
                    android.media.ExifInterface.TAG_ORIENTATION, android.media.ExifInterface.ORIENTATION_NORMAL);
                if (orientation == android.media.ExifInterface.ORIENTATION_ROTATE_90) turn = 90;
                else if (orientation == android.media.ExifInterface.ORIENTATION_ROTATE_180) turn = 180;
                else if (orientation == android.media.ExifInterface.ORIENTATION_ROTATE_270) turn = 270;
            } catch (Exception ignored) { /* no EXIF: keep as is */ }
            float scale = Math.min(1f, 1600f / Math.max(bitmap.getWidth(), bitmap.getHeight()));
            android.graphics.Matrix m = new android.graphics.Matrix();
            m.postScale(scale, scale);
            m.postRotate(turn);
            Bitmap upright = Bitmap.createBitmap(bitmap, 0, 0, bitmap.getWidth(), bitmap.getHeight(), m, true);
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            upright.compress(Bitmap.CompressFormat.JPEG, 78, out);
            return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception | OutOfMemoryError e) { return null; }
    }

    private void showNotice(String s) {
        if (notice == null) return;
        notice.setText(s);
        notice.setVisibility(s.isEmpty() ? View.GONE : View.VISIBLE);
    }

    private JSONObject payload() throws JSONException {
        JSONObject p = new JSONObject();
        for (String key : new String[]{"title", "description", "category", "subcategory", "area", "amount", "weeklyRate", "condition", "phone", "year", "km", "color"})
            p.put(key, d(key));
        p.put("currency", d("currency").isEmpty() ? "usd" : d("currency"));
        p.put("fuel", d("fuel").isEmpty() ? "gas" : d("fuel"));
        p.put("transmission", d("transmission").isEmpty() ? "automatic" : d("transmission"));
        p.put("urgent", draft.optBoolean("urgent"));
        JSONArray list = new JSONArray();
        for (String data : photos) list.put(new JSONObject().put("data", data));
        p.put("photos", list);
        return p;
    }

    private void publish(LinearLayout form) {
        if (publishing || draft.optBoolean("uncertain")) return;
        JSONObject ask;
        try { ask = new JSONObject().put("draft", payload()); } catch (JSONException e) { return; }
        publishing = true;
        // A killed app cannot know whether the server saved the post: marked until the answer comes.
        set("uncertain", true);
        writeDraft();
        redrawForm(form);
        call("publish", ask, (data, error, code) -> {
            publishing = false;
            if (data != null) {
                discardDraft();
                publishedNow = true;
                host.published();
                form.removeAllViews();
                publishedView(form);
                return;
            }
            boolean unsure = "UNCERTAIN_WRITE".equals(code) || "AUTH_REQUIRED".equals(code);
            set("uncertain", unsure);
            writeDraft();
            redrawForm(form);
            showNotice(error);
        });
    }

    private void publishedView(LinearLayout form) {
        LinearLayout box = section(form);
        box.setPadding(dp(16), dp(18), dp(16), dp(18));
        TextView done = label("✓  " + text("Annonce publiée", "Listing published"), 20, true);
        done.setTextColor(GREEN);
        box.addView(done);
        TextView mine = wide(text("Voir mes annonces", "View my listings"), SEA, true);
        mine.setOnClickListener(v -> host.openTab("profile"));
        box.addView(mine, spaced(16));
        TextView another = wide(text("Créer une autre annonce", "Create another listing"), SEA, false);
        another.setOnClickListener(v -> { publishedNow = false; form.removeAllViews(); fillForm(form); });
        box.addView(another, spaced(10));
    }

    // ---------------------------------------------------------------- Messages: list

    private LinearLayout inboxList;
    private TextView inboxError;
    private boolean inboxLoading;
    private final Runnable inboxTick = new Runnable() {
        @Override public void run() {
            removeCallbacks(this);
            if (!alive || pages.size() != 1 || inboxList == null) return;
            if (isShown()) loadInbox();
            postDelayed(this, 8000);
        }
    };

    private void showInbox() {
        host.adsFor("inbox");
        LinearLayout p = page("Messages", false, null);
        inboxError = label("", 15, false);
        inboxError.setTextColor(RED);
        inboxError.setPadding(dp(16), dp(10), dp(16), 0);
        inboxError.setVisibility(View.GONE);
        body(p).addView(inboxError);
        ScrollView scroll = new ScrollView(getContext());
        inboxList = new LinearLayout(getContext());
        inboxList.setOrientation(LinearLayout.VERTICAL);
        inboxList.setPadding(0, dp(4), 0, dp(20));
        scroll.addView(inboxList);
        body(p).addView(scroll, new LinearLayout.LayoutParams(-1, -1));
        android.widget.ProgressBar spinner = new android.widget.ProgressBar(getContext());
        inboxList.addView(spinner, new LinearLayout.LayoutParams(-2, dp(64)));
        post(inboxTick);
    }

    private void loadInbox() {
        if (inboxLoading) return;
        inboxLoading = true;
        call("inbox", new JSONObject(), (data, error, code) -> {
            inboxLoading = false;
            if (inboxList == null) return;
            if (data == null) {
                inboxError.setText(error);
                inboxError.setVisibility(View.VISIBLE);
                if (inboxList.getChildCount() == 1 && inboxList.getChildAt(0) instanceof android.widget.ProgressBar) inboxList.removeAllViews();
                return;
            }
            inboxError.setVisibility(View.GONE);
            JSONArray threads = data.optJSONArray("list");
            inboxList.removeAllViews();
            if (threads == null || threads.length() == 0) {
                TextView empty = label(text("Contactez un vendeur depuis une annonce pour commencer une conversation.",
                    "Contact a seller from a listing to start a conversation."), 16, false);
                empty.setPadding(dp(20), dp(24), dp(20), 0);
                inboxList.addView(empty);
                return;
            }
            for (int i = 0; i < threads.length(); i++) inboxList.addView(inboxRow(threads.optJSONObject(i)));
        });
    }

    static String initials(String name) {
        StringBuilder out = new StringBuilder();
        for (String word : name.trim().split("\\s+")) {
            if (word.isEmpty() || out.length() >= 2) continue;
            out.appendCodePoint(word.codePointAt(0));
        }
        return out.length() == 0 ? "?" : out.toString().toUpperCase(java.util.Locale.ROOT);
    }

    /** One conversation: round initials, name + listing + last message, and a red count of unread messages. */
    private View inboxRow(JSONObject t) {
        int unread = t.optInt("unread");
        LinearLayout row = new LinearLayout(getContext());
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(16), dp(10), dp(16), dp(10));
        row.setBackgroundResource(android.R.drawable.list_selector_background);
        TextView circle = label(initials(t.optString("otherName")), 16, true);
        circle.setTextColor(Color.WHITE);
        circle.setGravity(Gravity.CENTER);
        GradientDrawable round = new GradientDrawable();
        round.setShape(GradientDrawable.OVAL);
        round.setColor(SEA);
        circle.setBackground(round);
        circle.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        row.addView(circle, new LinearLayout.LayoutParams(dp(48), dp(48)));
        LinearLayout lines = new LinearLayout(getContext());
        lines.setOrientation(LinearLayout.VERTICAL);
        lines.setPadding(dp(12), 0, dp(8), 0);
        TextView name = label(t.optString("otherName"), 16, true);
        name.setSingleLine(true);
        name.setEllipsize(android.text.TextUtils.TruncateAt.END);
        lines.addView(name);
        TextView title = label(t.optString("title"), 13, true);
        title.setTextColor(SEA);
        title.setSingleLine(true);
        title.setEllipsize(android.text.TextUtils.TruncateAt.END);
        lines.addView(title);
        TextView last = label(t.optString("lastBody"), 15, unread > 0);
        last.setTextColor(unread > 0 ? INK : MUTED);
        last.setSingleLine(true);
        last.setEllipsize(android.text.TextUtils.TruncateAt.END);
        lines.addView(last);
        row.addView(lines, new LinearLayout.LayoutParams(0, -2, 1));
        if (unread > 0) {
            TextView badge = label(unread > 99 ? "99+" : String.valueOf(unread), 12, true);
            badge.setTextColor(Color.WHITE);
            badge.setGravity(Gravity.CENTER);
            badge.setMinWidth(dp(24));
            badge.setPadding(dp(7), 0, dp(7), 0);
            badge.setBackground(shape(Color.rgb(220, 38, 38), 12));
            row.addView(badge, new LinearLayout.LayoutParams(-2, dp(24)));
        }
        row.setContentDescription(t.optString("otherName") + ", " + t.optString("title") + ", " + t.optString("lastBody")
            + (unread > 0 ? ", " + unread + text(" non lus", " unread") : ""));
        row.setOnClickListener(v -> showThread(t));
        return row;
    }

    // ---------------------------------------------------------------- Messages: one conversation

    private JSONObject thread;
    private final List<JSONObject> messages = new ArrayList<>();
    private LinearLayout bubbles;
    private ScrollView bubbleScroll;
    private TextView threadError, olderButton, rewardNote;
    private EditText box;
    private LinearLayout suggestionRow, limitBar;
    private TextView sendButton, refreshButton, videoButton;
    private boolean threadLoadedOnce, threadLoading, sending, uncertain, hasMore, canWatchVideo, watching;
    private final java.util.Map<String, String> drafts = new java.util.HashMap<>();
    private final Runnable threadTick = new Runnable() {
        @Override public void run() {
            removeCallbacks(this);
            if (!alive || thread == null || bubbles == null) return;
            if (isShown()) loadThread(false, false);
            postDelayed(this, 6000);
        }
    };

    private JSONObject threadPayload() throws JSONException {
        JSONObject p = new JSONObject();
        p.put("listingId", thread.isNull("listingId") ? JSONObject.NULL : thread.optString("listingId"));
        p.put("otherId", thread.optString("otherId"));
        return p;
    }

    private void showThread(JSONObject t) {
        host.adsFor("thread");
        removeCallbacks(inboxTick);
        thread = t;
        messages.clear();
        uncertain = false; hasMore = false; canWatchVideo = false; threadLoadedOnce = false;
        TextView menu = label("⋯", 26, true);
        menu.setTextColor(SEA);
        menu.setGravity(Gravity.CENTER);
        menu.setContentDescription(text("Actions de la conversation", "Conversation actions"));
        LinearLayout p = page(t.optString("otherName"), true, menu);
        menu.setOnClickListener(v -> threadMenu());
        LinearLayout b = body(p);
        b.setBackgroundColor(CHAT_PAPER);
        threadError = label("", 15, false);
        threadError.setTextColor(RED);
        threadError.setPadding(dp(16), dp(10), dp(16), dp(4));
        threadError.setVisibility(View.GONE);
        b.addView(threadError);
        bubbleScroll = new ScrollView(getContext());
        bubbles = new LinearLayout(getContext());
        bubbles.setOrientation(LinearLayout.VERTICAL);
        bubbles.setPadding(dp(12), dp(8), dp(12), dp(8));
        bubbleScroll.addView(bubbles);
        b.addView(bubbleScroll, new LinearLayout.LayoutParams(-1, 0, 1));
        olderButton = label(text("Messages plus anciens", "Older messages"), 15, true);
        olderButton.setTextColor(SEA);
        olderButton.setGravity(Gravity.CENTER);
        olderButton.setMinHeight(dp(44));
        olderButton.setOnClickListener(v -> loadThread(true, false));
        android.widget.ProgressBar spinner = new android.widget.ProgressBar(getContext());
        bubbles.addView(spinner, new LinearLayout.LayoutParams(-1, dp(64)));

        LinearLayout composer = new LinearLayout(getContext());
        composer.setOrientation(LinearLayout.VERTICAL);
        composer.setBackgroundColor(Color.WHITE);
        composer.setPadding(dp(12), dp(8), dp(12), dp(10));
        HorizontalScrollView chips = new HorizontalScrollView(getContext());
        chips.setHorizontalScrollBarEnabled(false);
        suggestionRow = new LinearLayout(getContext());
        chips.addView(suggestionRow);
        String[] texts = {text("Bonjour, est-ce toujours disponible ?", "Hi, is this still available?"),
            text("Quel est votre dernier prix ?", "What is your best price?"),
            text("Où peut-on se rencontrer ?", "Where can we meet?"),
            text("Pouvez-vous m'envoyer d'autres photos ?", "Could you send more photos?")};
        for (String s : texts) {
            TextView chip = label(s, 14, true);
            chip.setTextColor(SEA);
            chip.setGravity(Gravity.CENTER);
            chip.setPadding(dp(14), 0, dp(14), 0);
            chip.setBackground(outlined(Color.WHITE, 20, SEA));
            chip.setOnClickListener(v -> { box.setText(s); box.setSelection(s.length()); });
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-2, dp(40));
            cp.setMarginEnd(dp(8));
            suggestionRow.addView(chip, cp);
        }
        suggestionRow.setContentDescription(text("Messages suggérés", "Suggested messages"));
        chips.setVisibility(View.GONE);
        composer.addView(chips, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout line = new LinearLayout(getContext());
        line.setGravity(Gravity.CENTER_VERTICAL);
        box = new EditText(getContext());
        box.setHint(text("Votre message", "Your message"));
        box.setTextSize(16);
        box.setTextColor(INK);
        box.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        box.setMaxLines(5);
        box.setPadding(dp(14), dp(10), dp(14), dp(10));
        box.setBackground(outlined(CHAT_PAPER, 20, Color.argb(40, 19, 42, 46)));
        box.setText(drafts.getOrDefault(t.optString("key"), ""));
        box.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b2, int c) {}
            @Override public void onTextChanged(CharSequence s, int a, int b2, int c) {}
            @Override public void afterTextChanged(Editable s) { drafts.put(t.optString("key"), s.toString()); paintComposer(); }
        });
        line.addView(box, new LinearLayout.LayoutParams(0, -2, 1));
        refreshButton = label(text("Actualiser", "Refresh"), 15, true);
        refreshButton.setTextColor(SEA);
        refreshButton.setPadding(dp(10), 0, dp(4), 0);
        refreshButton.setVisibility(View.GONE);
        refreshButton.setOnClickListener(v -> loadThread(false, true));
        line.addView(refreshButton, new LinearLayout.LayoutParams(-2, dp(48)));
        refreshButton.setGravity(Gravity.CENTER);
        sendButton = label(text("Envoyer", "Send"), 16, true);
        sendButton.setTextColor(Color.WHITE);
        sendButton.setGravity(Gravity.CENTER);
        sendButton.setPadding(dp(16), 0, dp(16), 0);
        sendButton.setBackground(shape(SEA, 22));
        sendButton.setOnClickListener(v -> send());
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-2, dp(44));
        sp.setMarginStart(dp(8));
        line.addView(sendButton, sp);
        composer.addView(line, spaced(6));
        boolean free = session == null || session.optBoolean("freeMessages", true);
        limitBar = new LinearLayout(getContext());
        limitBar.setGravity(Gravity.CENTER_VERTICAL);
        limitBar.setPadding(dp(10), dp(8), dp(10), dp(8));
        limitBar.setBackground(shape(CHAT_PAPER, 14));
        LinearLayout limitText = new LinearLayout(getContext());
        limitText.setOrientation(LinearLayout.VERTICAL);
        TextView freeLine = label(text("Compte gratuit : 5 messages par annonce", "Free account: 5 messages per listing"), 12, false);
        freeLine.setTextColor(MUTED);
        limitText.addView(freeLine);
        rewardNote = label("", 12, true);
        rewardNote.setTextColor(SEA);
        rewardNote.setVisibility(View.GONE);
        limitText.addView(rewardNote);
        limitBar.addView(limitText, new LinearLayout.LayoutParams(0, -2, 1));
        videoButton = label("▶  +5 messages", 14, true);
        videoButton.setGravity(Gravity.CENTER);
        videoButton.setPadding(dp(14), 0, dp(14), 0);
        videoButton.setBackground(shape(GOLD, 20));
        videoButton.setContentDescription(text("Regarder une vidéo pour gagner 5 messages", "Watch a video to earn 5 messages"));
        videoButton.setOnClickListener(v -> watchVideo());
        limitBar.addView(videoButton, new LinearLayout.LayoutParams(-2, dp(40)));
        limitBar.setVisibility(free ? View.VISIBLE : View.GONE);
        composer.addView(limitBar, spaced(8));
        b.addView(composer, new LinearLayout.LayoutParams(-1, -2));
        paintComposer();
        post(threadTick);
    }

    private boolean videoOffered() {
        return !thread.isNull("listingId") && (canWatchVideo || (session != null && session.optBoolean("videoReward")));
    }

    private void paintComposer() {
        if (sendButton == null) return;
        boolean empty = box.getText().toString().trim().isEmpty();
        boolean can = !sending && !uncertain && !empty;
        sendButton.setEnabled(can);
        sendButton.setAlpha(can ? 1f : 0.45f);
        sendButton.setText(sending ? "…" : text("Envoyer", "Send"));
        refreshButton.setVisibility(uncertain ? View.VISIBLE : View.GONE);
        boolean mine = false;
        for (JSONObject m : messages) if (userId.equals(m.optString("senderId"))) { mine = true; break; }
        ((View) suggestionRow.getParent()).setVisibility(threadLoadedOnce && !mine ? View.VISIBLE : View.GONE);
        videoButton.setVisibility(videoOffered() ? View.VISIBLE : View.GONE);
        videoButton.setEnabled(!watching && !sending);
        videoButton.setText(watching ? "…" : "▶  +5 messages");
    }

    private void showThreadError(String s) {
        threadError.setText(s == null ? "" : s);
        threadError.setVisibility(s == null || s.isEmpty() ? View.GONE : View.VISIBLE);
    }

    private void loadThread(boolean older, boolean manual) {
        if (threadLoading || thread == null) return;
        threadLoading = true;
        JSONObject ask;
        try {
            ask = threadPayload();
            if (older && !messages.isEmpty())
                ask.put("before", new JSONObject().put("at", messages.get(0).optString("createdAt")).put("id", messages.get(0).optString("id")));
        } catch (JSONException e) { threadLoading = false; return; }
        JSONObject current = thread;
        call("thread", ask, (data, error, code) -> {
            threadLoading = false;
            if (current != thread || bubbles == null) return;
            threadLoadedOnce = true;
            if (data == null) { showThreadError(error); drawBubbles(false); return; }
            java.util.Map<String, JSONObject> merged = new java.util.LinkedHashMap<>();
            for (JSONObject m : messages) merged.put(m.optString("id"), m);
            JSONArray page = data.optJSONArray("messages");
            if (page != null) for (int i = 0; i < page.length(); i++) merged.put(page.optJSONObject(i).optString("id"), page.optJSONObject(i));
            int before = messages.size();
            messages.clear();
            messages.addAll(merged.values());
            messages.sort((a, b) -> {
                int byTime = a.optString("createdAt").compareTo(b.optString("createdAt"));
                if (byTime != 0) return byTime;
                try { return Long.compare(Long.parseLong(a.optString("id")), Long.parseLong(b.optString("id"))); }
                catch (NumberFormatException e) { return a.optString("id").compareTo(b.optString("id")); }
            });
            if (older || messages.size() <= 50) hasMore = data.optBoolean("hasMore");
            if (uncertain && manual) {
                showThreadError(text("Historique actualisé. Vérifiez si le message a été envoyé avant de réessayer.", "History refreshed. Check whether your message was sent before retrying."));
                uncertain = false;
            } else if (manual) showThreadError("");
            drawBubbles(!older && messages.size() != before);
        });
    }

    /** "2026-11-30T10:03:00Z" -> "10:03" today, "30/11 10:03" otherwise (same as the iPhone). */
    static String time(String raw, String today) {
        String stamp = raw.replace('T', ' ');
        if (stamp.length() < 16) return stamp;
        String day = stamp.substring(0, 10), clock = stamp.substring(11, 16);
        if (day.equals(today)) return clock;
        return day.substring(8, 10) + "/" + day.substring(5, 7) + " " + clock;
    }

    private void drawBubbles(boolean scrollDown) {
        bubbles.removeAllViews();
        if (hasMore) bubbles.addView(olderButton, new LinearLayout.LayoutParams(-1, -2));
        String today = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date());
        for (JSONObject m : messages) bubbles.addView(bubble(m.optString("body"), time(m.optString("createdAt"), today), userId.equals(m.optString("senderId")), false));
        paintComposer();
        if (scrollDown) bubbleScroll.post(() -> bubbleScroll.fullScroll(View.FOCUS_DOWN));
    }

    /** Yours on the right in the brand teal, the other person's on the left in white. */
    private View bubble(String body, String when, boolean mine, boolean pending) {
        LinearLayout row = new LinearLayout(getContext());
        row.setGravity(mine ? Gravity.END : Gravity.START);
        row.setPadding(mine ? dp(48) : 0, dp(3), mine ? 0 : dp(48), dp(3));
        LinearLayout b = new LinearLayout(getContext());
        b.setOrientation(LinearLayout.VERTICAL);
        b.setGravity(mine ? Gravity.END : Gravity.START);
        b.setPadding(dp(14), dp(10), dp(14), dp(10));
        b.setBackground(mine ? shape(SEA, 18) : outlined(Color.WHITE, 18, Color.argb(26, 19, 42, 46)));
        if (!mine) ((GradientDrawable) b.getBackground()).setStroke(dp(1), Color.argb(26, 19, 42, 46));
        TextView words = label(body, 16, false);
        words.setTextColor(mine ? Color.WHITE : INK);
        words.setTextIsSelectable(true);
        b.addView(words);
        TextView stamp = label(when, 11, false);
        stamp.setTextColor(mine ? Color.argb(190, 255, 255, 255) : MUTED);
        b.addView(stamp);
        if (pending) b.setAlpha(0.6f);
        row.addView(b, new LinearLayout.LayoutParams(-2, -2));
        return row;
    }

    private void send() {
        if (sending || uncertain || thread == null) return;
        String body = box.getText().toString().trim();
        if (body.isEmpty()) return;
        if (body.length() > 4000) { showThreadError(text("Maximum 4 000 caractères.", "Maximum 4,000 characters.")); return; }
        JSONObject ask;
        try { ask = threadPayload().put("body", body); } catch (JSONException e) { return; }
        sending = true;
        box.setText("");
        View pending = bubble(body, text("Envoi…", "Sending…"), true, true);
        bubbles.addView(pending);
        bubbleScroll.post(() -> bubbleScroll.fullScroll(View.FOCUS_DOWN));
        paintComposer();
        JSONObject current = thread;
        call("send", ask, (data, error, code) -> {
            sending = false;
            if (current != thread || bubbles == null) return;
            bubbles.removeView(pending);
            if (data != null) {
                boolean known = false;
                for (JSONObject m : messages) if (m.optString("id").equals(data.optString("id"))) known = true;
                if (!known) messages.add(data);
                showThreadError("");
                canWatchVideo = false;
                drawBubbles(true);
                return;
            }
            showThreadError(error);
            // Give the text back so nothing typed is lost.
            if (box.getText().length() == 0) box.setText(body);
            uncertain = "UNCERTAIN_WRITE".equals(code);
            canWatchVideo = "MESSAGE_LIMIT".equals(code);
            paintComposer();
        });
    }

    /** Only on the user's tap: the website shows Google's rewarded video and the server adds 5 messages. */
    private void watchVideo() {
        if (watching || thread == null || thread.isNull("listingId")) return;
        watching = true;
        paintComposer();
        JSONObject ask;
        try { ask = new JSONObject().put("listingId", thread.optString("listingId")); } catch (JSONException e) { return; }
        call("reward", ask, (data, error, code) -> {
            watching = false;
            if (data == null) { showThreadError(error); paintComposer(); return; }
            canWatchVideo = false;
            showThreadError("");
            rewardNote.setText(text("+5 messages ajoutés pour cette annonce", "+5 messages added for this listing"));
            rewardNote.setVisibility(View.VISIBLE);
            paintComposer();
            if (!box.getText().toString().trim().isEmpty()) send();
        });
    }

    private void threadMenu() {
        List<String> items = new ArrayList<>();
        items.add(text("Bloquer ce membre", "Block this member"));
        if (!thread.isNull("listingId")) items.add(text("Signaler l'annonce", "Report listing"));
        new android.app.AlertDialog.Builder(getContext()).setItems(items.toArray(new String[0]), (d, which) -> {
            if (which == 0) confirm(text("Bloquer ce membre ? Vous ne recevrez plus ses messages.", "Block this member? You will no longer receive their messages."),
                text("Bloquer", "Block"), () -> moderate("block"));
            else confirm(text("Signaler cette annonce comme contenu inapproprié ?", "Report this listing as inappropriate content?"),
                text("Signaler", "Report"), () -> moderate("report"));
        }).show();
    }

    private void moderate(String action) {
        JSONObject ask;
        try { ask = threadPayload().put("name", thread.optString("otherName")); } catch (JSONException e) { return; }
        JSONObject current = thread;
        call(action, ask, (data, error, code) -> {
            if (current != thread) return;
            if (data == null) { showThreadError(error); return; }
            if (action.equals("block")) {
                drafts.remove(current.optString("key"));
                thread = null;
                closeTop();
            } else showThreadError(text("Signalement envoyé.", "Report sent."));
        });
    }
}
