import { href } from './content'

// Photographs are served from <base>photos/ (the server's protected photos/ folder; locally
// public/photos, a gitignored link to .origo-site-runtime/photos). They never enter git.
// `widths` are the real pixel widths of the files <name>-<w>.jpg, so srcset never claims a size
// that was upscaled (feedback plan 2026-12-15b, item 11). Lifted out of Home.tsx for /church/ and /story/.
export const photo = (name: string, widths: number[] = [1000, 2000]) => ({
  src: href(`/photos/${name}-${widths[0]}.jpg`),
  srcSet: widths.map((w) => `${href(`/photos/${name}-${w}.jpg`)} ${w}w`).join(', '),
})
