# Enregistrement des demandes SYNESIS (Google Sheet + Apps Script)

Ce script reçoit les demandes du site (étude sur mesure et commande de plan), les écrit dans un Google Sheet et renvoie un numéro `SG-AAAA-0001`. Il n'est pas déployé : vous le faites vous-même, une seule fois.

## Déploiement pas à pas
1. Allez sur https://sheets.google.com avec le compte Google de SYNESIS et créez une feuille vide, par exemple « Demandes SYNESIS ».
2. Dans ce Sheet : menu **Extensions > Apps Script**.
3. Supprimez le code d'exemple, puis collez tout le contenu de `Code.gs`. Enregistrez (icône disquette).
4. Cliquez sur **Déployer > Nouveau déploiement**. Au type, choisissez la roue dentée puis **Application Web**.
5. Réglez :
   - **Description** : demandes site
   - **Exécuter en tant que** : **Moi** (votre compte)
   - **Qui a accès** : **Tout le monde**
6. Cliquez sur **Déployer**. Google demande d'autoriser le script (accès au tableur) : acceptez avec votre compte. Si un écran « Application non validée » apparaît, choisissez Paramètres avancés puis « Accéder au projet ».
7. Copiez l'**URL de l'application Web** (elle finit par `/exec`).
8. Dans le site, ouvrez `plans/js/formulaires.js` et collez cette URL entre les guillemets de la ligne :
   `var APPS_SCRIPT_URL = '';`
9. Publiez le site (après votre accord).

## Test
- Ouvrez l'URL `/exec` dans le navigateur : vous devez voir `{"ok":true,"service":"SYNESIS demandes"}`.
- Envoyez une demande de test depuis le site : une ligne apparaît dans l'onglet **Demandes** (créé automatiquement) avec le numéro `SG-2026-0001`. Supprimez cette ligne de test ensuite (le compteur continue, c'est voulu).

## Colonnes de l'onglet Demandes
Horodatage (heure du Gabon), Numéro, Type (ETUDE ou PLAN), Code plan, Nom, Téléphone, E-mail, Pays, Détails JSON (tous les champs remplis), Statut (« Nouvelle »).

## Si vous modifiez le script plus tard
Après chaque changement : **Déployer > Gérer les déploiements > crayon > Version : Nouvelle version > Déployer**. L'URL reste la même.

## À savoir
- Le script rejette les envois dont le champ caché anti-robot est rempli et neutralise les textes qui commenceraient par `=`, `+`, `-` ou `@` (formules).
- Si le script est injoignable ou lent (plus de 10 secondes), le site ouvre quand même WhatsApp avec toute la demande et la mention « numéro à attribuer » : pensez à saisir ces demandes dans le Sheet à la main.
- Quotas gratuits Google : [À VÉRIFIER] sur la page officielle des quotas Apps Script avant un fort trafic.
