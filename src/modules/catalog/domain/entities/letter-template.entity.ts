import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';

export interface LetterTemplateProps {
  id: string;
  title: string;
  occasion: string;
  body: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class LetterTemplate {
  private constructor(private readonly props: LetterTemplateProps) {}

  public static createNew(params: {
    id: string;
    title: string;
    occasion: string;
    body: string;
    isActive?: boolean;
    now: Date;
  }): LetterTemplate {
    const title = params.title.trim();
    if (title.length < 2 || title.length > 120) {
      throw new ValidationDomainException(
        'Letter template title must be between 2 and 120 characters.',
        'INVALID_LETTER_TEMPLATE_TITLE',
      );
    }

    const occasion = params.occasion.trim();
    if (occasion.length < 2 || occasion.length > 80) {
      throw new ValidationDomainException(
        'Letter template occasion must be between 2 and 80 characters.',
        'INVALID_LETTER_TEMPLATE_OCCASION',
      );
    }

    const body = params.body.trim();
    if (body.length < 5 || body.length > 2000) {
      throw new ValidationDomainException(
        'Letter template body must be between 5 and 2000 characters.',
        'INVALID_LETTER_TEMPLATE_BODY',
      );
    }

    return new LetterTemplate({
      id: params.id,
      title,
      occasion,
      body,
      isActive: params.isActive ?? true,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: LetterTemplateProps): LetterTemplate {
    return new LetterTemplate(props);
  }

  public update(params: {
    title?: string;
    occasion?: string;
    body?: string;
    isActive?: boolean;
    now: Date;
  }): void {
    if (params.title !== undefined) {
      const title = params.title.trim();
      if (title.length < 2 || title.length > 120) {
        throw new ValidationDomainException(
          'Letter template title must be between 2 and 120 characters.',
          'INVALID_LETTER_TEMPLATE_TITLE',
        );
      }
      this.props.title = title;
    }

    if (params.occasion !== undefined) {
      const occasion = params.occasion.trim();
      if (occasion.length < 2 || occasion.length > 80) {
        throw new ValidationDomainException(
          'Letter template occasion must be between 2 and 80 characters.',
          'INVALID_LETTER_TEMPLATE_OCCASION',
        );
      }
      this.props.occasion = occasion;
    }

    if (params.body !== undefined) {
      const body = params.body.trim();
      if (body.length < 5 || body.length > 2000) {
        throw new ValidationDomainException(
          'Letter template body must be between 5 and 2000 characters.',
          'INVALID_LETTER_TEMPLATE_BODY',
        );
      }
      this.props.body = body;
    }

    if (params.isActive !== undefined) {
      this.props.isActive = params.isActive;
    }

    this.props.updatedAt = params.now;
  }

  public deactivate(now: Date): void {
    this.props.isActive = false;
    this.props.updatedAt = now;
  }

  public get id(): string {
    return this.props.id;
  }

  public get title(): string {
    return this.props.title;
  }

  public get occasion(): string {
    return this.props.occasion;
  }

  public get body(): string {
    return this.props.body;
  }

  public get isActive(): boolean {
    return this.props.isActive;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
