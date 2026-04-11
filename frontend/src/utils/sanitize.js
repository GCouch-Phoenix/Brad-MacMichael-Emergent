import DOMPurify from 'dompurify';

/**
 * Sanitize HTML content to prevent XSS attacks.
 * Allows safe HTML tags used by the WYSIWYG editor.
 */
export function sanitizeHtml(html) {
  if (!html) return '';
  // Replace non-breaking spaces with regular spaces to allow proper word wrapping
  const cleaned = html.replace(/&nbsp;/g, ' ').replace(/\u00A0/g, ' ');
  return DOMPurify.sanitize(cleaned, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'a',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4',
      'img', 'blockquote', 'pre', 'code', 'span', 'div',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'src', 'alt', 'class', 'style',
      'width', 'height', 'title', 'id',
    ],
    ADD_ATTR: ['target'],
  });
}
