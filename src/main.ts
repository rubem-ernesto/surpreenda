import 'dotenv/config';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AppModule } from './app.module';
import {
  APP_CONFIG_PORT,
  AppConfigPort,
} from './shared/application/ports/app-config.port';
import { swaggerIcon, swaggerTheme } from './shared/infrastructure/openapi/swagger-theme';
import { GlobalExceptionFilter } from './shared/infrastructure/http/domain-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const config = app.get<AppConfigPort>(APP_CONFIG_PORT);

  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.enableCors({
    origin: config.corsOrigins.length > 0 ? config.corsOrigins : false,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  if (config.nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SURPREENDA API')
      .setDescription([
        'Explore os endpoints do marketplace SURPREENDA, incluindo catálogo, lojas, carrinho e pedidos.',
        '',
        'Use o filtro para encontrar operações. Para testar rotas autenticadas, utilize **Authorize** com o token da sua conta.',
      ].join('\n'))
      .setVersion('1.0')
      .addTag('Catálogo', 'Categorias e produtos disponíveis na vitrine')
      .addTag('Uploads de mídia', 'Autorização, consulta, webhook e remoção de ficheiros')
      .addTag('Lojas', 'Lojas públicas e estimativas de envio')
      .addTag('Minhas lojas', 'Gestão das lojas do cliente')
      .addTag('Carrinho', 'Carrinho de compras')
      .addTag('Pedidos do cliente', 'Pedidos do cliente')
      .addTag('Rastreamento', 'Acompanhamento de expedições')
      .addTag('Clientes', 'Conta de cliente')
      .addTag('Destinatários', 'Destinatários e endereços')
      .addTag('Administração · Catálogo', 'Gestão administrativa do catálogo')
      .addTag('Administração · Lojas e expedições', 'Lojas e expedições administrativas')
      .addTag('Administração · Pedidos', 'Gestão administrativa de pedidos')
      .addTag('Administração · Contas', 'Contas administrativas')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);

    app.getHttpAdapter().get('/api/openapi.json', (_req: Request, res: Response) => {
      res.json(document);
    });

    const { apiReference } = await import('@scalar/nestjs-api-reference');
    app.use(
      '/api/docs',
      apiReference({
        pageTitle: 'SURPREENDA | Developer Portal',
        url: '/api/openapi.json',
        theme: 'kepler',
        layout: 'modern',
        darkMode: true,
        persistAuth: true,
        localization: { locale: 'pt' },
        defaultHttpClient: {
          targetKey: 'shell',
          clientKey: 'curl',
        },
      }),
    );

    SwaggerModule.setup('api/swagger', app, document, {
      customSiteTitle: 'SURPREENDA | Swagger UI',
      customCss: swaggerTheme,
      customfavIcon: swaggerIcon,
      swaggerOptions: {
        docExpansion: 'none',
        filter: true,
        tagsSorter: (a: string, b: string) => {
          const order = ['Catálogo', 'Lojas', 'Minhas lojas', 'Uploads de mídia', 'Carrinho',
            'Pedidos do cliente', 'Rastreamento', 'Clientes', 'Destinatários', 'Administração · Catálogo',
            'Administração · Lojas e expedições', 'Administração · Pedidos', 'Administração · Contas'];
          const rank = (tag: string) => {
            const index = order.indexOf(tag);
            return index < 0 ? order.length : index;
          };
          return rank(a) - rank(b) || a.localeCompare(b);
        },
      },
    });
  }

  await app.listen(config.port);
}

void bootstrap();
