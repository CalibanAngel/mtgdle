import { NestFactory, Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import 'reflect-metadata';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import {
  ClassSerializerInterceptor,
  ConsoleLogger,
  Logger,
  ValidationPipe,
} from '@nestjs/common';
import { Configuration } from './config/config';
import { DomainExceptionFilter } from './error/domain-exception.filter';
import { TypeormToDomainInterceptor } from './error/typeorm-to-domain.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger(),
  });

  if (process.env.TRUSTED_PROXY_IP) {
    app.set('trust proxy', process.env.TRUSTED_PROXY_IP);
  } else if (process.env.TRUST_LOCAL_PROXY === 'true') {
    app.set('trust proxy', 'loopback');
  }

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Mtgdle')
    .setDescription('The mtgdle API description')
    .setVersion('1.0')
    .addCookieAuth(
      'mtgdle_admin',
      { type: 'apiKey', in: 'cookie' },
      'admin-session',
    )
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        description:
          'Technical administrator token; does not represent player accounts.',
      },
      'admin',
    )
    .build();

  const swaggerFactory = () => SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('api', app, swaggerFactory);

  const reflector = app.get(Reflector);

  app.useGlobalPipes(new ValidationPipe());
  app.useGlobalInterceptors(
    new TypeormToDomainInterceptor(reflector),
    new ClassSerializerInterceptor(reflector),
  );
  app.useGlobalFilters(new DomainExceptionFilter());

  const configHttp = app
    .get<ConfigService<Configuration>>(ConfigService)
    .getOrThrow('http', { infer: true });

  app.enableCors({
    origin: [`http://${configHttp.front_host}:${configHttp.front_port}`],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true, // only if you send cookies/auth headers cross-origin
  });

  await app.listen(
    configHttp.api_port ?? 3000,
    process.env.API_BIND_HOST || '0.0.0.0',
  );

  const logger = new Logger('bootstrap');

  logger.log(
    `Swagger can be found at http://${configHttp.api_host}:${configHttp.api_port}/api`,
  );
}
void bootstrap();
