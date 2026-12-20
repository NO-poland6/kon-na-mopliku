# Koń na mopliku

Retro gra arcade w przeglądarce: koń w zielonych ogrodniczkach jedzie na mopliku z podkaszarką na plecach polną drogą, w pseudo-3D widzianej zza pleców — jak w starych grach samochodowych.

**Zagraj: https://no-poland6.github.io/kon-na-mopliku/**

Działa na komputerze i na telefonie. Nie trzeba niczego instalować.

## O co chodzi

- **1 minuta rajdu** polną drogą: omijaj przeszkody (kałuże, pnie, kamienie), zbieraj paliwo i bonusy, koś kępy chwastów.
- **Przesiadka** — w połowie rajdu koń przeskakuje na złoty moplik (Złoty Moplik Agro-GT), który jest szybszy i daje więcej punktów.
- **Haszczowisko** — po minucie koń zsiada, odpala podkaszarkę i ma **30 sekund**, żeby wykosić jak największą część zarośniętego pola. Bonusy za 60%, 80% i 100%.
- Ranking **Top 10** zapisuje się lokalnie w przeglądarce.

## Sterowanie

| Akcja | Komputer | Telefon |
|---|---|---|
| Skręt | ← → lub A / D | przyciski ◀ ▶ |
| Gaz / hamulec | ↑ / ↓ lub W / S | GAZ / HAM. |
| Skok | spacja | SKOK |
| Kosa (haszczowisko) | Shift, K lub X | KOSA |
| Pauza | P | — |
| Ruch po polu (haszczowisko) | WASD / strzałki lub przeciąganie | przyciski lub przeciąganie palcem |

## Osadzanie w iframe

```html
<iframe src="https://no-poland6.github.io/kon-na-mopliku/?embed=1" width="640" height="900" style="border:0" allow="autoplay"></iframe>
```

Parametr `?embed=1` ukrywa nagłówek strony i zostawia samą grę.

## Uruchomienie lokalnie

```bash
npm install
npm run build        # esbuild -> game.js
python3 -m http.server 8000
```

Potem otwórz http://localhost:8000.

## Struktura

- `index.html` — responsywna strona z grą,
- `game.js` — gotowy bundle (React + kod gry),
- `assets/` — sprite'y PNG z przezroczystym tłem, favicon, obrazek OG,
- `src/` — źródła (`kon_na_mopliku.canvas.tsx` to gra, `kit.tsx` to lekkie komponenty UI).

Gra powstała pierwotnie jako strona Canvas w Grok Bot, a tutaj jest jej samodzielna wersja.
