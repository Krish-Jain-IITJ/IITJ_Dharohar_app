// Updates are loaded from the backend; keep no hard-coded placeholder feed.
export type MainUpdate = { id: number; category: string; date: string; title: string; text: string };

export const MAIN_UPDATES: MainUpdate[] = [];
