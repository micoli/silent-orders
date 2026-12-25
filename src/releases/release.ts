declare const __RELEASE_NAME__: string

// The tag of the release being played, `dev` outside of a deployed one.
export const currentRelease = (): string => __RELEASE_NAME__

// "2026.12.25.01-silent-falcon" is the first release of that day.
export const TAG = /^(\d{4}\.\d{2}\.\d{2})\.(\d{2})-(.+)$/

// Tags start with their date and rank, so they sort like their releases.
export const isNewer = (tag: string, than: string): boolean => tag > than

export const operationOf = (tag: string): string =>
  (TAG.exec(tag)?.[3] ?? tag)
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
