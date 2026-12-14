import { useEffect, useState } from 'react'

export function useHtmlImage(blob: Blob | null | undefined): HTMLImageElement | undefined {
  const [img, setImg] = useState<HTMLImageElement>()
  useEffect(() => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const el = new Image()
    el.onload = () => setImg(el)
    el.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return img
}
