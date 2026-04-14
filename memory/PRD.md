# PRD: Councilman Brad MacMichael Website & CMS

## Original Problem Statement
Build a modern, responsive personal website for Geneva, Ohio City Councilman Brad MacMichael, featuring a user-friendly Content Management System (CMS). This is NOT an official city website but a personal site to connect with citizens.

## Architecture
- **Backend**: FastAPI + MongoDB + JWT Auth (Access/Refresh tokens) + Emergent Object Storage
- **Frontend**: React 19 + Tailwind CSS (custom design system) + Shadcn UI + React Router
- **Fonts**: Merriweather (serif headings), Outfit (sans-serif body)
- **Colors**: Purple #996699, Gray #D1D1D6, Soft White #F5F5F7, Text #2E2E33

## User Personas
1. **Public Visitor**: Geneva residents visiting the site for community info, events, blog posts
2. **Admin (Councilman Brad)**: Full access + user management via CMS
3. **Editor**: Can manage all content (blogs, events, photos, resources, settings) but NOT users
4. **Viewer**: Read-only access to CMS content

## Core Requirements
- Public pages: Home, About Brad, Blog, Events, Resources, Photos, Contact Brad
- Blog with tagging (6 categories), WYSIWYG editor (custom Quill with image float support)
- Event calendar with date/time/location
- Photo galleries with Emergent Object Storage, lightbox with prev/next navigation
- Contact form (stored in DB)
- CMS admin panel with full CRUD for all content
- Hero images manageable per-page via CMS
- User management with role-based access control (Admin/Editor/Viewer)
- Forgot/Reset password (code-based: admin shares reset code with user)
- Change password (self-service for all authenticated users)
- Responsive, mobile-first design

## What's Been Implemented

### Backend
- JWT authentication (login/logout/refresh with cookie-based tokens, 24h access / 7d refresh)
- Role-based access control (`require_role` decorator on all write endpoints)
- User management CRUD (admin-only): create, list, update, delete users
- Admin password reset for users, self-service change password
- Forgot password flow with token generation + reset
- Blog CRUD with tagging
- Event CRUD
- Gallery CRUD
- Photo upload/serve via Emergent Object Storage
- Resource CRUD
- Contact form submission storage
- Site settings management (hero images, page content, welcome widget)

### Frontend - Public Pages
- Homepage with hero, welcome widget, recent events, recent blog posts
- About Brad page with CMS-editable content
- Blog listing with tag filtering, blog post detail page with photo galleries
- Events page with Shadcn calendar component
- Resources page with external links
- Photos page with gallery masonry layout and lightbox (prev/next navigation)
- Contact Brad page with form

### Frontend - Admin CMS
- Admin login page with "Forgot your password?" flow
- Dashboard with stats
- Blog management with custom WYSIWYG editor (React Quill with image float/wrap support)
- Event management
- Photo repository and gallery management
- Resource management
- Contact message viewer with read/unread
- Site settings (hero images, page content for all pages)
- User Management page (admin-only): create/edit/delete users, assign roles, reset passwords
- Change Password dialog (all authenticated users)
- Role-based sidebar navigation (admin sees everything, editor excluded from users, viewer excluded from settings + users)

## Testing Results (April 14, 2026 - iteration_2)
- Backend: 100% (28/28 tests passed)
- Frontend: 100% (all role-based access and CRUD tests passed)
- Regression: All existing CRUD endpoints verified working with role decorators
- Fixed: Timezone comparison bug in /api/auth/reset-requests
- Code quality fixes applied (April 14, 2026): hardcoded secret, React key anti-pattern, backend complexity refactoring, shared GalleryLightbox component

## Prioritized Backlog

### P0 (Critical)
- None remaining

### P1 (High)
- Email delivery for contact form submissions (SendGrid/Resend)
- Level 2 menu/navigation management in CMS

### P2 (Medium)
- Event details with hyperlink support in additional details
- External link indicator symbol on Resources page
- Anchor tag support in blog WYSIWYG editor
- Blog "view all prior blogs" pagination

### P3 (Low)
- WCAG accessibility audit and improvements
- SEO optimization (meta tags, structured data)
- Lazy-loaded images optimization
- README with run instructions
