package br.com.meuprato.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

/** Recebe do app os quadros já prontos (imagem, texto e barras) e atualiza o widget. */
@CapacitorPlugin(name = "WidgetCapi")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void salvar(PluginCall call) {
        try {
            Context c = getContext();
            JSArray imgs = call.getArray("imgs", new JSArray());
            for (int i = 0; i < imgs.length() && i < 16; i++) {
                byte[] b = Base64.decode(imgs.getString(i), Base64.DEFAULT);
                try (FileOutputStream o = new FileOutputStream(new File(c.getFilesDir(), "humor" + i + ".png"))) {
                    o.write(b);
                }
            }
            c.getSharedPreferences("widget", Context.MODE_PRIVATE)
                .edit()
                .putString("dados", call.getArray("quadros", new JSArray()).toString())
                .apply();
            CapiWidget.atualizaTodos(c);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não consegui atualizar o widget", e);
        }
    }

    @PluginMethod
    public void fixar(PluginCall call) {
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        boolean ok = m.isRequestPinAppWidgetSupported()
            && m.requestPinAppWidget(new ComponentName(getContext(), CapiWidget.class), null, null);
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }
}
