export abstract class DomainException extends Error {
  public readonly code: string;

  protected constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = new.target.name;
  }
}

export class ValidationDomainException extends DomainException {
  constructor(message: string, code = 'DOMAIN_VALIDATION_ERROR') {
    super(code, message);
  }
}

export class EntityNotFoundDomainException extends DomainException {
  constructor(entity: string, identifier: string) {
    super('ENTITY_NOT_FOUND', `${entity} (${identifier}) was not found.`);
  }
}

export class ConflictDomainException extends DomainException {
  constructor(message: string, code = 'DOMAIN_CONFLICT') {
    super(code, message);
  }
}

export class UnauthorizedDomainException extends DomainException {
  constructor(message = 'Authentication failed.', code = 'UNAUTHORIZED') {
    super(code, message);
  }
}

export class ForbiddenDomainException extends DomainException {
  constructor(message = 'You do not have permission to perform this action.', code = 'FORBIDDEN') {
    super(code, message);
  }
}
