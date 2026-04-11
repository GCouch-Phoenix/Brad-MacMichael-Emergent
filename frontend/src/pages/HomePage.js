import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight } from 'lucide-react';
import HeroSection from '../components/HeroSection';
import { EventCard, BlogCard, SectionHeader } from '../components/HomeCards';
import { getPageHeroUrl } from '../utils/heroUtils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function HomePage() {
  const [settings, setSettings] = useState(null);
  const [events, setEvents] = useState([]);
  const [blogs, setBlogs] = useState([]);

  useEffect(() => {
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
    axios.get(`${API}/events?limit=3`).then(r => setEvents(r.data.events?.slice(0, 3) || [])).catch(() => {});
    axios.get(`${API}/blogs?limit=2`).then(r => setBlogs(r.data.blogs?.slice(0, 2) || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  return (
    <div data-testid="home-page">
      <HeroSection
        imageUrl={getPageHeroUrl(settings, 'home')}
        title="Serving Geneva, Ohio"
        subtitle="Building a stronger community through transparency, dedication, and civic engagement."
      />

      {/* Events Section */}
      <section className="px-8 md:px-16 lg:px-24 py-16 md:py-24 max-w-7xl mx-auto">
        <SectionHeader title="Upcoming Events" subtitle="Stay informed about what's happening in Geneva" linkTo="/events" linkText="View All" testId="upcoming-events-heading" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {events.map((event, i) => <EventCard key={event.id} event={event} index={i} />)}
        </div>
        <Link to="/events" data-testid="view-all-events-mobile" className="md:hidden flex items-center justify-center gap-2 mt-8 font-body text-sm text-brand-purple">
          View All Events <ArrowRight size={16} />
        </Link>
      </section>

      {/* Blog Section */}
      <section className="bg-[#D1D1D6]/30 px-8 md:px-16 lg:px-24 py-16 md:py-24">
        <div className="max-w-7xl mx-auto">
          <SectionHeader title="Latest Posts" subtitle="Thoughts and updates from Councilman MacMichael" linkTo="/blog" linkText="View All" testId="latest-posts-heading" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {blogs.map((blog, i) => <BlogCard key={blog.id} blog={blog} index={i} />)}
          </div>
          <Link to="/blog" data-testid="view-all-posts-mobile" className="md:hidden flex items-center justify-center gap-2 mt-8 font-body text-sm text-brand-purple">
            View All Posts <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
