export const apiStatus = (err: any): number =>
  Number(err?.statusCode ?? err?.status ?? err?.response?.status ?? 0)

export const apiErrorMessage = (err: any, fallback: string): string => {
  const status = apiStatus(err)
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) {
    return err?.data?.detail || err?.data?.message || 'You do not have access to this resource.'
  }
  return err?.data?.detail || err?.data?.message || fallback
}
