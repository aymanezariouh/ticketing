import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RequestLoggingInterceptor } from './interceptors/request-logging.interceptor';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const validationPipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  app.useGlobalPipes(validationPipe);
  app.useGlobalInterceptors(new RequestLoggingInterceptor());
  const config = app.get(ConfigService);
  await app.listen(Number(config.get<string>('PORT') ?? 3000));
}
void bootstrap();
