const studentOnlyPaths = new Set(['/dashboard', '/profile'])

export function getStudentRouteReturnState(location) {
  return {
    from: {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
    },
  }
}

export function getPostLoginDestination(from) {
  const pathname = typeof from?.pathname === 'string'
    ? from.pathname.replace(/\/+$/, '') || '/'
    : ''

  if (!studentOnlyPaths.has(pathname)) return '/dashboard'

  return {
    pathname,
    search: typeof from.search === 'string' ? from.search : '',
    hash: typeof from.hash === 'string' ? from.hash : '',
  }
}
