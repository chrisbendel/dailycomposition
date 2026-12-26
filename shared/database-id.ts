/**
 * The database's ID. Cloudflare gives us the real one when the live database is
 * created, before the first deploy. Until then this stand-in only finds the
 * local database on your computer. It's an identifier, not a secret.
 */
export const DATABASE_ID = "00000000-0000-4000-8000-000000000000";
