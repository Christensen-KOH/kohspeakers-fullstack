/// <reference path="../pb_data/types.d.ts" />

/**
 * KOH Speakers server hooks (PocketBase v0.23+).
 * KOH_ADMIN_EMAILS (comma-separated, PocketBase process env) lists accounts that get role = "admin".
 * Promotion only applies to VERIFIED accounts, so nobody can claim an admin email by registering it first:
 * create admin accounts in the PocketBase dashboard with "Verified" on (or verify them by email).
 * Each handler runs in its own JS context, so helpers live inside the handlers.
 */

// New users: role defaults to "student"; listed, verified emails become "admin".
onRecordCreate((e) => {
  const admins = ($os.getenv('KOH_ADMIN_EMAILS') || 'mariyas20092014@gmail.com')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const email = String(e.record.getString('email')).toLowerCase();
  if (admins.includes(email) && e.record.getBool('verified')) e.record.set('role', 'admin');
  else if (e.record.getString('role') !== 'admin') e.record.set('role', 'student');
  e.next();
}, 'users');

// Listed users are promoted on sign-in once verified (e.g. added to KOH_ADMIN_EMAILS later).
onRecordAuthRequest((e) => {
  const admins = ($os.getenv('KOH_ADMIN_EMAILS') || 'mariyas20092014@gmail.com')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const email = String(e.record.getString('email')).toLowerCase();
  if (admins.includes(email) && e.record.getBool('verified') && e.record.getString('role') !== 'admin') {
    e.record.set('role', 'admin');
    e.app.saveNoValidate(e.record);
  }
  e.next();
}, 'users');

// Bookings created without a status start as "new".
onRecordCreate((e) => {
  if (!e.record.getString('status')) e.record.set('status', 'new');
  e.next();
}, 'bookings');
