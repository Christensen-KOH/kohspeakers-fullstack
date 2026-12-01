/// <reference path="../pb_data/types.d.ts" />

/**
 * KOH Speakers schema (PocketBase v0.23+ JS migrations).
 * Applied automatically by `pocketbase serve` (or `pocketbase migrate up`).
 */

const ADMIN = '@request.auth.collectionName = "users" && @request.auth.role = "admin"';

const autodates = () => [
  { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
  { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
];

migrate(
  (app) => {
    /* ───────────── users: role field + escalation-proof rules ───────────── */
    const users = app.findCollectionByNameOrId('users');
    users.fields.add(new SelectField({ name: 'role', values: ['student', 'admin'], maxSelect: 1 }));
    users.listRule = `id = @request.auth.id || (${ADMIN})`;
    users.viewRule = `id = @request.auth.id || (${ADMIN})`;
    // Students may never set their own role; pb_hooks fills it in ("student", or "admin" for KOH_ADMIN_EMAILS).
    users.createRule = '@request.body.role:isset = false || @request.body.role = "student"';
    users.updateRule = 'id = @request.auth.id && @request.body.role:isset = false';
    users.deleteRule = 'id = @request.auth.id';
    app.save(users);

    /* ───────────── content_items ───────────── */
    const content = new Collection({
      type: 'base',
      name: 'content_items',
      listRule: `published = true || (${ADMIN})`,
      viewRule: `published = true || (${ADMIN})`,
      createRule: ADMIN,
      updateRule: ADMIN,
      deleteRule: ADMIN,
      fields: [
        { name: 'title', type: 'text', required: true, max: 120 },
        { name: 'description', type: 'text', max: 2000 },
        { name: 'section', type: 'select', required: true, maxSelect: 1, values: ['games', 'resources'] },
        { name: 'level', type: 'select', required: true, maxSelect: 1, values: ['All Levels', 'Beginner', 'Intermediate', 'Advanced'] },
        {
          name: 'resource_type',
          type: 'select',
          required: true,
          maxSelect: 1,
          values: ['html', 'bundle', 'zip', 'pdf', 'audio', 'video', 'link'],
        },
        { name: 'price_rub', type: 'number', min: 0, onlyInt: true },
        { name: 'is_premium', type: 'bool' },
        { name: 'file', type: 'file', maxSelect: 1, maxSize: 200 * 1024 * 1024 },
        { name: 'cover', type: 'file', maxSelect: 1, maxSize: 10 * 1024 * 1024, mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'] },
        { name: 'bundle_files', type: 'file', maxSelect: 2000, maxSize: 100 * 1024 * 1024 },
        // Original relative path → stored filename (PocketBase stores files flat with random suffixes).
        { name: 'bundle_manifest', type: 'json', maxSize: 2 * 1024 * 1024 },
        { name: 'external_url', type: 'url' },
        { name: 'repo_url', type: 'url' },
        { name: 'entry_file', type: 'text', max: 500 },
        { name: 'published', type: 'bool' },
        ...autodates(),
      ],
      indexes: ['CREATE INDEX idx_content_section ON content_items (section, published, created)'],
    });
    app.save(content);

    /* ───────────── student_progress ───────────── */
    const progress = new Collection({
      type: 'base',
      name: 'student_progress',
      listRule: `user = @request.auth.id || (${ADMIN})`,
      viewRule: `user = @request.auth.id || (${ADMIN})`,
      createRule: '@request.auth.collectionName = "users" && @request.body.user = @request.auth.id',
      updateRule: 'user = @request.auth.id && (@request.body.user:isset = false || @request.body.user = @request.auth.id)',
      deleteRule: 'user = @request.auth.id',
      fields: [
        { name: 'user', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
        { name: 'content_item', type: 'relation', required: true, maxSelect: 1, collectionId: content.id, cascadeDelete: true },
        { name: 'score', type: 'number', min: 0 },
        { name: 'completed', type: 'bool' },
        ...autodates(),
      ],
      indexes: ['CREATE UNIQUE INDEX idx_progress_user_item ON student_progress (user, content_item)'],
    });
    app.save(progress);

    /* ───────────── bookings ───────────── */
    const bookings = new Collection({
      type: 'base',
      name: 'bookings',
      listRule: ADMIN,
      viewRule: ADMIN,
      createRule: '@request.body.status:isset = false || @request.body.status = "new"',
      updateRule: ADMIN,
      deleteRule: ADMIN,
      fields: [
        { name: 'tutor', type: 'text', required: true, max: 40 },
        { name: 'student_name', type: 'text', required: true, max: 120 },
        { name: 'student_email', type: 'email', required: true },
        { name: 'lesson_time', type: 'date' },
        { name: 'level', type: 'text', max: 20 },
        { name: 'goal', type: 'text', max: 2000 },
        { name: 'status', type: 'select', maxSelect: 1, values: ['new', 'contacted', 'scheduled'] },
        ...autodates(),
      ],
      indexes: ['CREATE INDEX idx_bookings_created ON bookings (created)'],
    });
    app.save(bookings);

    /* ───────────── course_access (unlocked paid modules) ───────────── */
    const access = new Collection({
      type: 'base',
      name: 'course_access',
      listRule: `user = @request.auth.id || (${ADMIN})`,
      viewRule: `user = @request.auth.id || (${ADMIN})`,
      // Payment webhooks write as superuser; admins may grant manually.
      createRule: ADMIN,
      updateRule: ADMIN,
      deleteRule: ADMIN,
      fields: [
        { name: 'user', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
        { name: 'content_item', type: 'relation', required: true, maxSelect: 1, collectionId: content.id, cascadeDelete: true },
        { name: 'payment_provider', type: 'select', required: true, maxSelect: 1, values: ['stripe', 'yookassa', 'manual'] },
        { name: 'payment_id', type: 'text', max: 255 },
        { name: 'granted_at', type: 'date' },
        ...autodates(),
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_access_user_item ON course_access (user, content_item)',
        "CREATE UNIQUE INDEX idx_access_payment ON course_access (payment_provider, payment_id) WHERE payment_id != ''",
      ],
    });
    app.save(access);
  },
  (app) => {
    for (const name of ['course_access', 'bookings', 'student_progress', 'content_items']) {
      try {
        app.delete(app.findCollectionByNameOrId(name));
      } catch (_) {}
    }
    const users = app.findCollectionByNameOrId('users');
    users.fields.removeByName('role');
    users.listRule = 'id = @request.auth.id';
    users.viewRule = 'id = @request.auth.id';
    users.createRule = '';
    users.updateRule = 'id = @request.auth.id';
    users.deleteRule = 'id = @request.auth.id';
    app.save(users);
  },
);
