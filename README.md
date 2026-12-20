# CANAP’ — Quatre potes, zéro prise de tête

Jeu d’ambiance en français pour quatre personnes dans la même pièce. Chacun utilise son téléphone, sans compte. Les indices se donnent à voix haute. Le navigateur n’enregistre aucun son.

## Découvrir le jeu

Ouvrir **index.html** dans un navigateur et appuyer sur **Tester une manche en solo**. Les trois autres joueurs sont simulés. Pour créer et rejoindre un salon, lancer le serveur ci-dessous.

## Jouer à quatre ce soir sur le même Wi-Fi

1. Installer [Node.js](https://nodejs.org/) 20 ou plus récent sur un ordinateur. Extraire le ZIP puis ouvrir un terminal dans le dossier contenant package.json.
2. Exécuter `npm start`. Aucune dépendance externe à installer.
3. Garder le terminal ouvert. Sur chacun des téléphones connectés au même Wi-Fi privé, ouvrir l’adresse réseau affichée, par exemple `http://192.168.1.25:3000`. L’adresse 127.0.0.1 fonctionne uniquement sur l’ordinateur. Si seule la mention du port apparaît, retrouver l’adresse IPv4 dans les réglages Wi-Fi de l’ordinateur.
4. Sur le premier téléphone, choisir **Créer une partie**, puis saisir son prénom. Partager le lien ou dicter les six chiffres. Les autres choisissent **Rejoindre une partie** et saisissent leur prénom et le code.
5. L’hôte choisit le mode et touche le nombre de manches pour passer de 5 à 10. Quand les quatre sont connectés, il lance la partie.

Si le site ne répond pas, vérifier le réseau invité, l’isolation des appareils et l’autorisation du serveur sur le réseau privé. Éviter la 4G pour cette méthode. Arrêter le serveur avec Ctrl+C. Le serveur local utilise HTTP en clair, à réserver à un réseau de confiance.

## Publier depuis GitHub pour jouer aussi en 4G

Créer un dépôt GitHub puis y déposer **les fichiers extraits** à la racine. Inclure index.html, server.js, package.json, game.test.js et README.md. Deux options sont possibles.

### Option recommandée — un seul service Node.js

Relier le dépôt à un hébergeur de services web Node.js, par exemple [Render](https://render.com/). Choisir un service web dynamique, Node 20 ou supérieur, une instance, la commande de construction `npm install` si nécessaire et la commande de démarrage `npm start`. Vérifier le tarif et la mise en veille avant de valider. Le serveur écoute la variable PORT et sert également la page d’accueil. Partager son URL HTTPS avec les amis. Aucune modification du code nécessaire.

### Option GitHub Pages — interface séparée

GitHub Pages héberge les fichiers statiques. Seule la démo peut y fonctionner sans serveur.

1. Déployer le service Node.js ci-dessus et copier son adresse HTTPS, sans barre finale.
2. Dans index.html, remplacer `const SERVER=""` par exemple par `const SERVER="https://mon-service.example.org"` en utilisant la véritable adresse du service. Ne pas ajouter /api.
3. Enregistrer dans GitHub. Dans les paramètres Pages du dépôt, choisir la branche main et le dossier racine. Partager l’adresse Pages.
4. Pour limiter les origines du navigateur, définir la variable ORIGIN du serveur sur l’origine de la page, par exemple `https://monpseudo.github.io`, sans chemin. Par défaut toutes les origines sont acceptées.

## Deux modes

- **Les faux jumeaux** — trois cartes identiques et une carte avec un mot proche. Personne ne sait qui a le mot différent.
- **Page blanche** — l’intrus découvre une carte vide. S’il est démasqué, il a une tentative pour trouver le mot commun. Les accents et les majuscules sont ignorés.

Chacun regarde sa carte puis confirme. À son tour, on dit un indice d’un mot puis on passe la main. Le premier joueur tourne indépendamment du rôle. Après les quatre indices, vote individuel obligatoire pour quelqu’un d’autre. Si l’intrus est seul en tête et ne se rattrape pas, les trois autres gagnent 2 points chacun. Sinon il gagne 3 points. Les égalités au classement final sont acceptées. L’hôte peut relancer une partie dans le même salon.

## Fonctionnement et limites de cette V1

- Le serveur choisit les cartes parmi 30 paires, calcule les scores et contrôle les actions. Sur 5 manches, répartition 2/1/1/1. Sur 10 manches, 3/3/2/2. Aucun intrus deux fois de suite dans une partie.
- Synchronisation toutes les 1,25 seconde au premier plan. Une session par navigateur et par origine, conservée dans le stockage local. Recharger la même page dans le même navigateur pour reprendre après une coupure. Éviter les onglets multiples et les navigateurs intégrés aux messageries.
- Après 15 secondes sans réponse, un joueur apparaît absent. Après 30 secondes, un autre joueur actif reprend la main si l’hôte est absent. En pleine manche, attendre le retour du joueur ou revenir au salon pour interrompre la partie et remplacer les absents. Quitter volontairement interrompt la partie.
- Les salons sont en mémoire et expirent après environ deux heures sans contact. Un redémarrage ou une mise en veille avec arrêt du processus peut effacer les parties. Une seule instance. Cette version vise les parties privées entre amis. Avant une ouverture à grande échelle, prévoir du stockage persistant et des limites de trafic adaptées à l’hébergeur.
- Ne partager que le code ou le lien d’invitation. Toute personne connaissant le code peut occuper une place libre. Utiliser des pseudos.
- Les modes supplémentaires du dossier, dont Mot de trop, et l’application native restent à développer.

## Vérifier

Exécuter `npm test` pour les tests du serveur avec quatre clients HTTP simulés, les tirages et la démo avec interface simulée. Pour un essai réel, ouvrir le site sur quatre téléphones, masquer les cartes, actualiser une page, vérifier l’ordre de parole et les votes puis relancer une partie.
