import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{ method: string; originalUrl: string }>();
    const response = context.switchToHttp().getResponse<{ statusCode: number }>();
    const started = Date.now();

    const log = (status: number) => {
      this.logger.log(`${request.method} ${request.originalUrl} ${status} ${Date.now() - started}ms`);
    };

    return next.handle().pipe(
      tap({
        next: () => log(response.statusCode),
        error: (error: unknown) => log(error instanceof HttpException ? error.getStatus() : 500),
      }),
    );
  }
}
