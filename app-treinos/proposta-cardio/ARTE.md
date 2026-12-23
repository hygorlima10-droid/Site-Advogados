# Arte do cardio

Prévia: `arte.png`. App com a arte dentro (telas ainda não montadas): `app/`. Fontes: `src/`.

## Símbolo: cronômetro de aço
Uma esfera de aço corre por uma canaleta escura e deixa esmalte verde atrás dela. Volta inteira = meta da semana.
Ideias comparadas: (1) volante de bicicleta ergométrica, que de longe parece mais uma anilha; (2) cronômetro, escolhido porque mede minutos, se reconhece a 110 px e tem um mostrador livre para o tempo.
Fotografado na mesma cena da barra: mesmas luzes, câmera e aço.

Copiar para o app: `cardio3d.js`, `img/cardio/` e o bloco final de `app.css` (`.cw`), mais `<script src="cardio3d.js">` depois de `medal3d.js`.

    Watch.html(p, rótulo, htmlDoCentro)   // p de 0 a 1; largura pela variável CSS --w (110px, 300px...)
    Watch.to(el, p)                       // a esfera anda até p; ao fechar 100%, um reflexo percorre o anel. Promise.
    Watch.set(el, p)                      // sem animação, para o tique de cada segundo
    Watch.press(el)                       // clique da coroa: começar, pausar, encerrar

- `el` é o `.cw`. Elementos novos são montados sozinhos. Para animar, desenhe com o valor antigo e chame `to` com o novo.
- Centro útil para texto: 41% da largura (123 px em 300). "18:24" coube em 52 px; "1:05:00" pede cerca de 36 px.
- Com "reduzir movimento", vai direto ao valor final.
- Pesos: `p.webp` 60 kB (até 400 px reais), `g.webp` 186 kB (acima disso; a tela de 300 px usa este). Só baixa o que a tela usa.
- `estados/cardio-{0,25,50,75,100}.webp`: imagens prontas com fundo transparente, para uso avulso. O app não precisa delas.

## Medalhas
| id | nome | metal, esmalte |
|---|---|---|
| `cardio1` | Primeiro cardio | bronze, azul-petróleo |
| `lap1` | Primeira volta | prata, azul-petróleo |
| `both` | Semana completa | ouro, azul-petróleo |
| `m1000` | 1.000 minutos | ouro, grafite |

- Em `art.js`: lista nova `Art.CARDIO_MEDALS`, separada de `Art.MEDALS`, para o "x de 9" não mudar. `Art.BY_ID` conhece as 13. Os emblemas estão em `emblem()`.
- Em `medal3d.js`: só entrou a cor `teal` em `ENAMEL`.
- Grade: `img/med/g-<id>.webp` e `b-<id>.webp`, cerca de 19 kB cada (155 kB as oito).
- `Art.coin` e `Art.coin3d` funcionam com os ids novos.
- Falta em quem montar as telas: a regra de conquista e o progresso. `views.js` lê `status(S).progress[id]` e `E.MEDAL_RANK`, que ainda não conhecem estes ids.

## Refazer
`cronometro.py out/hd 960 128 C,B,N,Fn,En` (Blender), `medalhas.js tudo`, `empacotar.py`, `folha.js`.
