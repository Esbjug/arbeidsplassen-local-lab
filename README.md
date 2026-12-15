## Getting Started

```bash
npm ci
npm run dev
```

### Lokal prototype

Kjør `npm run dev:mock` etter at du har installert pakkene. Åpne
[prototypeoversikten](http://127.0.0.1:3000/old/prototype) for å velge en side
eller et scenario. På hver side kan du åpne «Prototypeinnstillinger» for å
endre innlogging, samtykke og toppmeny. Nettadressen kan deles med andre som
kjører prototypen lokalt.

Mock-modusen lytter bare på `127.0.0.1` når du starter den med `dev:mock`. Den
bruker ikke ID-porten, Wonderwall eller analysesporing. Innlogging som
jobbsøker eller arbeidsgiver fører til en lokal simulering. Stillingssøk,
stillingsdetaljer, sommerjobb, CV, Min side og stillingsregistrering bruker
fiktive data. [Det lokale stillingssøket](http://127.0.0.1:3103/old/stillinger)
gjenskaper søkefeltet, filtrene, trefflista og annonsesiden fra `pam-stillingsok`
med Aksel. Det kjører i portalen uten egen backend, GitHub Packages-tilgang
til søkeappen eller en separat prosess. Rangeringen er simulert. Modusen
laster ikke eksterne ressurser i bakgrunnen. Eksterne informasjonslenker kan
fortsatt åpnes manuelt, uten å sende adressen til prototypen som referanse.

#### Valgfritt: kjør originalappen separat

Den nyere forsiden, Ung-siden og stillingssøket ligger i
[`navikt/pam-stillingsok`](https://github.com/navikt/pam-stillingsok).
Bruk Node.js 24. Oppsettet bygger avhengigheter fra offentlig kildekode
der GitHub Packages krever innlogging. Har du tilgang til pakkene for både
`@navikt` og `@nais`, kan du bruke `npm run setup:search` i stedet.

```bash
npm run setup:search:sources
npm run dev:full
```

Oppsettet henter en fast commit i `.local-search`, med sin egen Next.js-
og React-versjon. Åpne [forsiden](http://127.0.0.1:3104/),
[Ung](http://127.0.0.1:3104/ung) eller [stillingssøket](http://127.0.0.1:3104/stillinger).
Den eksisterende [prototypeoversikten](http://127.0.0.1:3104/old/prototype) ligger under
`/old`, med lenker videre til det nye søket. Hvis porten er opptatt, bruk
`npm run dev:full -- 3105` og bytt port i nettadressen. Søket viser julejobb
som standard. Start med `PROTOTYPE_XMAS=false npm run dev:full` for å skjule
julejobb i søket.

Søket har fiktive annonser og et lite sett med lokale søkefiltre og geodata.
Mocken etterligner ikke rangering eller hele produksjonsindeksen. Innlogging,
favoritter og lagring av søk er ikke koblet opp i den nyere appen. Bruk bare
fiktive data. Serverprosessen for søket tillater bare TCP-forbindelser til
de angitte lokale portene; nettleseren kan ikke laste eksterne ressurser i
bakgrunnen. `dev:mock` kjører fortsatt bare den eldre prototypen.

Kjør `npm run screens` for å ta skjermbilder ved 1 440 og 390 px. Første gang
trenger du Chromium for Playwright (`npx playwright install chromium`).
Bildene lagres under `test-results/prototype`. Legg nye sider og faste
scenarioer i `src/mock/screens.mjs` for å få dem med i oversikten og
skjermbildekjøringen. Denne kjøringen dekker den eldre prototypen under `/old`.

Kjør `npm run test:mock` for å teste mock-endepunktene og rutedekningen uten
nettleser. Bruk `SENTRY_DRY_RUN=true npm run build` for et lokalt
produksjonsbygg som ikke oppretter en release eller laster opp kildekart til
Sentry.

Prototypen bruker Aksel v8. Toppmenyen, bunnteksten og samtykkebanneret er
satt sammen av Aksel-komponenter. Forsiden og bunnteksten bruker
Arbeidsplassens opprinnelige flatefarger og logoer. Aksel-komponentene
beholder standard stiler og tilstander. Illustrasjonene i
`public/images/illustrations` er statiske SVG-er fra
[`@navikt/arbeidsplassen-react` 8.6.0](https://github.com/navikt/arbeidsplassen-design/tree/7e55faf72725734980948dc510538d4573c9ddee/src/packages/arbeidsplassen-react),
merket ISC i kildepakkens manifest.

Skjermbildene fra Playwright kan brukes som referanse i
[Redigerbare sider i Figma](https://www.figma.com/design/BfM8ay3jnPgs7HJkRZmS8n?node-id=9-20)
viser alle 73 sider og tilstander med Auto Layout, med skrivebord og mobil
side om side. Forsiden, stillingssøket og 404-siden er bygget som egne
komposisjoner. De øvrige rammene er importert fra den lokale prototypen.
Forsiden og søket bruker Aksel-instanser, og i de importerte rammene er
gjenkjente knapper byttet ut med Aksel-instanser. Andre importerte elementer
kan fortsatt være vanlige Figma-lag.

[Ny portal i Figma](https://www.figma.com/design/BfM8ay3jnPgs7HJkRZmS8n?node-id=39-20)
viser forsiden, Ung, Ung-veiviseren, søk med og uten treff, julejobber og en
fiktiv annonse. Skrivebord og mobil ligger side om side i tre seksjoner.
Rammene har redigerbare lag. Importen kobler ikke lagene til Aksel-biblioteket.
Eksporter disse visningene på nytt mens `dev:full` kjører:

```bash
npm run screens:figma -- http://127.0.0.1:3104 --full
```

Batchen ligger i `test-results/figma-export-full`.

[Skjermoversikten](https://www.figma.com/design/BfM8ay3jnPgs7HJkRZmS8n?node-id=5-312)
har nettleserbilder som visuell referanse. Kjør `npm run screens:boards` etter
`npm run screens` for å oppdatere dem lokalt i
`test-results/prototype/reference-boards`.

Mens den lokale mockserveren kjører på port 3103, lager `npm run screens:figma`
statiske HTML-eksporter i `test-results/figma-export`. Send en annen lokal
adresse som argument etter `--` hvis du bruker en annen port. Eksporten
inneholder ikke appens runtime og laster ikke eksterne ressurser. Importer
batchene med Figma MCP og `.capture-screen` som selektor. Forsiden, søket og
404-siden er utelatt fra batchene fordi de har egne komposisjoner. Ingen av
kommandoene endrer Figma-filen automatisk.

[Aksel-koblinger i Figma](https://www.figma.com/design/BfM8ay3jnPgs7HJkRZmS8n?node-id=27-20)
viser `Button` og `TextField` med de offisielle Aksel-instansene intakt.
Code Connect-malene for disse eksemplene ligger i `figma/`. De er ikke
publisert: Figma krever at de lokale eksemplene publiseres som bibliotek
før de kan kobles til kode i Dev Mode. Det delte Aksel-biblioteket er
ikke endret.

### Tests

For å kjøre tester så kan du bruke følgende kommando:

```bash
npx playwright test
```

Tester vil kjøre i github hvis en av følgende er sant:

1. Push til master/main
2. Pull request blir laget
3. Commits som innholder `run:tests`

### Tilgang til GitHub Packages

`@navikt/oasis` ligger i GitHub Packages og må installeres også for lokal
mock-modus. Bruk et GitHub-token med `read:packages` og autoriser det for
Navs organisasjon under «Configure SSO».

Legg denne linja i `~/.npmrc`, og sett `NPM_AUTH_TOKEN` i miljøet ditt:

```ini
//npm.pkg.github.com/:_authToken=${NPM_AUTH_TOKEN}
```

Ikke legg tokenet i repoet eller i Dockerfile.

### Deployment

Lyst til å teste i dev-miljøet? `feature/**` branches pushes automatisk til dev eller så kan man alternativt legge til `deploy:dev` i commit meldingen for å trigge deployment til dev. Dette vil hoppe over opprettelsen av draft release, se deploy-dev.yml fila eller [pam-deploy](https://github.com/navikt/pam-deploy/blob/master/.github/workflows/deploy-dev.yml) for mer.

### Wonderwall

Wonderwall-oppsettet er separat fra mock-modusen. Hvis du trenger et lokalt
image, kan du bygge det med GitHub-tokenet som BuildKit-secret:

```bash
docker build --secret id=optional_secret,env=NPM_AUTH_TOKEN -t arbeidsplassen-local .
```
