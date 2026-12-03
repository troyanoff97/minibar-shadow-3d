/** Returns a local public resource URL that respects the GitHub Pages subpath. */
export function assetUrl(relativePath: string): string {
  const path = relativePath.trim().replace(/^\/+/, '');

  if (!path || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path) || path.includes('\\')) {
    throw new Error('assetUrl expects a non-empty relative path to a public resource.');
  }

  if (path.split('/').some((part) => part === '..' || part === '.')) {
    throw new Error('Parent-directory segments are not allowed in public resource paths.');
  }

  return `${import.meta.env.BASE_URL}${path}`;
}

/** public/media/photos/bar.webp -> mediaUrl('photos/bar.webp') */
export function mediaUrl(relativePath: string): string {
  return assetUrl(`media/${relativePath.replace(/^\/+/, '')}`);
}
