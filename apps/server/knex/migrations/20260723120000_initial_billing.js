/** @param {import('knex').Knex} knex */
exports.up = async function up(knex) {
    await knex.raw('CREATE EXTENSION IF NOT EXISTS pgcrypto');

    await knex.schema.createTable('organizations', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.string('name', 255).notNullable();
        table.string('billing_email', 255).notNullable();
        table.decimal('base_price', 12, 2).notNullable();
        table.integer('included_members').notNullable();
        table.decimal('price_per_extra_member', 12, 2).notNullable();
        table.integer('included_credits').notNullable();
        table.decimal('price_per_extra_credit_unit', 12, 2).notNullable();
        table.date('billing_period_start').notNullable();
        table.date('billing_period_end').notNullable();
        table.string('subscription_status', 32).notNullable().defaultTo('active');
        table.timestamp('canceled_at', { useTz: true }).nullable();
        table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
        table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

        table.check('base_price >= 0');
        table.check('included_members >= 0');
        table.check('price_per_extra_member >= 0');
        table.check('included_credits >= 0');
        table.check('price_per_extra_credit_unit >= 0');
        table.check('billing_period_end >= billing_period_start');
        table.check("subscription_status in ('active', 'canceled')");
    });

    await knex.schema.createTable('organization_members', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('organization_id').notNullable()
            .references('id').inTable('organizations').onDelete('CASCADE');
        table.string('name', 255).notNullable();
        table.string('email', 255).notNullable();
        table.string('status', 16).notNullable().defaultTo('active');
        table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
        table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

        table.check("status in ('active', 'inactive')");
        table.unique(['organization_id', 'email'], {
            indexName: 'organization_members_org_email_unique',
        });
        table.index(['organization_id', 'status']);
    });

    await knex.schema.createTable('credit_usage', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('organization_id').notNullable()
            .references('id').inTable('organizations').onDelete('CASCADE');
        table.integer('amount').notNullable();
        table.string('source', 255).notNullable();
        table.string('reference_id', 255).notNullable();
        table.timestamp('event_timestamp', { useTz: true }).notNullable();
        table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

        table.check('amount > 0');
        table.unique(['organization_id', 'reference_id'], {
            indexName: 'credit_usage_org_ref_unique',
        });
        table.index(['organization_id', 'event_timestamp']);
    });

    await knex.schema.createTable('addons', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.string('slug', 100).notNullable().unique();
        table.string('name', 255).notNullable();
        table.text('description').notNullable();
        table.decimal('monthly_price', 12, 2).notNullable();
        table.boolean('is_active').notNullable().defaultTo(true);
        table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
        table.check('monthly_price >= 0');
    });

    await knex.schema.createTable('organization_addons', (table) => {
        table.uuid('organization_id').notNullable()
            .references('id').inTable('organizations').onDelete('CASCADE');
        table.uuid('addon_id').notNullable()
            .references('id').inTable('addons').onDelete('CASCADE');
        table.timestamp('installed_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
        table.primary(['organization_id', 'addon_id']);
    });

    await knex.schema.createTable('invoices', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('organization_id').notNullable()
            .references('id').inTable('organizations').onDelete('CASCADE');
        table.date('billing_period_start').notNullable();
        table.date('billing_period_end').notNullable();
        table.decimal('subtotal', 12, 2).notNullable();
        table.decimal('total', 12, 2).notNullable();
        table.string('currency', 3).notNullable().defaultTo('USD');
        table.string('status', 32).notNullable().defaultTo('issued');
        table.timestamp('issued_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
        table.timestamp('due_at', { useTz: true }).notNullable();

        table.check('subtotal >= 0');
        table.check('total >= 0');
        table.check("status in ('issued')");
        table.unique(
            ['organization_id', 'billing_period_start', 'billing_period_end'],
            { indexName: 'invoices_org_period_unique' },
        );
        table.index(['organization_id', 'billing_period_start']);
    });

    await knex.schema.createTable('invoice_items', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('invoice_id').notNullable()
            .references('id').inTable('invoices').onDelete('CASCADE');
        table.string('type', 32).notNullable();
        table.string('description', 255).notNullable();
        table.integer('quantity').notNullable();
        table.decimal('unit_amount', 12, 2).notNullable();
        table.decimal('amount', 12, 2).notNullable();
        table.jsonb('metadata').notNullable().defaultTo('{}');
        table.integer('sort_order').notNullable();

        table.check('quantity >= 0');
        table.check('unit_amount >= 0');
        table.check('amount >= 0');
        table.check("type in ('base', 'member_overage', 'credit_overage', 'addon')");
        table.index(['invoice_id', 'sort_order']);
    });
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
    await knex.schema.dropTableIfExists('invoice_items');
    await knex.schema.dropTableIfExists('invoices');
    await knex.schema.dropTableIfExists('organization_addons');
    await knex.schema.dropTableIfExists('addons');
    await knex.schema.dropTableIfExists('credit_usage');
    await knex.schema.dropTableIfExists('organization_members');
    await knex.schema.dropTableIfExists('organizations');
};
