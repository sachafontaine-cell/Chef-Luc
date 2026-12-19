# Chef Luc

Phone-first cooking helper for the Fontaine kitchen (Pixel 7, Chrome). Installable, works offline.
Cooking a recipe needs no AI and no network.

**Open it:** https://sachafontaine-cell.github.io/Chef-Luc/ then Chrome ⋮ → *Installer l'application*.

## What is in
- **Recettes**: 177 cards, search by title or ingredient, protein chips, sort (default: not cooked lately), tonight's dinner on top.
- **Cuisiner**: tools, mise en place to check off, steps that collapse when done, timers from the times
  written in a step, screen kept on, portions (adults, kids by age, lunches; light 0.8×, generous 1.2×).
  Closing the app loses nothing. No AI needed to cook.
- **Chef Luc (Gemini, optional)**: ⇄ on a mise line ("Il me manque…") and *Demander à Luc*. A proposed change can be
  used **Juste ce soir**, saved to the recipe (new version, undo on the recipe page) or turned into a rule
  (both confirmed first).
- **Épicerie**: the coming dinners from the Fontaine Control Center, extra recipes, batch-prep ideas (one AI call),
  the merged list by store (pantry left out), sent to Cozi in one tap, or copied / shared. Dinners already sent from
  either app are marked and need a confirmation to resend.
- **Réglages**: rules, Gemini key, family (birthdays), tools, pantry, store order, backup.
- **New recipes**: Recettes → **+**. Paste a recipe or photograph it; Luc writes the card with your rules; after a check it becomes
  a new card (Google Doc) in Drive ("Recipes AI-ready / Chef Luc recipe cards"), and a main dish joins the Control Center's Recettes sheet.

## Where to change what
| Thing | Change it in |
|---|---|
| Recipes | The recipe's card: one Google Doc per recipe in Drive ("Recipes AI-ready / Chef Luc recipe cards"), laid out as the 4×6 card (front: tools and mise en place, back: steps). Edit it by hand, ask Claude, or use Chef Luc; print it from Google Docs. **Fiche 4×6** on a recipe page opens it. The family script (v1.9.0+) reads the cards; the built-in copy (`src/data/recipes.json`, `BUNDLED_VERSION`, photos in `public/thumbs/`) only matters for a first install offline |
| Dinners of the week | Fontaine Control Center → Repas |
| Portions for one cooking session | The Portions sheet (recipe page or Cook mode) |
| Rules, family, tools, pantry, stores, Gemini key | Réglages |
| A recipe's saved changes | "Garder dans la recette" rewrites that recipe's card (its Google Doc); the Doc's version history keeps the old text |
| Dish tags, menu, who cooks | Fontaine Control Center (Recettes sheet, Repas) |

The Gemini key and everything typed in Réglages stay on the phone (backup file: Réglages → Sauvegarde, without the key).

No family data lives in this public repository.

## Develop
`npm install`, `npm run dev`, `npm test`, `npm run build`. Every push to `main` tests, builds and publishes to GitHub Pages.
