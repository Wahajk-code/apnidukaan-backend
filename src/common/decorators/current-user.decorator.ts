import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { JwtAccessPayload } from '../../auth/types/jwt-payload.type';

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): JwtAccessPayload => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user: JwtAccessPayload }>();
    return request.user;
  },
);
