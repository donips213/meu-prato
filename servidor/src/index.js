// Servidor de IA do Meu prato: guarda as chaves, tenta a Groq e, se o limite acabar, o Gemini.
import { DurableObject } from "cloudflare:workers";

const GUARDA = `Você responde dentro do Meu prato, um app brasileiro de alimentação, movimento e hábitos para adultos. Ajude só com esses assuntos e com conversa leve; recuse o resto com gentileza. Nunca sugira jejum, pular refeição, compensar excesso, laxante, remédio, chá ou suplemento para emagrecer, nem comer abaixo do mínimo informado. Sintoma, doença ou remédio: indique um profissional de saúde. Sofrimento com comida ou corpo, compulsão, vômito ou autolesão: deixe números e dicas de lado, acolha e indique ajuda (CVV 188, emergência 192). Português do Brasil.`;
const FERRAMENTAS = new Set(["trocar_refeicao", "criar_refeicao"]);
const cab = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-aparelho", "access-control-allow-methods": "POST,OPTIONS", "cache-control": "no-store" };
const resp = (o, s = 200) => Response.json(o, { status: s, headers: cab });

// contador diário, sem guardar IP nem conversa
export class Conta extends DurableObject {
  async soma(dia, itens) {
    const s = this.ctx.storage;
    if ((await s.get("dia")) !== dia) { await s.deleteAll(); await s.put("dia", dia); }
    const v = await Promise.all(itens.map(([k]) => s.get("n:" + k)));
    if (itens.some(([, max], i) => (v[i] || 0) >= max)) return false;
    await Promise.all(itens.map(([k], i) => s.put("n:" + k, (v[i] || 0) + 1)));
    return true;
  }
}

const resumo = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("");
const lista = (t, d) => (t || d).split(",").map(x => x.trim()).filter(Boolean);
const limpa = t => String(t || "").replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim();

function mensagens(l) {
  if (!Array.isArray(l) || !l.length || l.length > 20) return null;
  const r = l.map(m => ({ role: m?.role === "assistant" ? "assistant" : "user", content: String(m?.content ?? "").slice(0, 16000) }));
  return r.reduce((a, m) => a + m.content.length, 0) > 30000 ? null : r;
}

async function groq(env, modelo, msgs, img, json, tools) {
  const m = [{ role: "system", content: GUARDA }, ...msgs];
  if (img) m[m.length - 1] = { role: "user", content: [{ type: "text", text: msgs.at(-1).content }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + img } }] };
  const corpo = { model: modelo, messages: m, temperature: 0.4, max_completion_tokens: 1500 };
  corpo.reasoning_effort = modelo.includes("gpt-oss") ? "low" : "none";
  if (json && !img) corpo.response_format = { type: "json_object" };
  if (tools) corpo.tools = tools;
  const r = await fetch((env.GROQ_URL || "https://api.groq.com/openai/v1") + "/chat/completions", { method: "POST", headers: { authorization: "Bearer " + env.GROQ_API_KEY, "content-type": "application/json" }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw Object.assign(new Error("groq " + r.status), { status: r.status });
  const x = (await r.json()).choices?.[0]?.message, texto = limpa(x?.content);
  const chamadas = (x?.tool_calls || []).map(c => { try { return { nome: c.function.name, args: JSON.parse(c.function.arguments) }; } catch { return null; } }).filter(c => c && FERRAMENTAS.has(c.nome)).slice(0, 7);
  if (!texto && !chamadas.length) throw new Error("groq vazio");
  return { texto, chamadas };
}

async function gemini(env, modelo, msgs, img, json) {
  const contents = msgs.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  if (img) contents.at(-1).parts.push({ inlineData: { mimeType: "image/jpeg", data: img } });
  const r = await fetch(`${env.GEMINI_URL || "https://generativelanguage.googleapis.com/v1beta"}/models/${modelo}:generateContent`, { method: "POST", headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: GUARDA }] }, contents, generationConfig: { maxOutputTokens: 3000, ...(json ? { responseMimeType: "application/json" } : {}) } }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw Object.assign(new Error("gemini " + r.status), { status: r.status });
  const texto = limpa((await r.json()).candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || "").join(""));
  if (!texto) throw new Error("gemini vazio");
  return { texto, chamadas: [] };
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: cab });
    if (req.method === "GET") return resp({ app: "Meu prato", groq: !!env.GROQ_API_KEY, gemini: !!env.GEMINI_API_KEY });
    if (req.method !== "POST" || new URL(req.url).pathname !== "/ia") return resp({ erro: "nao_existe" }, 404);
    const bruto = await req.text();
    if (bruto.length > 2_500_000) return resp({ erro: "grande" }, 413);
    let b; try { b = JSON.parse(bruto); } catch { return resp({ erro: "invalido" }, 400); }
    // pub: o que pode ir ao Gemini gratuito, que usa o conteúdo para melhorar produtos do Google
    const msgs = mensagens(b?.msgs), pub = b?.pub === true ? msgs : mensagens(b?.pub);
    const img = typeof b?.img === "string" && /^[A-Za-z0-9+/=]+$/.test(b.img) ? b.img : null;
    if (!msgs || (b?.img && !img)) return resp({ erro: "invalido" }, 400);
    const tools = Array.isArray(b.tools) ? b.tools.filter(t => FERRAMENTAS.has(t?.function?.name)).slice(0, 2) : null;

    const dia = new Date().toISOString().slice(0, 10), ip = req.headers.get("cf-connecting-ip") || "local", ap = String(req.headers.get("x-aparelho") || "").slice(0, 40);
    const conta = env.CONTA.get(env.CONTA.idFromName("geral"));
    const pode = await conta.soma(dia, [["a" + await resumo(dia + ap + ip), +(env.POR_PESSOA || 20)], ["i" + await resumo(dia + ip), +(env.POR_REDE || 60)], ["total", +(env.POR_DIA || 1000)]]);
    if (!pode) return resp({ erro: "limite_pessoa" }, 429);

    const tent = [];
    if (env.GROQ_API_KEY) for (const m of img ? lista(env.GROQ_FOTO, "qwen/qwen3.8-27b") : lista(env.GROQ_TEXTO, "openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b")) tent.push(["groq", () => groq(env, m, msgs, img, !!b.json, tools?.length ? tools : null)]);
    if (env.GEMINI_API_KEY && pub) for (const m of lista(env.GEMINI_MODELOS, "gemini-3.5-flash,gemini-3.1-flash-lite")) tent.push(["gemini", () => gemini(env, m, pub, img, !!b.json)]);
    if (!tent.length) return resp({ erro: "sem_chave" }, 503);
    let limite = false;
    for (const [quem, f] of tent) {
      try { return resp({ ...(await f()), por: quem }); }
      catch (e) { limite ||= e.status === 429; console.log(quem, e.message); }
    }
    return resp({ erro: limite ? "limite_dia" : "falhou" }, limite ? 429 : 502);
  }
};
