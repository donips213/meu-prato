package br.com.meuprato.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.io.File;
import org.json.JSONArray;
import org.json.JSONObject;

/** Mostra a cena que vale agora. As próximas já vêm desenhadas pelo app. */
public class CapiWidget extends AppWidgetProvider {

    private static final int[] QUADROS = { R.id.w_img0, R.id.w_img1 };

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        desenha(c, m, ids);
    }

    static void atualizaTodos(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        desenha(c, m, m.getAppWidgetIds(new ComponentName(c, CapiWidget.class)));
    }

    private static void desenha(Context c, AppWidgetManager m, int[] ids) {
        if (ids == null || ids.length == 0) return;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_capi);
        boolean registrar = false;
        try {
            JSONArray q = new JSONArray(c.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("cenas", "[]"));
            JSONObject atual = null;
            for (int k = 0; k < q.length(); k++) {
                JSONObject o = q.getJSONObject(k);
                if (atual == null || o.getLong("t") <= System.currentTimeMillis()) atual = o;
            }
            if (atual != null) {
                JSONArray f = atual.getJSONArray("f");
                boolean tem = false;
                for (int k = 0; k < QUADROS.length; k++) {
                    Bitmap img = BitmapFactory.decodeFile(new File(c.getFilesDir(), new File(f.getString(k)).getName()).getPath());
                    if (img == null) continue;
                    tem = true;
                    v.setImageViewBitmap(QUADROS[k], img);
                    v.setContentDescription(QUADROS[k], atual.getString("nome"));
                }
                v.setViewVisibility(R.id.w_vazio, tem ? View.GONE : View.VISIBLE);
                registrar = "add".equals(atual.optString("ir"));
            }
        } catch (Exception e) {
            v.setViewVisibility(R.id.w_vazio, View.VISIBLE);
        }
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (registrar) i.setAction(Intent.ACTION_VIEW).setData(Uri.parse("capifit://add"));
        v.setOnClickPendingIntent(
            R.id.w_tudo,
            PendingIntent.getActivity(c, registrar ? 1 : 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)
        );
        m.updateAppWidget(ids, v);
    }
}
