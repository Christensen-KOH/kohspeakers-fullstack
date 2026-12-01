/// <reference path="../pb_data/types.d.ts" />

/**
 * Promotes existing VERIFIED accounts listed in KOH_ADMIN_EMAILS (comma-separated, PocketBase process env)
 * to role = "admin", and backfills role = "student" for everyone else.
 * New sign-ups are handled by pb_hooks/koh_roles.pb.js.
 */
migrate(
  (app) => {
    const raw = $os.getenv('KOH_ADMIN_EMAILS') || 'mariyas20092014@gmail.com';
    const admins = raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const records = app.findAllRecords('users');
    for (const r of records) {
      const listed = admins.includes(String(r.getString('email')).toLowerCase()) && r.getBool('verified');
      const want = listed ? 'admin' : r.getString('role') || 'student';
      if (r.getString('role') !== want) {
        r.set('role', want);
        app.saveNoValidate(r);
      }
    }
  },
  () => {
    // Role data is kept on rollback.
  },
);
