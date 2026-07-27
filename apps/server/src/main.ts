import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { KnexExceptionFilter } from './common/filters/knex-exception.filter';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor';

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);

    app.enableShutdownHooks();
    app.enableCors({
        origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
        methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    });
    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
            whitelist: true,
            forbidNonWhitelisted: true,
        }),
    );
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
    // Specific HTTP exceptions are handled first; the Knex filter is the final safety net.
    app.useGlobalFilters(new KnexExceptionFilter(), new HttpExceptionFilter());

    const swaggerConfig = new DocumentBuilder()
        .setTitle('TeamFlow Billing API')
        .setDescription('Organization members, usage, add-ons, and monthly invoices')
        .setVersion('1.0.0')
        .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig, {
        operationIdFactory: (_controllerKey, methodKey) => methodKey,
    });
    SwaggerModule.setup('api/docs', app, document, {
        customCssUrl: 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.min.css',
        customJs: [
            'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js',
            'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-standalone-preset.js',
        ],
    });

    await app.listen(Number(process.env.PORT ?? 5000));
}

void bootstrap();
