import 'dotenv/config';
import { knex } from 'knex';
import { createDatabaseConfig } from '../src/database/database.config';

async function main() {
    const command = process.argv[2];
    const database = knex({
        ...createDatabaseConfig(process.env.DATABASE_URL ?? ''),
        migrations: { directory: './knex/migrations' },
        seeds: { directory: './knex/seeds' },
    });

    try {
        switch (command) {
            case 'migrate': {
                const [, migrations] = await database.migrate.latest();
                console.log(`Applied ${migrations.length} migration(s)`); break;
            }
            case 'rollback': {
                const [, migrations] = await database.migrate.rollback();
                console.log(`Rolled back ${migrations.length} migration(s)`); break;
            }
            case 'seed': {
                const seeds = await database.seed.run();
                console.log(`Ran ${seeds.length} seed(s)`); break;
            }
            default:
                throw new Error('Usage: tsx scripts/database.ts <migrate|rollback|seed>');
        }
    } finally {
        await database.destroy();
    }
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
