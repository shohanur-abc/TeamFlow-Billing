import type { Knex } from 'knex';

export function createDatabaseConfig(databaseUrl: string): Knex.Config {
    if (!databaseUrl) {
        throw new Error('DATABASE_URL is required');
    }

    const url = new URL(databaseUrl);
    const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);

    return {
        client: 'pg',
        connection: {
            connectionString: databaseUrl,
            ssl: isLocal ? false : { rejectUnauthorized: false },
        },
        pool: {
            min: 0,
            max: 10,
        },
        acquireConnectionTimeout: 10_000,
    };
}
