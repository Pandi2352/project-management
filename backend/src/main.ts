import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable Global Validation Pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Enable CORS for frontend application (port 7000)
  app.enableCors({
    origin: 'http://localhost:7000',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Configure Swagger Documentation OpenAPI
  const config = new DocumentBuilder()
    .setTitle('SprintIQ API')
    .setDescription('Backend APIs for SprintIQ Project Management System')
    .setVersion('1.0')
    .addTag('Health Check')
    .addTag('Auth')
    .addTag('Invitations')
    .addTag('Users')
    .addTag('Profile')
    .addTag('Roles')
    .addTag('Permissions')
    .addTag('Projects')
    .addTag('Epics')
    .addTag('Stories')
    .addTag('Sprints')
    .addTag('Settings')
    .addTag('Contacts')
    .addTag('Teams')
    .addBearerAuth()
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Resolve config service and bind port
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 5000;

  await app.listen(port);
  console.log(`🚀 SprintIQ backend is running on: http://localhost:${port}`);
  console.log(`📝 Swagger API documentation available at: http://localhost:${port}/api/docs`);
}
bootstrap();
