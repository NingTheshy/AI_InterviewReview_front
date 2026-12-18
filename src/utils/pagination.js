export const DEFAULT_PAGE_SIZE = 10
export const PAGE_SIZE_OPTIONS = Object.freeze([10, 20, 50])

export function createPaginationState() {
  return { page: 1, size: DEFAULT_PAGE_SIZE, total: 0 }
}
