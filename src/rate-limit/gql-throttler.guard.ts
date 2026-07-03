import { ExecutionContext, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { ThrottlerGuard } from '@nestjs/throttler';

type RequestResponse = {
  req: Record<string, any>;
  res: Record<string, any>;
};

@Injectable()
export class GqlThrottlerGuard extends ThrottlerGuard {
  getRequestResponse(context: ExecutionContext): RequestResponse {
    const gqlContext = GqlExecutionContext.create(context);
    const requestContext = gqlContext.getContext<RequestResponse>();
    return { req: requestContext.req, res: requestContext.res };
  }
}
