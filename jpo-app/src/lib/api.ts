/**
 * Adresse du back : le SEUL endroit du front où elle est définie.
 *
 * En local, rien à faire. À l'hébergement, définir la variable NEXT_PUBLIC_API_URL
 * (ex. https://api.mon-site.fr, sans « /api ») AVANT « npm run build » : Next.js l'inscrit
 * dans le site au moment du build.
 */
const SERVER_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(/\/+$/, "");

export const API_URL = `${SERVER_URL}/api`;
