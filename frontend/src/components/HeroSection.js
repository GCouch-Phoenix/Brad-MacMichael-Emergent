import React from 'react';

export default function HeroSection({ imageUrl, title, subtitle }) {
  return (
    <section data-testid="hero-section" className="relative w-full overflow-hidden" style={{ maxHeight: '80vh', minHeight: '400px', height: '60vh' }}>
      <img
        src={imageUrl || 'https://images.unsplash.com/photo-1745928174599-8d3f6faf25c1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjh8MHwxfHNlYXJjaHwzfHxzbWFsbCUyMHRvd24lMjBvaGlvJTIwc3RyZWV0fGVufDB8fHx8MTc3NTg3ODg1NXww&ixlib=rb-4.1.0&q=85'}
        alt={title || 'Geneva, Ohio'}
        className="w-full h-full object-cover"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#2E2E33]/70 via-[#2E2E33]/40 to-transparent" />
      <div className="absolute inset-0 flex items-end pb-12 md:pb-20">
        <div className="max-w-7xl mx-auto px-8 md:px-16 w-full">
          {(title || subtitle) && (
            <div className="inline-block bg-[#2E2E33]/60 backdrop-blur-sm rounded-xl px-6 py-5 md:px-8 md:py-6">
              {title && (
                <h1 data-testid="hero-title" className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light text-white tracking-tight leading-none mb-2 animate-fade-in">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p data-testid="hero-subtitle" className="font-body text-base md:text-lg text-[#E5E5EA] max-w-xl animate-fade-in" style={{ animationDelay: '0.15s' }}>
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
