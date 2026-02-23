declare namespace Express {
  export interface Request {
    responsePayload: Record<string, any>;
  }
}

declare module 'passport-activedirectory';

