import { useEffect, useState } from 'react';

function CoverImage({ src, alt, themeClass }: { src: string; alt: string; themeClass: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (loaded) return;
    const timer = setTimeout(() => { setFailed(true); setLoaded(true); }, 10000);
    return () => clearTimeout(timer);
  }, [loaded]);
  if (failed) return <div role={alt ? 'img' : undefined} aria-label={alt || undefined} className={`${themeClass} h-full w-full bg-orange-50 px-4 text-center text-xs text-orange-900 dark:bg-slate-800 dark:text-orange-100`}><span className="flex h-full items-center justify-center">Иллюстрация недоступна. Проверьте соединение.</span></div>;
  return (
    <img
      src={src}
      alt={alt}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => { setFailed(true); setLoaded(true); }}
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
