// A debugging tool: on the dev server, or a build served from this machine.
export const canExportGame = import.meta.env.DEV || ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname)
