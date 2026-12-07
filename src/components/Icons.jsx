export function ImpactIcon({ type }) {
  switch (type) {
    case 'graduation':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      );
    case 'users':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'palette':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="13.5" cy="6.5" r=".8" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".8" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".8" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".8" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.92 0 1.7-.71 1.7-1.63 0-.44-.18-.85-.46-1.16-.27-.3-.44-.71-.44-1.21 0-.92.71-1.7 1.63-1.7h2.07c3.04 0 5.5-2.46 5.5-5.5 0-5.5-4.5-9.7-10-9.7z" />
        </svg>
      );
    case 'clock':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case 'book':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case 'award':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      );
    default:
      return null;
  }
}

export function DisciplineBadgeIcon({ slug }) {
  switch (slug) {
    case 'theatre':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 4c-1.1 0-2 .9-2 2v6c0 3.3 2.7 6 6 6s6-2.7 6-6V6c0-1.1-.9-2-2-2H4zm2 4.5c.6 0 1 .4 1 1s-.4 1-1 1-1-.4-1-1 .4-1 1-1zm4 0c.6 0 1 .4 1 1s-.4 1-1 1-1-.4-1-1 .4-1 1-1zm-2 4.5c1.4 0 2.5-.7 2.8-1.5h-5.6c.3.8 1.4 1.5 2.8 1.5z" />
          <path d="M16 8v4c0 2.2-1.2 4.1-3 5.1.7 1.7 2.4 2.9 4.3 2.9 2.6 0 4.7-2.1 4.7-4.7V9.3c0-.9-.7-1.3-1.4-1.3H16zm3 3c-.4 0-.8-.4-.8-.8s.4-.8.8-.8.8.4.8.8-.4.8-.8.8zm-1.8 3.2c-.8 0-1.4-.4-1.6-.9h3.2c-.2.5-.8.9-1.6.9z" opacity="0.85" />
        </svg>
      );
    case 'mime':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2c-3.3 0-5.5 1.5-6 4.5h12C17.5 3.5 15.3 2 12 2zM3 10c0-.6.4-1 1-1h16c.6 0 1 .4 1 1s-.4 1-1 1H4c-.6 0-1-.4-1-1zm4.5 4c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm7 0c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm-5 4.8c1.5.8 3.5.8 5 0 .4-.2.8 0 1 .3.2.4 0 .8-.3 1-2 1-4.4 1-6.4 0-.3-.2-.5-.6-.3-1 .2-.3.6-.5 1-.3z" />
        </svg>
      );
    case 'puppetry':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M21 4h-8V2h-2v2H3c-.6 0-1 .4-1 1s.4 1 1 1h7v2H8c-.6 0-1 .4-1 1s.4 1 1 1h3v3.1c-1.2.4-2 1.5-2 2.9 0 1.7 1.3 3 3 3s3-1.3 3-3c0-1.4-.8-2.5-2-2.9V12h3c.6 0 1-.4 1-1s-.4-1-1-1h-2V6h7c.6 0 1-.4 1-1s-.4-1-1-1zM5 8c-.6 0-1 .4-1 1v6c0 .6.4 1 1 1s1-.4 1-1V9c0-.6-.4-1-1-1zm14 0c-.6 0-1 .4-1 1v6c0 .6.4 1 1 1s1-.4 1-1V9c0-.6-.4-1-1-1z" />
        </svg>
      );
    case 'storytelling':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M21 5c-1.1-.6-2.5-1-4-1-2.4 0-4.7 1-6 2.5C9.7 5 7.4 4 5 4c-1.5 0-2.9.4-4 1v13.5c0 .4.3.7.7.7.1 0 .2 0 .3-.1C3.2 18.4 4.5 18 6 18c2.4 0 4.7 1 6 2.5 1.3-1.5 3.6-2.5 6-2.5 1.5 0 2.8.4 4 1.1.1.1.2.1.3.1.4 0 .7-.3.7-.7V5.8c-.3-.3-.7-.6-1-.8zm-2 11c-.9-.5-2.1-.8-3.3-.8-1.8 0-3.5.7-4.7 1.8V7.5C12.2 6.5 13.9 6 15.7 6c1.3 0 2.4.3 3.3.7V16z" />
        </svg>
      );
    case 'photography':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="13" r="3.2" />
          <path d="M9 3L7.17 5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2h-3.17L15 3H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
        </svg>
      );
    case 'art-installation':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61.38.47.96.76 1.58.76.99 0 1.81-.8 1.85-1.79.03-.68.32-1.32.8-1.79.54-.53 1.27-.82 2.05-.79.79.03 1.5.4 1.95 1.03.49.69 1.28 1.1 2.13 1.1h1.37c2.93 0 5.3-2.37 5.3-5.3 0-4.32-3.48-7.83-8-7.83zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
        </svg>
      );
    case 'music':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
        </svg>
      );
    case 'dance':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="4" r="2.2" />
          <path d="M15.5 9c-.5-.9-1.5-1.5-2.6-1.5-1.3 0-2.4.8-2.9 2l-2.4 5.3c-.2.5 0 1 .5 1.2.5.2 1 0 1.2-.5L11 12v7c0 .6.4 1 1 1s1-.4 1-1v-5.2l1.9-2.3 2.6 1.7c.4.3 1 .1 1.2-.3.3-.4.1-1-.3-1.2L15.5 9z" />
        </svg>
      );
    case 'paraiyattam':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="3.5" />
          <path d="M16.5 7.5L20 4M7.5 16.5L4 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'silambattam':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 20L20 4M4 4l16 16" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    case 'karate':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M19.5 8c-.8 0-1.5.7-1.5 1.5v3c0 .8.7 1.5 1.5 1.5s1.5-.7 1.5-1.5v-3c0-.8-.7-1.5-1.5-1.5zm-3.5-3c-.8 0-1.5.7-1.5 1.5v6c0 .8.7 1.5 1.5 1.5s1.5-.7 1.5-1.5v-6c0-.8-.7-1.5-1.5-1.5zm-4-2c-.8 0-1.5.7-1.5 1.5v8c0 .8.7 1.5 1.5 1.5s1.5-.7 1.5-1.5v-8c0-.8-.7-1.5-1.5-1.5zm-4 1c-.8 0-1.5.7-1.5 1.5v7c0 .8.7 1.5 1.5 1.5s1.5-.7 1.5-1.5v-7c0-.8-.7-1.5-1.5-1.5zM4 14.5C4 18.1 6.9 21 10.5 21h4c2.5 0 4.5-2 4.5-4.5v-1c0-.8-.7-1.5-1.5-1.5H8.2L5.4 12.3c-.6-.6-1.4-.4-1.4.3v1.9z" />
        </svg>
      );
    case 'community-radio':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
          <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
        </svg>
      );
    default:
      return null;
  }
}

export function FlagshipTagIcon({ variant }) {
  switch (variant) {
    case 'amber':
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 20h18L12 4 3 20z" />
          <path d="M12 14v6" />
        </svg>
      );
    case 'teal':
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case 'blue':
    case 'purple':
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'pink':
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      );
    default:
      return null;
  }
}
