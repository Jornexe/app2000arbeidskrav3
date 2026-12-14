<img src="assets/icon.svg" width="64" height="64" alt="">

# Turbibliotek for Turistforeningen i Utopia

De tre arbeidskravene følger én tabell, `turruter`, fra Express-ruter til database og React-klient. Hver rad har en generert ID, turnavn, område, vanskelighetsgrad og lengde i kilometer. Lengdene på de tre eksempelrutene er omtrentlige.

## Kjør løsningen

Bruk Node.js 22.13 eller nyere med npm. Kjør fra prosjektmappen.

```sh
cd tjener
npm ci
npm start
```

Åpne [localhost:3030](http://localhost:3030). Oppstarten bygger klienten og starter Express på port 3030. Legg til en tur, søk etter navnet, rediger lengden og last siden på nytt for å se den lagrede endringen. Velg **Slett** for å fjerne turen. Språkmenyen bytter mellom norsk og engelsk.

## Arbeidskravene

1. **REST API.** Kjør `npm start -- --minne` for å teste rutene mot en midlertidig database. Hver oppstart gir nye eksempeldata. Åpne [turruter.http](tjener/turruter.http) i VS Code med REST Client og kjør forespørslene i rekkefølge. Opprettingskallet leverer ID-en som de neste kallene bruker.
2. **Database.** Vanlig `npm start` bruker SQLite og oppretter `tjener/data/turapp.sqlite` ved første kjøring. Endringer og slettinger beholdes etter omstart. Stopp tjeneren med Ctrl+C før du bytter kjøremodus.
3. **Frontend og backend.** React-klienten bruker Fetch til å hente og vedlikeholde turruter via API-et. Søk og filtrering etter vanskelighetsgrad skjer i klienten. Grensesnittet bruker react-i18next og tilpasser seg skjermbredden.

| Metode | Rute | Resultat |
| --- | --- | --- |
| GET | `/api/turruter` | Alle turruter (200) |
| GET | `/api/turruter/:id` | Én turrute (200) |
| POST | `/api/turruter` | Opprettet turrute (201) og Location-header |
| PUT | `/api/turruter/:id` | Oppdatert turrute (200) |
| DELETE | `/api/turruter/:id` | Tom respons (204) |

POST og PUT krever JSON med feltene `navn`, `omrade`, `grad` (lett, middels eller krevende) og `km` (et positivt tall). Ugyldige felt gir 400. En ukjent, gyldig ID gir 404.

Kjør `npm test` fra `tjener` for å teste CRUD over HTTP, validering og lagrede data i en separat testdatabase.

Fjellfoto fra [Unsplash](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b).
