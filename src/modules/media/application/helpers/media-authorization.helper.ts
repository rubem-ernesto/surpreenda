import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import {
  EntityNotFoundDomainException,
  ForbiddenDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { MediaUpload } from '../../domain/entities/media-upload.entity';
import {
  MediaCatalogAccessPort,
  MediaProductStoreInfo,
} from '../ports/media-catalog-access.port';

export async function assertActorCanManageProductMedia(
  actor: AccessTokenClaims,
  productId: string,
  catalogAccess: MediaCatalogAccessPort,
): Promise<MediaProductStoreInfo> {
  const product = await catalogAccess.findProductWithStore(productId);
  if (!product) {
    throw new EntityNotFoundDomainException('Product', productId);
  }

  if (actor.actorType === 'ADMIN') {
    return product;
  }

  if (actor.actorType === 'USER' && product.ownerUserId === actor.sub) {
    return product;
  }

  throw new ForbiddenDomainException(
    'You do not have permission to manage media for this product.',
    'MEDIA_FORBIDDEN',
  );
}

export async function assertActorCanAccessUpload(
  actor: AccessTokenClaims,
  upload: MediaUpload,
  catalogAccess: MediaCatalogAccessPort,
): Promise<void> {
  if (actor.actorType === 'ADMIN') {
    return;
  }

  if (upload.productId) {
    const product = await catalogAccess.findProductWithStore(upload.productId);
    if (product && product.ownerUserId === actor.sub) {
      return;
    }
    throw new ForbiddenDomainException(
      'You do not have permission to access this media upload.',
      'MEDIA_FORBIDDEN',
    );
  }

  if (upload.storeId) {
    const store = await catalogAccess.findStoreOwner(upload.storeId);
    if (store && store.ownerUserId === actor.sub) {
      return;
    }
    throw new ForbiddenDomainException(
      'You do not have permission to access this media upload.',
      'MEDIA_FORBIDDEN',
    );
  }

  if (
    upload.requestedByActorType === actor.actorType &&
    upload.requestedById === actor.sub
  ) {
    return;
  }

  throw new ForbiddenDomainException(
    'You do not have permission to access this media upload.',
    'MEDIA_FORBIDDEN',
  );
}
