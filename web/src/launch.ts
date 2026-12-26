// Imported before the app so the address is clean when the router first reads it.
// The starter opens /?launch=1. Removing it means a page reload does not replay the welcome.
const address = new URL(location.href)

export const launching = address.searchParams.has('launch')

if (launching) {
  address.searchParams.delete('launch')
  history.replaceState(null, '', address)
}
