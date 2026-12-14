/** Calls onTimeout when kick() has not been called for `ms` milliseconds. */
export function watchdog(ms: number, onTimeout: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    kick() {
      clearTimeout(timer)
      timer = setTimeout(onTimeout, ms)
    },
    stop() {
      clearTimeout(timer)
      timer = undefined
    },
  }
}
