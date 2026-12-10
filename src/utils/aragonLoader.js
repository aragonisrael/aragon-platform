export const ARAGON_ENTRY_LOADER_FLAG = 'aragon-show-entry-loader'

export function markAragonEntryLoader() {
  try {
    sessionStorage.setItem(ARAGON_ENTRY_LOADER_FLAG, '1')
  } catch {
    // ignore
  }
}

export function consumeAragonEntryLoader() {
  try {
    if (sessionStorage.getItem(ARAGON_ENTRY_LOADER_FLAG) === '1') {
      sessionStorage.removeItem(ARAGON_ENTRY_LOADER_FLAG)
      return true
    }
  } catch {
    // ignore
  }
  return false
}
