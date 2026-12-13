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
- GET /api/reservations/:id : une reservation.
- POST /api/reservations : cree une reservation (201).
- PUT /api/reservations/:id : remplace une reservation (200).
- DELETE /api/reservations/:id : annule une reservation (204).
- GET /api/availability?date=AAAA-MM-JJ&start=HH:MM&end=HH:MM&capacity=N :
  salles libres sur le creneau, de la plus petite a la plus grande.
  `capacity` est facultatif. Renvoie 400 si un parametre est invalide.

Corps JSON attendu par POST et PUT, tous les champs sont obligatoires :

```json
{
  "roomId": 1,
  "title": "Formation Git",
  "date": "2026-11-12",
  "start": "09:00",
  "end": "12:00",
  "contact": "formation@example.fr"
}
```

Erreurs, au format `{ "error": "message" }` : 400 si la demande est invalide,
404 si la reservation n'existe pas, 409 si la salle est deja reservee sur le
creneau. Deux creneaux qui se touchent (10:00-11:00 et 11:00-12:00) sont acceptes.

## Donnees

Les donnees de demonstration sont stockees dans le dossier data.

## Evolutions attendues

Le projet constitue une base de travail. Les evolutions fonctionnelles
sont a definir et a realiser dans le cadre du sujet d'evaluation.
