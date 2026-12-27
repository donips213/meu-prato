# Meu prato

App Android de alimentação, movimento e jornada pela Estrada Real, feito com Capacitor.

## Baixar

Abra **Releases**, baixe `meu-prato.apk` no celular e permita a instalação.

## Como funciona

- `src/app.html`: a página do app, igual à versão web.
- `src/shim.js`: guarda os dados no celular.
- `src/nativo.js`: relógio (Health Connect), lembretes e botão voltar.
- `servidor/`: servidor de IA (Groq e Gemini) para a Cloudflare. O endereço dele vai em `src/servidor.txt`.
- `build.py`: junta tudo em `www/`.
- `.github/workflows/apk.yml`: gera o APK a cada envio para `main`.

O arquivo `android/app/teste.keystore` é uma chave de teste, com senha pública. Serve para instalar atualizações por cima da versão anterior. Para a Play Store, crie outra e não a envie para o repositório.

Nenhum dado pessoal fica neste repositório.

## Fontes de alimentos

- Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada, NEPA/UNICAMP, 2011. Formato digital a partir de [marcelosanto/tabela_taco](https://github.com/marcelosanto/tabela_taco) (MIT).
- Produtos por código de barras: [Open Food Facts](https://world.openfoodfacts.org), sob a licença ODbL.
