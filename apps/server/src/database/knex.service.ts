import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { knex, type Knex } from 'knex';
import { createDatabaseConfig } from './database.config';

@Injectable()
export class KnexService
    implements OnModuleInit, OnModuleDestroy {
    readonly connection: Knex;

    constructor(config: ConfigService) {
        const databaseUrl =
            config.getOrThrow<string>('DATABASE_URL');

        this.connection = knex(
            createDatabaseConfig(databaseUrl),
        );
    }

    async onModuleInit(): Promise<void> {
        await this.connection.raw('SELECT 1');
        console.log('Database connection established');
    }

    async onModuleDestroy(): Promise<void> {
        await this.connection.destroy();
    }
}