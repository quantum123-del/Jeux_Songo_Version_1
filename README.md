# Jeu de Songo (version locale)

Ce dépôt contient une implémentation web locale du jeu traditionnel Songo (version Ekang).
Fichiers principaux : `index.html`, `style.css`, `script.js`.

## Lancer en local (serveur simple)

1. Ouvrir un terminal et se placer dans le dossier du projet :

```bash
cd C:\Users\LENOVO\Jeux_Songo_Version_1
```

2. Lancer un serveur HTTP simple avec Python (recommandé) :

```bash
python -m http.server 8000
```

3. Ouvrir le navigateur sur :

```
http://localhost:8000
```

## Autres options

- Avec Node (si installé) :

```bash
npx http-server -p 8000
```

- Déploiement sur XAMPP :
  - Copier le dossier `Jeux_Songo_Version_1` dans `C:\xampp\htdocs\` (par exemple `C:\xampp\htdocs\songo`).
  - Démarrer Apache via le panneau XAMPP et ouvrir `http://localhost/songo`.

## Déploiement (options détaillées)

Voici plusieurs manières de déployer le site localement ou sur un serveur :

- Déploiement avec XAMPP (Windows) — recommandé pour tests locaux complets :
  1. Copier le dossier `Jeux_Songo_Version_1` dans `C:\xampp\htdocs\songo`.
  2. Ouvrir le panneau de contrôle XAMPP et démarrer `Apache`.
  3. Ouvrir dans un navigateur : `http://localhost/songo/`.
  4. Si Apache écoute sur un port différent (ex: 8080), utilisez `http://localhost:8080/songo/`.
  5. Pour utiliser un hôte virtuel (facultatif), ajouter une entrée dans `C:\Windows\System32\drivers\etc\hosts`
     et configurer un `VirtualHost` dans le fichier `httpd-vhosts.conf` de XAMPP.

- Déploiement simple (serveur statique) :
  - Tu peux utiliser n'importe quel serveur de fichiers statiques (Apache, nginx, Caddy).
  - Exemple avec Node (si Node.js est installé) :

```bash
npx http-server -p 8000
```

- Déploiement public (gratuit) :
  - GitHub Pages : déposer le répertoire dans un dépôt public et activer Pages sur la branche `main`.
  - Netlify / Vercel : glisser-déposer le dossier `Jeux_Songo_Version_1` dans l'interface ou connecter le dépôt Git.

- Développement rapide dans VS Code :
  - Installer l'extension `Live Server` et lancer `Go Live` sur `index.html`.

Notes importantes :
- Le projet est statique (HTML/CSS/JS). Aucune dépendance serveur n'est requise pour la logique de jeu.
- Pour XAMPP, assure-toi qu'Apache n'est pas bloqué par le pare-feu.
- Pour un hébergement public, choisis un hôte capable de servir des fichiers statiques.

## Structure

- `index.html` : interface et structure du plateau.
- `style.css` : styles simples pour l'affichage du plateau et des boutons.
- `script.js` : logique complète de la mécanique de jeu (distribution, captures, règles spéciales).

## Prochaines étapes (si tu veux)

- Améliorer l'UI/UX (animations, affichage des captures, historique de coups).
- Ajouter sauvegarde de parties et mode réseau local.
- Ajouter tests unitaires pour la logique du jeu.

Si tu veux, je peux maintenant ajouter des commentaires supplémentaires, générer un rapport technique détaillé, et exécuter une partie de test.
