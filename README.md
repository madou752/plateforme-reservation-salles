# Plateforme de reservation de salles

Application pedagogique de gestion des salles d'un centre de formation.

## Environnement

- Node.js 20 ou superieur
- Aucun paquet externe necessaire

## Lancement

Depuis le dossier du projet :

```bash
npm start
```

Ouvrir ensuite http://localhost:3000

## API disponible

- GET /api/health
- GET /api/rooms
- GET /api/reservations
- GET /api/availability?date=AAAA-MM-JJ&start=HH:MM&end=HH:MM&capacity=N :
  salles libres sur le creneau, de la plus petite a la plus grande.
  `capacity` est facultatif. Renvoie 400 si un parametre est invalide.

## Donnees

Les donnees de demonstration sont stockees dans le dossier data.

## Evolutions attendues

Le projet constitue une base de travail. Les evolutions fonctionnelles
sont a definir et a realiser dans le cadre du sujet d'evaluation.
