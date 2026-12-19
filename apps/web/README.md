# MOZART Lecture : interface web

Interface et BFF de MOZART Lecture : Next.js 16.5, Tailwind CSS 4.3, shadcn/ui (Radix).
Seul le serveur Next.js parle à la passerelle (`GATEWAY_URL`, `http://localhost:8080` par
défaut). Voir `docs/PRD.md` et le skill `nextjs-frontend-mozart` à la racine du dépôt.

## Lancer

```bash
npm install
npm run dev     # http://localhost:3000
```

## Vérifier

```bash
npm run lint
npm run build
npm test        # thème : couleurs imposées et contrastes WCAG AA
```

## Organisation

- `app/` : pages (App Router), `layout.tsx` commun, thème dans `globals.css`.
- `components/` : en-tête, pied de page ; `components/ui/` : composants shadcn/ui.
- `lib/utils.ts` : `cn()` pour composer les classes.
- `tests/` : tests exécutés par `node --test`.

Le thème sombre suit la préférence du système d'exploitation.
