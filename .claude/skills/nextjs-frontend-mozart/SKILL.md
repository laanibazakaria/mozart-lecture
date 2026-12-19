---
name: nextjs-frontend-mozart
description: Écrire l'interface web de MOZART (apps/web) - Next.js 16, Tailwind 4, shadcn/ui, BFF
---

# Interface web de MOZART

## Créer le projet (jalon F0)

```bash
npx create-next-app@16 apps/web --yes --use-npm --disable-git --no-agent-feedback
cd apps/web
npx shadcn@latest init -b radix
npx shadcn@latest add button card input label badge table skeleton sonner dropdown-menu
```

- `create-next-app` crée `apps/web/AGENTS.md`, qui renvoie à la documentation de Next.js 16
  livrée dans `node_modules/next/dist/docs/` : lisez le guide utile avant d'écrire du code.
- `next.config.ts` : `cacheComponents: false`, car les pages de MOZART dépendent de la
  session ; `experimental.serverActions.bodySizeLimit: '3mb'`, pour importer 2 Mo de texte.
- Radix plutôt que Base UI (défaut de shadcn depuis juillet 2026) : la plupart des exemples
  publiés emploient Radix. Vérifiez l'API d'un composant dans `components/ui` avant usage.

## Next.js 16

- App Router ; composants serveur par défaut, `'use client'` seulement pour l'interactivité.
- `cookies()`, `headers()`, `params` et `searchParams` sont asynchrones : `await`.
- Le fichier `middleware.ts` s'appelle `proxy.ts` et exporte une fonction `proxy`.
- Formulaires : Server Actions (`'use server'`) et `useActionState`. Pas de route d'API
  maison, sauf `app/medias/[id]/route.ts`, qui relaie l'audio.
- Lint : `npm run lint` ; la commande `next lint` n'existe plus.

## Tailwind CSS 4 et shadcn/ui

- Pas de `tailwind.config.js` : la configuration est dans `app/globals.css`
  (`@import "tailwindcss";`, `@import "tw-animate-css";`, `@theme inline`).
- Composants dans `components/ui` : composez-les, ne les réécrivez pas ; classes
  conditionnelles avec `cn()` de `lib/utils`. Notifications : `sonner`. Icônes : `lucide-react`.
- Thème MOZART en variables OKLCH dans `globals.css`, clair et sombre : `--primary` pétrole
  #0E3B43 (boutons), `--ring` sarcelle #1F7A8C (focus), `--accent` sarcelle très clair
  #EAF2F2 (survol), et une variable `--mise-en-avant` orange #E8743B, déclarée aussi dans
  `@theme inline` (badges, statuts).

## Parler à la passerelle (BFF)

- Seul le serveur Next.js appelle la passerelle, à l'adresse `GATEWAY_URL`
  (`http://localhost:8080` par défaut), variable sans préfixe `NEXT_PUBLIC_`. En partie 6,
  c'est la passerelle simulée (`node scripts/passerelle-simulee.mjs`) ; en partie 7, la vraie.
  Le code ne change pas : seul le contrat compte.
- `lib/api/types.ts` : types recopiés de `docs/contrats/api.md`. `lib/api/client.ts` : une
  fonction par route, avec `fetch`, `cache: 'no-store'`, `AbortSignal.timeout(5000)`, un
  `x-request-id` et le jeton du cookie. Les pages n'appellent que ces fonctions.
- Erreurs : une classe `ErreurApi` construite à partir du Problem Details ; un message clair
  pour l'utilisateur ; une réponse 401 renvoie vers `/connexion`.
- Session : la Server Action de connexion pose le cookie `mozart_session` (`httpOnly`,
  `sameSite: 'lax'`, `secure` si `COOKIE_SECURISE=true`, `maxAge` = `expireDans`). Le
  navigateur ne voit jamais le jeton. L'utilisateur courant vient de `/api/v1/auth/moi`,
  appelé une fois par requête (`cache` de React) : ne décodez pas le jeton.
- `proxy.ts` renvoie vers `/connexion?suivant=...` toute page protégée sans cookie :
  `/livres/*/lire/*`, `/demandes`, `/enseignant/*`. La passerelle reste seule juge des droits.
- Demandes : le formulaire porte une `Idempotency-Key` (champ caché, `crypto.randomUUID()`)
  pour qu'un double clic ne crée qu'une demande. Suivi : un composant client appelle
  `router.refresh()` toutes les 2 s tant qu'une demande est en attente ou en cours.
- Audio : `<audio controls src="/medias/{mediaId}">`. La route relaie l'en-tête `Range` vers
  la passerelle, avec le jeton du cookie, et renvoie le flux, le statut (200 ou 206) et les
  en-têtes `content-type`, `content-length`, `content-range` et `accept-ranges`.

## Pages

| Route | Contenu | Accès |
|---|---|---|
| `/` | catalogue : recherche, filtre de langue, pagination | public |
| `/livres/[id]` | fiche du livre et liste des chapitres | public |
| `/livres/[id]/lire/[numero]` | texte du chapitre, boutons Résumé et Audio | connecté |
| `/demandes` | mes demandes, leur statut, le résumé ou le lecteur audio | connecté |
| `/connexion`, `/inscription` | formulaires | public |
| `/enseignant/livres` | créer une fiche, importer son texte, suivre son statut | enseignant |

## Image Docker (jalon B7)

- `next.config.ts` : `output: 'standalone'`. L'image copie `.next/standalone`, `.next/static`
  et `public`, tourne avec l'utilisateur `node` et lance `node server.js` ; Compose fournit
  `PORT`, `HOSTNAME=0.0.0.0` et `GATEWAY_URL=http://gateway:8080`.

## Qualité

- Chaque page gère quatre états : chargement (`loading.tsx`, `Skeleton`), vide, erreur
  (`error.tsx`, `not-found.tsx`) et données.
- Accessibilité : un `label` par champ, navigation au clavier, focus visible, contraste du
  niveau AA, `aria-live="polite"` pour les changements de statut.
- Mise en page lisible de 360 à 1 440 px de large ; textes de l'interface en français.
