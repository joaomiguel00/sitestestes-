# São Luís em polígonos (nome provisório)

Fábrica de Reels lowpoly sobre São Luís do Maranhão. Cenas 3D feitas por código (Three.js, flat shading), renderizadas em modo headless (Chromium + SwiftShader) e encodadas com ffmpeg. 1080x1920, 30 fps, H.264 yuv420p.

## Estrutura

| Pasta | O que tem |
|---|---|
| `cenas/lib/` | Biblioteca lowpoly: `core.js` (paleta, luz, câmera), `elementos.js` (casarão, rua de pedra, mar, barco, lua, sol, Terra, palmeira, ônibus, poste, régua de maré, estrelas, nuvens), `ceus.js` (dia, entardecer, noite, espaço) |
| `cenas/composicoes/` | Cenas prontas que combinam os elementos: `rua-centro`, `porto-regua`, `espaco-alinhamento`, `golfao`, `skyline-fim` |
| `cenas/player.html` | Página que desenha um quadro (cena + legenda palavra a palavra + transição) |
| `videos/<slug>/` | `video.json` (cenas e texto), `roteiro.md`, `legendas.srt`, `tempos.json`, `capa.json` e a pasta `saida/` |
| `capas/` | Modelo de capa/carrossel e as peças geradas |
| `scripts/` | `gerar-tempos.mjs`, `teste-quadros.mjs`, `render.mjs`, `junta_audio.py`, `capa.mjs` |
| `vendor/` | Three.js 0.160 local (o render não depende de internet) |

## Criar um vídeo novo

1. Crie `videos/<slug>/video.json` (copie o do piloto). Cada cena tem `composicao` (nome em `cenas/composicoes`), `params`, `texto` e `fontes`. Palavras entre `*asteriscos*` aparecem em destaque na legenda.
2. Se faltar uma cena, crie `cenas/composicoes/<nome>.js` exportando `montar(ctx, params)`, que devolve `{ atualizar(t, p) }`. Combine os elementos da biblioteca; só crie elemento novo em `cenas/lib/elementos.js` se for reaproveitável.
3. `node scripts/gerar-tempos.mjs <slug>` gera `tempos.json`, `roteiro.md` e `legendas.srt` (2,5 palavras por segundo).
4. `node scripts/teste-quadros.mjs <slug> 0:1.5 2:4` gera quadros de teste em `videos/<slug>/testes/` (cena:segundo). Confira corte e sobreposição antes de renderizar tudo.
5. `node scripts/render.mjs <slug>` renderiza um mp4 por cena e junta tudo em `saida/<slug>_sem-audio.mp4`. Para refazer só algumas cenas: `--cenas 1,3`.
6. Grave a narração e rode `python3 scripts/junta_audio.py <slug> minha-voz.wav`. Gera `saida/<slug>_final.mp4`.
7. Escreva `videos/<slug>/capa.json` e rode `node scripts/capa.mjs <slug>` para a capa de Reels e o primeiro post do carrossel.

## Regras de conteúdo

Todo fato do roteiro precisa de fonte em `video.json` (campo `fontes`) e a situação de cada fonte (lida inteira, só o resumo da busca, não confirmada) vai para o `roteiro.md`. O que for aproximação entra em `aproximacoes`.

## Margens do Instagram

Legenda a 470 px da borda inferior e selo da série a 250 px do topo, longe dos cantos. A capa mantém o conteúdo principal dentro do recorte central de 1080x1350 (grade do perfil).

## Ainda não existe na biblioteca

Boi do bumba meu boi, tambor de crioula, reggae, comida (cuxá, torta de camarão, guaraná Jesus). Entram quando um vídeo precisar deles.
