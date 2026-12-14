import { useBlobUrl } from '../hooks/useBlobUrl'

export function ItemImage({ blob, alt = 'Parça' }: { blob: Blob | null | undefined; alt?: string }) {
  const url = useBlobUrl(blob)
  return url ? <img src={url} alt={alt} draggable={false} /> : null
}
