# Lausanne reconstructions — images d'archive

Site mobile : on tourne une molette pour faire défiler les 101 photos du projet « 100 jours » (ordre aléatoire, musique de fond, clic à chaque photo).

Projet ēracom — Enzo Sollazzi, 2026.

## Mettre en ligne avec GitHub Pages

1. Crée un dépôt sur GitHub et envoie tout le contenu de ce dossier.
2. Va dans **Settings → Pages**.
3. Source : **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
4. Après 1–2 minutes, le site est en ligne à l'adresse affichée.

## Structure

```
index.html        la page
css/style.css     la mise en page
js/script.js      la molette, les sons, l'ordre aléatoire
audio/            musique de fond + clic de la molette
img/              les 101 photos (réduites à 900 px)
logo.svg          logo
```

## Réglages (en haut de `js/script.js`)

- `STEP` : degrés à tourner pour 1 photo (plus grand = plus lent)
- `RES` : résistance (1 = aucune)
- `BOOST` : accélération quand on tourne vite
- `FRICTION` : durée de l'élan après avoir lâché
