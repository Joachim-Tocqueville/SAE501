# SAE501 : JPO BUT MMI, IUT de Meaux

Site de la journée portes ouvertes du BUT Métiers du Multimédia et de l’Internet.

| Dossier | Contenu |
| --- | --- |
| `jpo-app` | Le site (front) : Next.js, React, TypeScript, CSS classique |
| `jpo-back` | L’API (back) : Spring Boot, Java 21, MariaDB |
| `postman` | Requêtes Postman pour tester l’API |

## Démarrer le projet

Il faut Node.js, Java 21 et MariaDB (par exemple avec Wamp) sur le port 3307, utilisateur `root` sans mot de passe. Pour un autre port, définir la variable `DB_PORT`. La base `jpo` et ses tables sont créées automatiquement.

### 1. Le back

Depuis le dossier `jpo-back` :

```powershell
.\mvnw.cmd spring-boot:run
```

L’API répond sur `http://localhost:8080`. En local, un compte admin est créé au premier démarrage : `admin@jpo.fr` / `admin1234`.

### 2. Le front

Dans un second terminal, depuis le dossier `jpo-app` :

```bash
npm install
npm run dev
```

Le site est disponible sur [http://localhost:3000](http://localhost:3000).

### 3. Les mails (pour tester l’inscription)

Le mail de confirmation est envoyé sur le port 1025. Lancer [Mailpit](https://mailpit.axllent.org/) pour le recevoir, puis le lire sur [http://localhost:8025](http://localhost:8025).

## Organisation du front

```text
jpo-app/src/
├── app/                    # Routes et layouts Next.js (App Router)
├── components/
│   ├── admin/              # Écrans du dashboard admin
│   ├── campus/             # Page campus
│   ├── formation/          # Page formation
│   ├── games/              # Mini-jeux
│   ├── home/               # Page d’accueil
│   ├── info/               # Page informations
│   ├── itinerary/          # Composition d’itinéraire
│   ├── layout/             # En-tête et pied de page partagés
│   ├── parcours/           # Plan 3D de l’IUT et parcours du visiteur
│   ├── presence/           # Présence et avis par QR code
│   ├── programme/          # Programme et inscription aux ateliers
│   ├── questionnaire/      # Questionnaire de satisfaction
│   ├── registration/       # Inscription et connexion
│   ├── ui/                 # Composants simples réutilisables
│   └── virtual-visit/      # Visite virtuelle
├── content/                # Contenu des jeux (vrai ou faux)
├── lib/                    # Appels à l’API, session, fonctions partagées
└── styles/                 # Styles globaux, accueil et autres pages
```

Les pages restent dans `src/app` afin que Next.js crée automatiquement leurs URL. Les composants partagés vont dans `components/ui` ou `components/layout`. Un composant propre à une fonctionnalité est rangé dans le dossier correspondant.

Le formulaire d’inscription transmet les données de compte à l’API (route `/api/auth/inscription`). Le questionnaire de satisfaction est anonyme et envoyé à `/api/questionnaire` ; ses résultats sont dans le dashboard.

## Organisation du back

```text
jpo-back/src/main/java/com/TDB_GRP4/jpo/
├── config/                 # Sécurité et configuration
├── controller/             # Routes de l’API
├── dto/                    # Données reçues et renvoyées par l’API
├── exception/              # Gestion des erreurs
├── modele/                 # Tables de la base
├── repository/             # Accès à la base
└── service/                # Règles métier
```

## Hébergement

Hébergement, définir ces variables d’environnement :

| Variable | Où | Valeur |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | front, **avant** `npm run build` | adresse du back, ex. `https://api.mon-site.fr` |
| `JPO_URL_FRONT` | back | adresse du site, ex. `https://mon-site.fr` |
| `JPO_URL_BACK` | back | adresse du back, ex. `https://api.mon-site.fr` |
| `JPO_JWT_SECRET` | back | secret d’au moins 32 caractères, obligatoire |
| `JPO_ADMIN_EMAIL`, `JPO_ADMIN_PASSWORD` | back | compte admin créé au premier démarrage |
| `JPO_MAIL_HOST`, `JPO_MAIL_PORT`, `JPO_MAIL_USERNAME`, `JPO_MAIL_PASSWORD` | back | serveur d’envoi des mails |
| `JPO_MAIL_SECURISE` | back | `true` : connexion chiffrée au serveur d’envoi |
| `JPO_MAIL_FROM` | back | adresse d’expéditeur, validée chez le service d’envoi |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | back | base de données |
| `SPRING_JPA_DATABASE_PLATFORM` | back, **seulement avec TiDB** | `org.hibernate.community.dialect.TiDBDialect` |

Le back se lance avec `jpo-back/Dockerfile`, qui règle aussi l’heure de Paris. Avec TiDB, ne pas oublier `SPRING_JPA_DATABASE_PLATFORM` : sans elle, les doublons (même e-mail, même atelier) ne sont plus bloqués par la base.

Les adresses s’écrivent sans `/` à la fin. Les QR codes contiennent l’adresse du site : les imprimer après avoir réglé `JPO_URL_FRONT`.

## Vérifications

Front, depuis `jpo-app` :

```bash
npm run lint
npm run build
```

Back, depuis `jpo-back` :

```powershell
.\mvnw.cmd test
```
