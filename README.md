# Ivoire Golf Club: proposition de site

Site vitrine statique (HTML, CSS et JS). Il n'y a rien à installer ni à compiler.

## Ouvrir le site
- **Option 1 :** double-cliquer sur `index.html`. Tout fonctionne hors-ligne, polices comprises.
- **Option 2 (recommandée pour la présentation) :** double-cliquer sur `Lancer-le-site.bat`, qui ouvre http://localhost:8080.
- **Mise en ligne :** déposer le dossier tel quel sur n'importe quel hébergeur statique (Hostinger, Netlify, Vercel, OVH…).

Seul le plan Google Maps nécessite une connexion internet. Les polices (Plus Jakarta Sans pour les textes et titres en gras, Noto Serif Display en italique pour les mots d'accent) sont intégrées dans `assets/css/fonts.css`.

## Design
- Palette : blanc, ivoire et vert du logo (`#1e5b3a`, forêt `#0e2b1c`).
- Hero : arche de 16 photos du club qui tourne en continu (accélère au défilement, ralentit au survol, se fait tourner à la souris ou au doigt). Au chargement, les photos se déploient en éventail. Chaque photo mène à la section correspondante. Sur mobile, une couronne de 12 photos au-dessus du texte.
- Le rayon de l'arche est calculé selon l'écran pour qu'aucune photo ne recouvre le texte.
- Barre de navigation flottante (pastille qui suit le survol, numéro de téléphone, masquée en descendant et réaffichée en remontant), bouton « Appeler » sur mobile.

## Structure
- `index.html` : toutes les sections de la page d'accueil
- `assets/css/fonts.css` : polices auto-hébergées
- `assets/css/style.css` : design et responsive (points de rupture à 1100, 900 et 560 px)
- `assets/js/main.js` : GSAP, ScrollTrigger, SplitText et Lenis (préloader, arche du hero, navigation, scroll horizontal, cartes empilées, frise animée, galeries glissables, formulaire)
- `assets/img/arc/` : vignettes carrées (420 px) des photos de l'arche
- `assets/vendor/` : librairies en local (GSAP 3.13, Lenis 1.1)
- Plus utilisés depuis le nouveau hero (peuvent être supprimés) : `assets/js/hero-gl.js`, `assets/js/hero-textures.js`, `assets/vendor/three.min.js`

## À valider avec le club avant la mise en ligne
- Les tarifs et horaires de la piscine proviennent d'annuaires publics (BAAB, Le Petit Journal). Ils sont affichés comme « tarifs indicatifs ».
- Les visuels du restaurant, des événements, des sports (squash, tennis de table, maracana, musculation) sont des photos d'illustration libres (Unsplash). Il faudra les remplacer par des photos du club.
- Le formulaire est une démonstration côté navigateur : il faut le brancher sur un e-mail ou un WhatsApp Business.
