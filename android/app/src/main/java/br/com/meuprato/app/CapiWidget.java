package br.com.meuprato.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.widget.RemoteViews;
import java.io.File;
import org.json.JSONArray;
import org.json.JSONObject;

/** Mostra o quadro que vale agora. Os próximos já vêm calculados pelo app. */
public class CapiWidget extends AppWidgetProvider {

    private static final int[] BARRAS = { R.id.w_b0, R.id.w_b1, R.id.w_b2, R.id.w_b3 };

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
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(
            R.id.w_tudo,
            PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)
        );
        try {
            JSONArray q = new JSONArray(c.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("dados", "[]"));
            JSONObject atual = null;
            for (int k = 0; k < q.length(); k++) {
                JSONObject o = q.getJSONObject(k);
                if (atual == null || o.getLong("t") <= System.currentTimeMillis()) atual = o;
            }
            if (atual != null) {
                v.setTextViewText(R.id.w_nome, atual.getString("nome"));
                v.setTextViewText(R.id.w_est, atual.getString("est"));
                JSONArray b = atual.getJSONArray("b");
                for (int k = 0; k < BARRAS.length; k++) v.setProgressBar(BARRAS[k], 100, b.getInt(k), false);
                Bitmap img = BitmapFactory.decodeFile(new File(c.getFilesDir(), "capi" + atual.getInt("i") + ".png").getPath());
                if (img != null) v.setImageViewBitmap(R.id.w_img, img);
            }
        } catch (Exception e) {
            v.setTextViewText(R.id.w_est, c.getString(R.string.widget_abrir));
        }
        m.updateAppWidget(ids, v);
    }
}
