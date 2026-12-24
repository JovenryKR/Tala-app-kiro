const P: Record<string, string> = {
  handshake: 'm11 17 2 2a1.4 1.4 0 0 0 2-2m-1-1 2.5 2.5a1.4 1.4 0 0 0 2-2L14.6 12.6a3 3 0 0 0-4.2 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a5.8 5.8 0 0 1 7-.9l.5.3a2 2 0 0 0 1.4.2L21 8v8h-2M3 7h5l2 1M3 7v9h2l5 5a1.4 1.4 0 0 0 2-2',
  hospital: 'M12 7v4m-2-2h4M8 21v-5h8v5M4 21V9l4-1V3h8v5l4 1v12zM7 12h.01M17 12h.01', person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0z', mail: 'M3 5h18v14H3zm0 1 9 7 9-7', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zm-3 9 2 2 4-4', gavel: 'm14 5 5 5M12 7l5 5m-1-9-6 6 5 5 6-6zM12 11l-8 8m9 2h8', tasks: 'M9 5h11M9 12h11M9 19h11M3 5l1.5 1.5L7 4M3 12l1.5 1.5L7 11M3 19l1.5 1.5L7 18',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4', user: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 10a8 8 0 0 1 16 0', down: 'm6 9 6 6 6-6', yes: 'M4 4h16v16H4zM8 12l3 3 5-6', no: 'M4 4h16v16H4z',
};
export const Icon = ({ name, size = 24 }: { name: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>;
