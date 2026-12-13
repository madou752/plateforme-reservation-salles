# Compte rendu : plateforme de réservation de salles

Projet « Versionnage & Intégration continue », réalisé en binôme :

- **Rôle A** (`Mehdi Hammadou`) : refonte du socle, gestion des réservations, release.
- **Rôle B** (`Celestin Petit`) : intégration continue, recherche de disponibilités.

Plusieurs élèves ne continuent pas la formation, ce qui a compliqué la constitution des binômes. Mehdi a donc dû se mettre avec Célestin, qui avait déjà un binôme. Célestin a rendu un projet séparé avec son autre binôme.

Dépôt : https://github.com/madou752/plateforme-reservation-salles

## 1. Organisation

### Branches

La branche `main` doit toujours contenir une version qui fonctionne. Pour chaque sujet, nous avons créé une branche courte, puis une Pull Request pour l'intégrer.

| Branche | Sujet | Pull Request |
|---|---|---|
| `ci/github-actions` | Intégration continue | [#1](https://github.com/madou752/plateforme-reservation-salles/pull/1) |
| `feature/testable-core` | Découpage du serveur, fichiers statiques, premiers tests | [#2](https://github.com/madou752/plateforme-reservation-salles/pull/2) |
| `feature/availability-search` | Recherche de disponibilités | [#3](https://github.com/madou752/plateforme-reservation-salles/pull/3) |
| `feature/testable-core` | Commande `npm test` | [#4](https://github.com/madou752/plateforme-reservation-salles/pull/4) |
| `feature/reservation-management` | Gestion des réservations | [#5](https://github.com/madou752/plateforme-reservation-salles/pull/5) |
| `chore/release-1.1.0` | Version et changelog | [#6](https://github.com/madou752/plateforme-reservation-salles/pull/6) |

### Conventions

Nos commits suivent [Conventional Commits](https://www.conventionalcommits.org/), en anglais : `feat(reservations): ...`, `fix: ...`, `test: ...`. Le type indique la nature du changement et aide à choisir le numéro de version. Nous avons gardé des commits petits. Pour les réservations, les règles métier, leurs tests, les routes et le formulaire sont par exemple dans des commits séparés.

Une Pull Request décrit l'objectif, les changements et la façon de les tester. L'autre membre du binôme l'approuve avant l'intégration.

Les Pull Requests #1 à #5 ont été intégrées avec un commit de merge, pour garder l'historique de chaque branche. La #6 ne contenait qu'un commit et a été intégrée en squash.

## 2. Choix techniques

### Socle

Au départ, tout le serveur était dans `server.js` et démarrait dès le chargement du fichier. On ne pouvait pas le tester sans occuper le port 3000. Nous l'avons découpé en plusieurs fichiers :

| Fichier | Rôle |
|---|---|
| `server.js` | Démarre l'application sur le port choisi |
| `src/app.js` | Routes HTTP, exporte `createApp({ dataDir })`, qui ne démarre pas le serveur |
| `src/storage.js` | Lecture et écriture des fichiers JSON |
| `src/time.js` | Validation des dates et des heures, chevauchement de créneaux |
| `src/reservations.js` | Règles métier des réservations |
| `src/availability.js` | Recherche de disponibilités |

Le projet de départ avait aussi un bug : le serveur répondait 404 pour `/app.js` et `/style.css`, donc la page restait bloquée sur « Chargement... ». Il sert maintenant les fichiers de `public/` et refuse les chemins qui sortent de ce dossier.

Nous n'avons ajouté aucune dépendance. Le serveur utilise `node:http` et les tests `node:test`, tous deux fournis avec Node.js.

### Gestion des réservations

Les règles métier sont séparées de la partie HTTP, ce qui permet de les tester directement. Quand une règle n'est pas respectée, l'erreur porte son code HTTP : 400 pour une demande invalide, 404 pour une réservation inconnue, 409 pour un créneau déjà pris.

Les créneaux sont semi-ouverts, donc une réservation de 10:00 à 11:00 et une autre de 11:00 à 12:00 ne se chevauchent pas. Les réservations et la recherche de disponibilités utilisent la même fonction `overlaps` et appliquent donc la même règle.

Nous avons aussi traité le cas de deux demandes simultanées sur le même créneau. Le serveur lit le corps de la requête avant le fichier de données, si bien qu'une seule des deux est acceptée. Un test le vérifie.

L'écriture passe par un fichier temporaire, renommé ensuite. Une coupure pendant l'écriture n'abîme donc pas les données.

### Recherche de disponibilités

On entre une date, des horaires et, si on veut, un nombre de personnes. Le site affiche les salles libres, en commençant par la plus petite, pour éviter de prendre une salle de 30 places quand on est 5. Si la demande est mal remplie, par exemple une heure de fin avant l'heure de début, un message d'erreur s'affiche. Le code est dans `src/availability.js`. Pour savoir si deux créneaux se chevauchent, on utilise la même fonction que pour les réservations, `overlaps`.

### Tests

`npm test` lance 110 tests, répartis entre tests unitaires sur les règles métier et tests d'API. Ces derniers démarrent l'application sur un port libre, avec une copie temporaire de `data/`, pour ne jamais modifier les vraies données.

## 3. Intégration continue

À chaque Pull Request, GitHub vérifie que le code n'a pas d'erreur de syntaxe, lance les tests, puis démarre le site pour voir s'il répond. Il refait la même chose quand on merge dans `main`.

Pour montrer que ça marche, on a cassé le code exprès en remplaçant un `<` par `<=` dans `overlaps`. Deux tests ont planté et [la CI est passée au rouge](https://github.com/madou752/plateforme-reservation-salles/actions/runs/49113474121). On a annulé l'erreur et [elle est repassée au vert](https://github.com/madou752/plateforme-reservation-salles/actions/runs/49113558544).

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

Après avoir activé les règles, nous avons essayé de pousser un commit vide directement sur `main`, avec le compte propriétaire du dépôt. GitHub a refusé :

```text
remote: error: GH006: Protected branch update failed for refs/heads/main.
remote:
remote: - Changes must be made through a pull request.
remote:
remote: - Required status check "tests" is expected.
To https://github.com/madou752/plateforme-reservation-salles.git
 ! [remote rejected] HEAD -> main (protected branch hook declined)
error: failed to push some refs to 'https://github.com/madou752/plateforme-reservation-salles.git'
```

Voici les réglages actifs, lus avec la commande `gh api repos/madou752/plateforme-reservation-salles/branches/main/protection` (seuls les champs utiles sont gardés) :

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

Nous avons activé ces règles après la release 1.1.0. Les Pull Requests #1 à #6 ont bien eu une approbation et une CI verte avant leur intégration, mais rien ne nous y obligeait.

Un administrateur ne peut pas contourner les règles. Il peut en revanche les modifier ou les supprimer. Les tags, eux, ne sont pas protégés : `v1.1.0` pourrait être déplacé ou supprimé.

GitHub vérifie qu'une approbation existe, sans pouvoir juger si la relecture est sérieuse. Plusieurs de nos approbations n'ont qu'un commentaire très court, ou aucun.

Enfin, le contrôle `tests` dépend de la qualité des tests. Une Pull Request peut aussi modifier les tests ou le workflow, et c'est au relecteur de s'en apercevoir.

## 5. Gestion du conflit

Les branches `feature/availability-search` et `feature/reservation-management` ont modifié les mêmes endroits. Nous avions prévu ce conflit : la seconde branche est partie du merge de la Pull Request #2, sans reprendre la recherche de disponibilités intégrée entre-temps.

Quatre fichiers étaient en conflit : `README.md`, `public/index.html`, `public/style.css` et `src/app.js`. La résolution est dans le commit [853934a](https://github.com/madou752/plateforme-reservation-salles/commit/853934a4d3431a7d0a842429246721cf108981ce). Nous avons gardé les routes, les sections et les scripts des deux évolutions. Les deux formulaires avaient chacun leurs styles, presque identiques : celui des réservations utilise maintenant ceux de la recherche. La réponse provisoire 501 a été supprimée, puisque les routes existent.

La branche était déjà poussée, donc un `git rebase` aurait réécrit son historique et imposé un push forcé. Nous avons choisi `git merge`, qui laisse aussi une trace de la résolution.

## 6. Versionnage

Le projet suit [SemVer](https://semver.org/lang/fr/). Nous sommes passés de 1.0.0 à 1.1.0, une version mineure, parce que nous ajoutons des fonctionnalités et que les routes existantes répondent comme avant.

Le [changelog](CHANGELOG.md) liste les changements avec leurs Pull Requests. Le tag annoté `v1.1.0` pointe sur [2420f4a](https://github.com/madou752/plateforme-reservation-salles/commit/2420f4a1967077bc0bae422be37f46af511651bd), le commit qui a intégré la Pull Request #6 dans `main`. La [release v1.1.0](https://github.com/madou752/plateforme-reservation-salles/releases/tag/v1.1.0) reprend les nouveautés.

## 7. Difficultés

Nous avions prévu de lancer les tests avec `node --test tests/`. Cette commande marche avec Node.js 20 mais échoue à partir de Node.js 22, où le dossier est chargé comme un module. Nous utilisons donc `node --test tests/*.test.js`, qui marche avec les versions 20, 22 et 24.

La Pull Request #2 a été intégrée alors qu'il restait un commit à pousser, et il a fallu en ouvrir une autre, la #4. Il aurait fallu laisser la Pull Request en brouillon tant qu'elle n'était pas complète.

La recherche avait besoin du nouveau code du serveur, qui n'était pas encore dans `main`. On a donc commencé en local à partir de la branche de Mehdi, puis on s'est mis à jour après son merge.

Au tout début, la CI était verte alors qu'il n'y avait aucun test. Elle ne prouvait donc pas grand-chose.

### Utilisation de l'IA

Pour le rôle B, on a utilisé Claude pour écrire le code, les tests et une première version de ces parties. Il a aussi aidé à vérifier les Pull Requests de Mehdi.

## 8. Questions d'analyse

### 1. Quels sont les avantages et les limites de l'organisation de branches que vous avez retenue ?

Nous avons une seule branche permanente, `main`, et une branche courte par sujet, intégrée par Pull Request.

Cette organisation est simple, sans branche `develop` à synchroniser. Elle a permis d'avancer sur les deux évolutions en parallèle. Comme `main` reste livrable, nous avons pu poser la version 1.1.0 directement sur l'un de ses commits. Chaque Pull Request garde aussi l'historique d'un sujet, avec son objectif, ses commits, le résultat de la CI et l'approbation.

Le principal inconvénient est que les branches parallèles finissent par diverger, et c'est ce qui a provoqué notre conflit. Chaque intégration dépend aussi de la disponibilité de l'autre : à deux, personne ne peut remplacer le relecteur.

Nous n'avons pas non plus de branche de maintenance. Pour corriger la 1.1.0 alors que `main` contient déjà la suite, il faudrait en créer une depuis le tag. Enfin, une fonctionnalité longue à développer devrait être découpée ou masquée derrière une option, sinon sa branche durerait trop longtemps.

### 2. Pourquoi une revue de code reste-t-elle nécessaire lorsque des tests automatisés sont disponibles ?

Un test ne vérifie que les cas auxquels son auteur a pensé. S'il a mal compris le besoin, le code et le test contiennent la même erreur et la CI est verte.

Un relecteur peut repérer un cas limite oublié, un nom trompeur, du code dupliqué ou une faille. Nous en avons eu deux exemples dans le projet. La description de la Pull Request #4 reprenait tout le découpage du serveur alors qu'elle ne changeait que la commande `npm test`, et c'est la relecture qui l'a relevé. Pendant la résolution du conflit, nous avons aussi vu que les styles des deux formulaires étaient en double, alors que tous les tests passaient.

La relecture fait aussi circuler la connaissance du code dans l'équipe. Les tests restent nécessaires de leur côté, car un relecteur ne va pas rejouer 110 cas à chaque modification.

### 3. Quelles sont les causes possibles d'un conflit Git et quelles précautions permettent d'en limiter la fréquence ?

Git signale un conflit quand il ne peut pas choisir seul entre deux versions. Cela arrive dans trois cas :

- deux branches modifient les mêmes lignes, ou des lignes voisines ;
- une branche modifie un fichier que l'autre supprime ou renomme ;
- les deux branches créent un fichier du même nom avec un contenu différent.

Le nôtre est du premier type. Les deux évolutions ajoutaient leurs routes au même endroit de `README.md` et de `src/app.js`, et leur section au même endroit de `public/index.html`.

Pour en limiter la fréquence :

- faire des branches courtes et les intégrer souvent ;
- reprendre régulièrement `main` dans sa branche ;
- découper le code par sujet ;
- se répartir le travail et prévenir l'autre avant de toucher à un fichier commun ;
- éviter de reformater un fichier entier dans une Pull Request qui porte sur autre chose.

Le découpage par sujet a bien marché pour nous. Les règles métier sont dans `src/reservations.js` et `src/availability.js`, qui n'ont eu aucun conflit, contrairement à `src/app.js` que nous modifions tous les deux.

Il faut aussi relancer les tests après chaque fusion, même sans conflit : deux modifications que Git combine sans problème peuvent être incompatibles à l'exécution.

### 4. Comment distinguer les contrôles réalisés sur le poste du développeur de ceux réalisés dans un processus d'intégration continue ?

| | Poste du développeur | Intégration continue |
|---|---|---|
| Quand | Quand il le décide, avant de pousser | Automatiquement, à chaque Pull Request et à chaque intégration dans `main` |
| Environnement | Le sien : sa version de Node.js, ses fichiers non commités | Neuf à chaque fois : Ubuntu, Node.js 20, uniquement le code commité |
| But | Avoir un retour rapide pendant le développement | Décider si la modification peut être intégrée |
| Valeur de preuve | Aucune pour les autres | Résultat public, lié à un commit |
| Contournement | Facile, il suffit de ne pas les lancer | Impossible si le contrôle est obligatoire sur `main` |

Les deux lancent la même commande, `npm test`, et se complètent. C'est en local, avec plusieurs versions de Node.js, que nous avons découvert que `node --test tests/` échoue à partir de la version 22. La CI tourne en version 20 et ne l'aurait pas montré. À l'inverse, elle détecte ce qui ne marche que sur un poste, par exemple quand un fichier a été oublié dans un commit.

### 5. Quels risques subsistent si une équipe dispose d'une CI fonctionnelle mais ne protège pas sa branche principale ?

Sans protection, la CI signale les problèmes mais ne bloque rien :

- un push direct sur `main` évite la Pull Request et la relecture, et la CI ne signale l'erreur qu'une fois le code intégré ;
- une Pull Request dont la CI est rouge peut quand même être intégrée ;
- une branche en retard peut être verte seule et casser `main` une fois fusionnée ;
- un push forcé peut effacer des commits ou réécrire l'historique ;
- un compte compromis peut modifier directement le code livré.

Nous avons été dans cette situation jusqu'à la release 1.1.0. La protection ne règle pas tout pour autant : la Pull Request #2 a été intégrée avant son dernier commit, et comme elle était approuvée et verte, aucune règle ne l'aurait bloquée.

### 6. Comment votre organisation permet-elle de retrouver l'origine d'une modification et d'identifier les versions livrées ?

Pour retrouver l'origine d'une ligne, on part de `git blame <fichier>`, qui donne le commit, son auteur et sa date. Le message du commit indique le type de changement et le sujet, par exemple `feat(reservations): add validation and overlap rules`. Le commit de merge, ou le numéro ajouté au titre lors d'un squash, mène ensuite à la Pull Request, où se trouvent la discussion, la CI et l'approbation. On peut aussi chercher par sujet : `git log --grep "(reservations)"` liste les commits sur les réservations.

Pour les versions, le tag annoté `v1.1.0` désigne un commit précis, et `git checkout v1.1.0` redonne exactement le code livré. Dans l'autre sens, `git tag --contains <commit>` indique dans quelles versions se trouve une modification. Le fichier `package.json`, le changelog et la release GitHub portent le même numéro, et le changelog renvoie aux Pull Requests.

### 7. Quelles améliorations proposeriez-vous pour rendre ce processus adapté à une équipe de développement plus importante ?

Nous commencerions par les relectures, avec un fichier `CODEOWNERS` pour désigner les relecteurs selon les fichiers, deux approbations sur les parties sensibles et un modèle de Pull Request. Des issues liées aux Pull Requests permettraient de relier chaque changement à un besoin.

La CI pourrait contrôler plus de choses : un linter, la couverture de tests, plusieurs versions de Node.js et l'interface dans un navigateur. Aujourd'hui, le dépôt ne contient aucun test automatisé de la page.

Exiger une branche à jour oblige à relancer la CI après chaque intégration, ce qui devient lent avec beaucoup de Pull Requests. Une file d'attente de merge éviterait ce problème.

Pour la livraison, la release pourrait être créée automatiquement à partir des Conventional Commits, avec des tags protégés et un environnement de recette. Il faudrait aussi limiter le nombre d'administrateurs, donner des rôles par équipe GitHub et rendre la double authentification obligatoire.

L'application devrait enfin passer à une base de données. Les fichiers JSON conviennent à un seul serveur, pas à plusieurs instances qui écrivent en même temps.
