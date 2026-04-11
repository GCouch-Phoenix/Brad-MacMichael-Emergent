/**
 * Get the hero image URL for a specific page from site settings.
 * Returns null if no hero image is assigned to the page.
 */
export function getPageHeroUrl(settings, pageName) {
  if (!settings?.page_heroes?.[pageName]) return null;
  const heroId = settings.page_heroes[pageName];
  const hero = (settings.hero_images || []).find(h => h.id === heroId);
  return hero?.url || null;
}

export const PAGE_NAMES = {
  home: 'Home',
  about: 'About Brad',
  blog: 'Blog',
  events: 'Events',
  resources: 'Resources',
  photos: 'Photos',
  contact: 'Contact Brad',
};
