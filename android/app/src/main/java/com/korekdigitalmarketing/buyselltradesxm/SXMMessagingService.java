package com.korekdigitalmarketing.buyselltradesxm;

import android.app.PendingIntent;
import android.content.Intent;
import android.graphics.BitmapFactory;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/**
 * Notifications with the Buy Sell Trade SXM logo. Firebase draws "notification" messages itself, with only the
 * one-colour small icon; send-push therefore sends this build (endpoint "fcm2:") data-only messages marked
 * sxm=1, and this service draws them with the full-colour logo as the large icon. A tap opens the same page as
 * before: the extras reach the push plugin's tap event (google.message_id + url).
 */
public class SXMMessagingService extends com.capacitorjs.plugins.pushnotifications.MessagingService {
    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        super.onMessageReceived(message); // the page still hears about it (pushNotificationReceived)
        Map<String, String> data = message.getData();
        if (!"1".equals(data.get("sxm")) || message.getNotification() != null) return;
        String title = data.get("title"), body = data.get("body"), url = data.get("url"), tag = data.get("tag");
        if (title == null || title.isEmpty()) title = "Buy Sell Trade SXM";
        if (tag == null) tag = "sxm";

        Intent open = new Intent(this, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.putExtra("google.message_id", message.getMessageId() != null ? message.getMessageId() : String.valueOf(System.currentTimeMillis()));
        if (url != null) open.putExtra("url", url);
        PendingIntent tap = PendingIntent.getActivity(this, tag.hashCode(), open,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        NotificationCompat.Builder notification = new NotificationCompat.Builder(this, "messages")
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setColor(getResources().getColor(R.color.notification_accent, getTheme()))
            .setLargeIcon(BitmapFactory.decodeResource(getResources(), R.drawable.notification_logo))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            // The text says only "new message from ...": safe to show on a locked screen.
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(tap);
        // Unread count from send-push: the number on the app icon on launchers that show one (Samsung); others show a dot.
        try { notification.setNumber(Integer.parseInt(data.get("badge"))); } catch (NumberFormatException ignored) {}
        try {
            NotificationManagerCompat.from(this).notify(tag, 0, notification.build());
        } catch (SecurityException ignored) {
            // Notifications switched off for the app: nothing to show.
        }
    }
}
