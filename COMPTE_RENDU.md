# Compte rendu : plateforme de réservation de salles

Projet « Versionnage & Intégration continue », réalisé en binôme :

- **Rôle A** (`madou752`) : refonte du socle, gestion des réservations, release.
- **Rôle B** (`celest6667`) : intégration continue, recherche de disponibilités.

Dépôt : https://github.com/madou752/plateforme-reservation-salles

## 1. Organisation

### Branches

`main` contient toujours une version qui fonctionne. Chaque sujet a sa propre branche, de courte durée, intégrée par Pull Request.

| Branche | Sujet | Pull Request |
|---|---|---|
| `ci/github-actions` | Intégration continue | [#1](https://github.com/madou752/plateforme-reservation-salles/pull/1) |
| `feature/testable-core` | Découpage du serveur, fichiers statiques, premiers tests | [#2](https://github.com/madou752/plateforme-reservation-salles/pull/2) |
| `feature/availability-search` | Recherche de disponibilités | [#3](https://github.com/madou752/plateforme-reservation-salles/pull/3) |
| `feature/testable-core` | Commande `npm test` | [#4](https://github.com/madou752/plateforme-reservation-salles/pull/4) |
| `feature/reservation-management` | Gestion des réservations | [#5](https://github.com/madou752/plateforme-reservation-salles/pull/5) |
| `chore/release-1.1.0` | Version et changelog | [#6](https://github.com/madou752/plateforme-reservation-salles/pull/6) |

### Conventions

- Les commits suivent [Conventional Commits](https://www.conventionalcommits.org/), en anglais : `feat(reservations): ...`, `fix: ...`, `test: ...`. Le type indique la nature du changement et aide à choisir le numéro de version.
- Chaque commit porte sur une seule idée. Par exemple, les règles métier des réservations, leurs tests, les routes et le formulaire sont dans des commits distincts.
- Chaque Pull Request décrit l'objectif, les changements et la façon de tester. L'autre membre du binôme l'approuve avant l'intégration.
- Les Pull Requests #1 à #5 sont intégrées avec un commit de merge, ce qui garde l'historique de chaque branche. La #6, qui ne contient qu'un commit, a été intégrée en squash.

## 2. Choix techniques

### Socle

Au départ, tout le serveur était dans `server.js`, qui démarrait dès son chargement : impossible de le tester sans occuper le port 3000. Il est maintenant découpé ainsi :

| Fichier | Rôle |
|---|---|
| `server.js` | Démarre l'application sur le port choisi |
| `src/app.js` | Routes HTTP, exporte `createApp({ dataDir })`, qui ne démarre pas le serveur |
| `src/storage.js` | Lecture et écriture des fichiers JSON |
| `src/time.js` | Validation des dates et des heures, chevauchement de créneaux |
| `src/reservations.js` | Règles métier des réservations |
| `src/availability.js` | Recherche de disponibilités |

Le serveur ne servait pas `/app.js` ni `/style.css` (erreur 404), donc la page restait sur « Chargement... ». Il sert maintenant les fichiers de `public/`, et refuse les chemins qui sortent de ce dossier.

Le projet reste sans dépendance externe : serveur `node:http`, tests avec `node:test`.

### Gestion des réservations

- Les règles métier ne dépendent pas de HTTP, ce qui permet de les tester directement.
- Les créneaux sont semi-ouverts : 10:00-11:00 et 11:00-12:00 ne se chevauchent pas. La même fonction `overlaps` sert aux réservations et à la recherche de disponibilités, donc les deux ne peuvent pas se contredire.
- Chaque erreur porte son code HTTP : 400 pour une demande invalide, 404 pour une réservation inconnue, 409 pour un créneau déjà pris.
- Le corps de la requête est lu avant le fichier de données. Deux demandes simultanées sur le même créneau ne peuvent donc pas être acceptées toutes les deux ; un test le vérifie.
- L'écriture passe par un fichier temporaire, renommé ensuite : une coupure pendant l'écriture n'abîme pas les données.

### Recherche de disponibilités

<!-- PARTIE B : choix techniques de la recherche de disponibilités -->

### Tests

`npm test` lance 110 tests : des tests unitaires sur les règles métier et des tests d'API. Les tests d'API démarrent l'application sur un port libre avec une copie temporaire de `data/`, donc ils ne modifient jamais les vraies données.

## 3. Intégration continue

<!-- PARTIE B : fonctionnement du workflow, lien du run en échec, lien du run réussi -->

## 4. Protection de `main`

### Règles en place

| Règle | Effet |
|---|---|
| Pull Request obligatoire, avec 1 approbation | Personne n'intègre seul son propre code |
| Approbation révoquée après un nouveau push | Ce qui est intégré est ce qui a été relu |
| Contrôle `tests` obligatoire | Une Pull Request dont la CI échoue ne peut pas être intégrée |
| Branche à jour avant l'intégration | Les tests ont tourné sur le code combiné avec le dernier `main` |
| Force push et suppression interdits | L'historique de `main` ne peut pas être réécrit |
| Règles appliquées aux administrateurs | Le propriétaire du dépôt n'a pas de passe-droit |

### Vérification

Les réglages actifs, relus avec l'API GitHub (`gh api repos/madou752/plateforme-reservation-salles/branches/main/protection`, résultat réduit aux champs utiles) :

```json
{
    "approvals": 1,
    "deletions": false,
    "dismiss_stale_reviews": true,
    "enforce_admins": true,
    "force_pushes": false,
    "required_checks": [
        "tests"
    ],
    "up_to_date": true
}
```

### Limites

- Les règles ont été activées après la release 1.1.0. Les Pull Requests #1 à #6 ont bien eu une approbation et une CI verte avant leur intégration, mais par discipline : rien ne l'imposait.
- Un administrateur ne peut pas contourner les règles, mais il peut les modifier ou les supprimer.
- GitHub vérifie qu'une approbation existe, pas que la relecture est sérieuse. Plusieurs de nos approbations n'ont qu'un commentaire très court, ou aucun.
- Le contrôle `tests` vaut ce que valent les tests. Une Pull Request peut aussi modifier les tests ou le workflow : c'est à la relecture de le voir.
- Les tags ne sont pas protégés : `v1.1.0` pourrait être déplacé ou supprimé.

## 5. Gestion du conflit

Les branches `feature/availability-search` et `feature/reservation-management` ont modifié les mêmes endroits. Le conflit était prévu : la seconde branche est partie du merge de la Pull Request #2, sans reprendre la recherche de disponibilités intégrée entre-temps.

Quatre fichiers étaient en conflit : `README.md`, `public/index.html`, `public/style.css` et `src/app.js`. La résolution est dans le commit [853934a](https://github.com/madou752/plateforme-reservation-salles/commit/853934a4d3431a7d0a842429246721cf108981ce) :

- les deux ensembles de routes, de sections et de scripts sont gardés ;
- le formulaire de réservation réutilise les styles du formulaire de recherche, au lieu de les dupliquer ;
- la réponse provisoire 501 est supprimée, puisque les routes existent.

Nous avons choisi `git merge` plutôt que `git rebase`. La branche était déjà poussée : un rebase aurait réécrit son historique et imposé un push forcé. Le merge garde aussi une trace de la résolution.

## 6. Versionnage

Le projet suit [SemVer](https://semver.org/lang/fr/). La version passe de 1.0.0 à **1.1.0** : de nouvelles fonctionnalités, et les routes existantes répondent comme avant.

- Le [changelog](CHANGELOG.md) liste les changements avec leurs Pull Requests.
- Le tag annoté `v1.1.0` pointe sur [2420f4a](https://github.com/madou752/plateforme-reservation-salles/commit/2420f4a1967077bc0bae422be37f46af511651bd), le commit qui a intégré la Pull Request #6 dans `main`.
- La [release v1.1.0](https://github.com/madou752/plateforme-reservation-salles/releases/tag/v1.1.0) reprend les nouveautés.

## 7. Difficultés

- **Commande de test.** Nous avions prévu `node --test tests/`. Cette forme marche avec Node.js 20 mais échoue à partir de Node.js 22, où le dossier est chargé comme un module. Nous utilisons `node --test tests/*.test.js`, qui marche avec les versions 20, 22 et 24.
- **Merge avant le dernier commit.** La Pull Request #2 a été intégrée alors qu'un commit restait à pousser. Il a fallu une Pull Request de plus, la #4. Passer une Pull Request en brouillon tant qu'elle n'est pas complète évite ce cas.

<!-- PARTIE B : difficultés rencontrées -->

## 8. Questions d'analyse

### 1. Quels sont les avantages et les limites de l'organisation de branches que vous avez retenue ?

Nous utilisons une seule branche permanente, `main`, et une branche courte par sujet, intégrée par Pull Request.

**Avantages**

- Elle est simple : il n'y a pas de branche `develop` à synchroniser.
- Les deux évolutions ont avancé en parallèle sans se gêner.
- `main` reste livrable : la version 1.1.0 a été posée directement sur un commit de `main`.
- Chaque Pull Request donne une trace complète d'un sujet : objectif, commits, CI, approbation.

**Limites**

- Les branches parallèles finissent par diverger. C'est ce qui a provoqué notre conflit.
- Chaque intégration attend la disponibilité de l'autre membre. À deux, il n'y a pas de relecteur de remplacement.
- Il n'y a pas de branche de maintenance. Pour corriger la 1.1.0 alors que `main` contient déjà la suite, il faudrait en créer une depuis le tag.
- L'organisation repose sur des branches courtes. Une fonctionnalité longue devrait être découpée ou masquée derrière une option.

### 2. Pourquoi une revue de code reste-t-elle nécessaire lorsque des tests automatisés sont disponibles ?

Un test ne vérifie que les cas auxquels son auteur a pensé. S'il a mal compris le besoin, le code et le test contiennent la même erreur, et la CI est verte.

La relecture couvre ce que les tests ne voient pas : un cas limite oublié, un nom trompeur, du code dupliqué, une faille, une description fausse. Deux exemples du projet :

- La description de la Pull Request #4 reprenait tout le découpage du serveur, alors qu'elle ne changeait que la commande `npm test`. La relecture l'a relevé ; aucun test ne pouvait le faire.
- Pendant la résolution du conflit, les styles des deux formulaires étaient en double. Tous les tests passaient avec ou sans cette duplication.

La relecture sert aussi à partager la connaissance du code. À l'inverse, elle ne remplace pas les tests : un relecteur ne rejoue pas 110 cas à chaque modification.

### 3. Quelles sont les causes possibles d'un conflit Git et quelles précautions permettent d'en limiter la fréquence ?

Git signale un conflit quand il ne peut pas choisir seul entre deux versions :

- deux branches modifient les mêmes lignes, ou des lignes voisines ;
- une branche modifie un fichier que l'autre supprime ou renomme ;
- les deux branches créent un fichier du même nom avec un contenu différent.

Notre conflit est du premier type : les deux évolutions ajoutaient leurs routes au même endroit de `README.md` et de `src/app.js`, et leur section au même endroit de `public/index.html`.

Pour en limiter la fréquence :

- faire des branches courtes et les intégrer souvent ;
- reprendre régulièrement `main` dans sa branche ;
- découper le code par sujet. Les règles métier sont dans `src/reservations.js` et `src/availability.js` : ces fichiers n'ont eu aucun conflit. Ceux que tout le monde modifie, comme `src/app.js`, en ont eu ;
- se répartir le travail et prévenir l'autre avant de toucher à un fichier commun ;
- éviter de reformater un fichier entier dans une Pull Request qui porte sur autre chose.

Une fusion sans conflit n'est pas forcément correcte : deux modifications compatibles pour Git peuvent être incompatibles à l'exécution. Il faut donc relancer les tests après chaque fusion.

### 4. Comment distinguer les contrôles réalisés sur le poste du développeur de ceux réalisés dans un processus d'intégration continue ?

| | Poste du développeur | Intégration continue |
|---|---|---|
| Quand | Quand il le décide, avant de pousser | Automatiquement, à chaque Pull Request et à chaque intégration dans `main` |
| Environnement | Le sien : sa version de Node.js, ses fichiers non commités | Neuf à chaque fois : Ubuntu, Node.js 20, uniquement le code commité |
| But | Un retour rapide pendant le développement | Une décision : la modification peut-elle être intégrée ? |
| Valeur de preuve | Aucune pour les autres | Résultat public, lié à un commit |
| Contournement | Facile, il suffit de ne pas les lancer | Impossible si le contrôle est obligatoire sur `main` |

Les deux se complètent, avec la même commande `npm test`. Le poste a permis de tester plusieurs versions de Node.js et de découvrir que `node --test tests/` échoue à partir de la version 22, ce que la CI, en version 20, n'aurait pas montré. La CI, elle, détecte ce qui ne marche que sur un poste, par exemple un fichier oublié dans un commit.

### 5. Quels risques subsistent si une équipe dispose d'une CI fonctionnelle mais ne protège pas sa branche principale ?

Sans protection, la CI informe mais n'empêche rien :

- un push direct sur `main` évite la Pull Request et la relecture, et la CI ne signale l'erreur qu'une fois le code intégré ;
- une Pull Request dont la CI est rouge peut quand même être intégrée ;
- une branche en retard peut être verte seule et casser `main` une fois fusionnée ;
- un push forcé peut effacer des commits ou réécrire l'historique ;
- un compte compromis peut modifier directement le code livré.

Nous avons été dans cette situation jusqu'à la release 1.1.0. La Pull Request #2 l'illustre en partie : elle a été intégrée avant son dernier commit. La protection n'aurait pas empêché ce cas précis, puisque la Pull Request était approuvée et verte. Elle ne remplace donc pas la communication dans l'équipe.

### 6. Comment votre organisation permet-elle de retrouver l'origine d'une modification et d'identifier les versions livrées ?

**Origine d'une modification**

1. `git blame <fichier>` donne le commit qui a écrit une ligne, avec son auteur et sa date.
2. Le message du commit donne le type de changement et le sujet, par exemple `feat(reservations): add validation and overlap rules`.
3. Le commit de merge, ou le numéro ajouté au titre lors d'un squash, donne la Pull Request, avec la discussion, la CI et l'approbation.

`git log --grep "(reservations)"` liste par exemple les commits sur les réservations.

**Versions livrées**

- Le tag annoté `v1.1.0` désigne un commit précis. `git checkout v1.1.0` redonne exactement le code livré.
- `git tag --contains <commit>` indique dans quelles versions se trouve une modification.
- Le numéro de `package.json`, le changelog et la release GitHub portent la même version. Le changelog renvoie aux Pull Requests.

### 7. Quelles améliorations proposeriez-vous pour rendre ce processus adapté à une équipe de développement plus importante ?

- **Relectures** : un fichier `CODEOWNERS` pour désigner les relecteurs selon les fichiers, deux approbations sur les parties sensibles, un modèle de Pull Request.
- **Suivi** : des issues liées aux Pull Requests, pour relier chaque changement à un besoin.
- **CI** : un linter, la mesure de couverture, plusieurs versions de Node.js et des tests de l'interface dans un navigateur. Aujourd'hui, la page n'a aucun test automatisé dans le dépôt.
- **Intégration** : une file d'attente de merge. Exiger une branche à jour oblige à relancer la CI après chaque intégration, ce qui devient lent avec beaucoup de Pull Requests.
- **Livraison** : une release créée automatiquement à partir des Conventional Commits, des tags protégés et un environnement de recette.
- **Droits** : peu d'administrateurs, des équipes GitHub avec des rôles et la double authentification obligatoire.
- **Application** : une base de données. Les fichiers JSON conviennent à un seul serveur, mais pas à plusieurs instances qui écrivent en même temps.
