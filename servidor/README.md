# Servidor de IA do Meu prato

Guarda as chaves fora do app. Tenta a Groq e, se o limite do dia acabar, usa o Gemini.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/donips213/meu-prato/tree/main/servidor)

As chaves entram só nos campos secretos da Cloudflare. Nunca as coloque neste repositório nem no app.

- O Gemini gratuito recebe só o que não tem perfil, peso, registros nem print de saúde.
- Limites: 20 pedidos por pessoa ao dia e 60 por rede. Mude com as variáveis `POR_PESSOA`, `POR_REDE` e `POR_DIA`.
- Modelos: `GROQ_TEXTO`, `GROQ_FOTO` e `GEMINI_MODELOS`, separados por vírgula.
