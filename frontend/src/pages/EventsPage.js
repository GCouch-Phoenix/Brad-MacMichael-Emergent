import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Calendar as CalIcon, MapPin, Clock } from 'lucide-react';
import { Calendar } from '../components/ui/calendar';
import { format } from 'date-fns';
import HeroSection from '../components/HeroSection';
import { getPageHeroUrl } from '../utils/heroUtils';
import { sanitizeHtml } from '../utils/sanitize';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const EVENT_DATE_STYLE = { backgroundColor: '#996699', color: 'white', borderRadius: '50%' };

export default function EventsPage() {
  const [settings, setSettings] = useState(null);
  const [events, setEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
    axios.get(`${API}/events?limit=100`).then(r => setEvents(r.data.events || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const eventDates = useMemo(() => events.map(e => new Date(e.date + 'T12:00:00')), [events]);
  const calendarModifiers = useMemo(() => ({ event: eventDates }), [eventDates]);
  const calendarModifiersStyles = useMemo(() => ({ event: EVENT_DATE_STYLE }), []); // eslint-disable-line react-hooks/exhaustive-deps -- EVENT_DATE_STYLE is a module-level constant
  const filteredEvents = selectedDate
    ? events.filter(e => e.date === format(selectedDate, 'yyyy-MM-dd'))
    : events;

  const heroUrl = getPageHeroUrl(settings, 'events');

  return (
    <div data-testid="events-page">
      {heroUrl && <HeroSection imageUrl={heroUrl} title="Events" subtitle="Stay informed about what's happening in Geneva" />}
      <section className="max-w-7xl mx-auto px-8 md:px-16 lg:px-24 py-12 md:py-20">
        {!heroUrl && <h1 data-testid="events-heading" className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light text-brand-text tracking-tight mb-4">Events</h1>}
        {settings?.events_intro && (
          <div className="font-body text-base md:text-lg text-brand-text-muted mb-10 max-w-2xl blog-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(settings.events_intro) }} />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Calendar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sticky top-24">
              <h3 className="font-heading text-lg font-medium text-brand-text mb-4">Event Calendar</h3>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => setSelectedDate(date === selectedDate ? null : date)}
                modifiers={calendarModifiers}
                modifiersStyles={calendarModifiersStyles}
                className="rounded-xl"
              />
              {selectedDate && (
                <button
                  data-testid="clear-date-filter"
                  onClick={() => setSelectedDate(null)}
                  className="mt-3 font-body text-xs text-brand-purple hover:underline w-full text-center"
                >
                  Clear date filter
                </button>
              )}
            </div>
          </div>

          {/* Event List */}
          <div className="lg:col-span-2 space-y-6">
            {filteredEvents.length === 0 && (
              <p className="text-center font-body text-brand-text-muted py-12">
                {selectedDate ? 'No events on this date.' : 'No upcoming events.'}
              </p>
            )}
            {filteredEvents.map((event, i) => {
              const isPurple = i % 2 === 1;
              return (
              <div
                key={event.id}
                data-testid={`event-item-${i}`}
                className={`rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(153,102,153,0.12)] transition-all duration-300 p-8 ${isPurple ? 'bg-brand-purple' : 'bg-white'}`}
              >
                <div className="flex flex-wrap items-center gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <CalIcon size={16} className={isPurple ? 'text-white/80' : 'text-brand-purple'} />
                    <span className={`font-body text-sm font-medium ${isPurple ? 'text-white' : 'text-brand-text'}`}>
                      {event.date ? format(new Date(event.date + 'T12:00:00'), 'EEEE, MMMM d, yyyy') : ''}
                    </span>
                  </div>
                  {event.time && (
                    <div className="flex items-center gap-2">
                      <Clock size={14} className={isPurple ? 'text-white/60' : 'text-brand-text-muted'} />
                      <span className={`font-body text-sm ${isPurple ? 'text-white/80' : 'text-brand-text-muted'}`}>{event.time}</span>
                    </div>
                  )}
                </div>
                <h3 className={`font-heading text-xl md:text-2xl font-semibold mb-2 ${isPurple ? 'text-white' : 'text-brand-text'}`}>{event.title}</h3>
                {event.location && (
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin size={14} className={isPurple ? 'text-white/60' : 'text-brand-text-muted'} />
                    <span className={`font-body text-sm ${isPurple ? 'text-white/80' : 'text-brand-text-muted'}`}>{event.location}</span>
                  </div>
                )}
                {event.details && (
                  <div className={`blog-content font-body text-sm leading-relaxed ${isPurple ? 'text-white/80' : 'text-brand-text-muted'}`} dangerouslySetInnerHTML={{ __html: sanitizeHtml(event.details) }} />
                )}
              </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
