# PRD: Councilman Brad MacMichael Website & CMS

## Original Problem Statement
Build a modern, responsive personal website for Geneva, Ohio City Councilman Brad MacMichael, featuring a user-friendly Content Management System (CMS). This is NOT an official city website but a personal site to connect with citizens.

## Architecture
- **Backend**: FastAPI + MongoDB + JWT Auth + Emergent Object Storage
- **Frontend**: React 19 + Tailwind CSS (custom design system) + Shadcn UI + React Router
- **Fonts**: Cormorant Garamond (serif headings), Outfit (sans-serif body)
- **Colors**: Purple #996699, Gray #D1D1D6, Soft White #F5F5F7, Text #2E2E33

## User Personas
1. **Public Visitor**: Geneva residents visiting the site for community info, events, blog posts
2. **Admin (Councilman Brad)**: Managing content via the CMS admin panel

## Core Requirements
- Public pages: Home, About Brad, Blog, Events, Resources, Photos, Contact Brad
- Blog with tagging (6 categories), WYSIWYG editor
- Event calendar with date/time/location
- Photo galleries with Emergent Object Storage
- Contact form (stored in DB, no email yet)
- CMS admin panel with full CRUD for all content
- Hero images manageable via CMS
- Responsive, mobile-first design

## What's Been Implemented (April 11, 2026)
### Backend
- JWT authentication (admin login/logout/refresh)
- Blog CRUD with tagging
- Event CRUD
- Gallery CRUD
- Photo upload/serve via Emergent Object Storage
- Resource CRUD
- Contact form submission storage
- Site settings management (hero images, page content)
- Admin seeding with sample data (3 blogs, 3 events, 3 resources)

### Frontend - Public Pages
- Homepage with hero, 3 recent events, 2 recent blog posts
- About Brad page with CMS-editable content
- Blog listing with tag filtering, blog post detail page
- Events page with Shadcn calendar component
- Resources page with external links
- Photos page with gallery masonry layout and lightbox
- Contact Brad page with form

### Frontend - Admin CMS
- Admin login page
- Dashboard with stats
- Blog management with WYSIWYG editor (React Quill)
- Event management
- Photo repository and gallery management
- Resource management
- Contact message viewer with read/unread
- Site settings (hero images, page content for all pages)

## Testing Results
- Backend: 87.5% (21/24 tests passed)
- Frontend: 100% (all major features working)
- Integration: 100%

## Prioritized Backlog

### P0 (Critical)
- None remaining

### P1 (High)
- Email delivery for contact form submissions (SendGrid/Resend)
- Level 2 menu/navigation management in CMS
- Advanced blog photo insertion (from repository with alignment options)

### P2 (Medium)
- Photo gallery insertion into blog posts
- Event details with hyperlink support in additional details
- External link indicator symbol on Resources page
- Anchor tag support in blog WYSIWYG editor
- Blog "view all prior blogs" pagination

### P3 (Low)
- WCAG accessibility audit and improvements
- SEO optimization (meta tags, structured data)
- Lazy-loaded images optimization
- README with run instructions
