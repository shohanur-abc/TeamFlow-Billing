import 'dotenv/config';
import type { Knex } from 'knex';
import { createDatabaseConfig } from './src/database/database.config';

const config: Knex.Config = {
    ...createDatabaseConfig(process.env.DATABASE_URL ?? ''),
    migrations: {
        directory: './knex/migrations',
    },
    seeds: {
        directory: './knex/seeds',
    },
};

export default config;
