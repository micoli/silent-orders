// The third person view is still being tried out.
export const canChase = import.meta.env.DEV || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
