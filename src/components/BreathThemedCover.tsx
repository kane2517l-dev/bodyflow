import { useState } from 'react';

function CoverImage({ src, alt, themeClass }: { src: string; alt: string; themeClass: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      src={src}
      alt={alt}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
      className={`${themeClass} h-full w-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

export function BreathThemedCover({ light, dark, alt }: { light: string; dark: string; alt: string }) {
  return (
    <>
      <CoverImage key={light} src={light} alt={alt} themeClass="block dark:hidden" />
      <CoverImage key={dark} src={dark} alt={alt} themeClass="hidden dark:block" />
    </>
  );
}
