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

/** Recebe do app as cenas já desenhadas e atualiza o widget. */
@CapacitorPlugin(name = "WidgetCapi")
public class WidgetPlugin extends Plugin {

    private static final String NOME = "wg_[a-z0-9]+\\.png";

    private File[] cenas() {
        File[] l = getContext().getFilesDir().listFiles((d, n) -> n.matches(NOME));
        return l == null ? new File[0] : l;
    }

    @PluginMethod
    public void tem(PluginCall call) {
        JSArray l = new JSArray();
        for (File f : cenas()) if (f.length() > 0) l.put(f.getName());
        JSObject r = new JSObject();
        r.put("nomes", l);
        call.resolve(r);
    }

    @PluginMethod
    public void guardar(PluginCall call) {
        String nome = call.getString("nome", ""), img = call.getString("img", "");
        if (!nome.matches(NOME) || img.isEmpty()) {
            call.reject("Imagem inválida");
            return;
        }
        File pasta = getContext().getFilesDir(), tmp = new File(pasta, nome + ".tmp");
        try {
            try (FileOutputStream o = new FileOutputStream(tmp)) {
                o.write(Base64.decode(img, Base64.DEFAULT));
            }
            if (!tmp.renameTo(new File(pasta, nome))) throw new java.io.IOException("renomear");
            call.resolve();
        } catch (Exception e) {
            tmp.delete();
            call.reject("Não consegui guardar a imagem", e);
        }
    }

    @PluginMethod
    public void salvar(PluginCall call) {
        try {
            Context c = getContext();
            String quadros = call.getArray("quadros", new JSArray()).toString();
            c.getSharedPreferences("widget", Context.MODE_PRIVATE).edit().putString("cenas", quadros).remove("dados").apply();
            CapiWidget.atualizaTodos(c);
            if (call.getBoolean("limpa", false)) {
                for (File f : cenas()) if (!quadros.contains(f.getName())) f.delete();
                for (int i = 0; i < 16; i++) new File(c.getFilesDir(), "humor" + i + ".png").delete();
            }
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
