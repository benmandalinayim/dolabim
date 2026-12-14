import { markBackedUp } from '../data/backup'

/** Hand the backup to the OS share sheet (iOS: "Dosyalar'a Kaydet") or download it. */
export async function saveBackupFile(blob: Blob): Promise<void> {
  const name = `dolabim-yedek-${new Date().toISOString().slice(0, 10)}.zip`
  const file = new File([blob], name, { type: 'application/zip' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Dolabım yedeği' })
      markBackedUp()
    } catch (e) {
      if ((e as Error).name !== 'AbortError') throw e
    }
    return
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  markBackedUp()
}
