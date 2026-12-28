import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  LetterTemplateOutput,
  toLetterTemplateOutput,
} from '../mappers/catalog-output.mapper';
import {
  LETTER_TEMPLATE_REPOSITORY_PORT,
  LetterTemplateRepositoryPort,
} from '../ports/letter-template-repository.port';

@Injectable()
export class GetLetterTemplateUseCase {
  constructor(
    @Inject(LETTER_TEMPLATE_REPOSITORY_PORT)
    private readonly letterTemplateRepository: LetterTemplateRepositoryPort,
  ) {}

  public async execute(id: string): Promise<LetterTemplateOutput> {
    const template = await this.letterTemplateRepository.findById(id);
    if (!template) {
      throw new EntityNotFoundDomainException('LetterTemplate', id);
    }

    return toLetterTemplateOutput(template);
  }
}
