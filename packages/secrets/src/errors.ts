export class SecretError extends Error {
  constructor(
    message: string,
    public cause?: Error
  ) {
    super(message);
    this.name = 'SecretError';
  }
}

export class SecretNotFoundError extends SecretError {
  constructor(query: string, cause?: Error) {
    super(`Secret not found: ${query}`, cause);
    this.name = 'SecretNotFoundError';
  }
}

export class SecretValidationError extends SecretError {
  constructor(message: string, cause?: Error) {
    super(`Secret validation failed: ${message}`, cause);
    this.name = 'SecretValidationError';
  }
}

export class SecretAuthenticationError extends SecretError {
  constructor(
    message: string = '1Password CLI authentication failed',
    cause?: Error
  ) {
    super(message, cause);
    this.name = 'SecretAuthenticationError';
  }
}
