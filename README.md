# Campus Compass — JUST EduPortal

A faculty and course portal for Jashore University of Science and Technology (JUST). Students and teachers can browse faculty members, track syllabus progress, and share course reviews.

## Tech Stack

- **Frontend:** Vite 5, React 18, TypeScript, Tailwind CSS, shadcn/ui, React Router, TanStack Query
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security, REST API)
- **Hosting:** Vercel

## Local Development

Requirements: Node.js 18+ and npm.

```sh
git clone https://github.com/AbdullahAlMahmudAdib/Campus-compass.git
cd Campus-compass
npm install
npm run dev
```

The dev server runs at `http://localhost:8080`.

### Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_PROJECT_ID="your-project-id"
VITE_SUPABASE_URL="https://your-project-id.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key"
```

### Database

SQL migrations live in `supabase/migrations/`. Apply them to your Supabase project in filename order.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — build for production (`dist/`)
- `npm run preview` — preview the production build
- `npm run lint` — run ESLint

## Roles

- `@student.just.edu.bd` → student (normal)
- `@just.edu.bd` → teacher
- `admin@just.edu.bd` → super admin

Teachers can request an admin role, which existing admins can approve or reject from the Admin Panel.

## Deployment

The app is deployed on Vercel. `vercel.json` configures SPA rewrites so client-side routes work on reload.

Live URL: https://campus-compass-ze21.vercel.app
