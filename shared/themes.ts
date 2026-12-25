export interface Theme {
  id: string;
  label: string;
  /** Page and artwork ground. */
  bg: string;
  ink: string;
  accent: string;
  /** Text on top of the accent. */
  onAccent: string;
  /** Third artwork colour. */
  pop: string;
}

export const THEMES: readonly [Theme, ...Theme[]] = [
  {
    id: 'supper',
    label: 'Supper',
    bg: '#c8371f',
    ink: '#fff4e0',
    accent: '#ffc64a',
    onAccent: '#3b0f06',
    pop: '#7e1c10',
  },
  {
    id: 'porch',
    label: 'Porch',
    bg: '#12382f',
    ink: '#f6f0dc',
    accent: '#ffb648',
    onAccent: '#2b1a00',
    pop: '#2c6a55',
  },
  {
    id: 'splash',
    label: 'Splash',
    bg: '#0f5fa8',
    ink: '#f2fbff',
    accent: '#ffd84d',
    onAccent: '#2d2300',
    pop: '#53b9e6',
  },
  {
    id: 'confetti',
    label: 'Confetti',
    bg: '#ffc2d4',
    ink: '#3f0b2b',
    accent: '#c81e5b',
    onAccent: '#fff5f8',
    pop: '#2f7d6d',
  },
  {
    id: 'campfire',
    label: 'Campfire',
    bg: '#1d1a2b',
    ink: '#fbead2',
    accent: '#ff8a3c',
    onAccent: '#2a0f00',
    pop: '#3d3a5c',
  },
  {
    id: 'snow',
    label: 'Snow day',
    bg: '#d9e8f2',
    ink: '#14304b',
    accent: '#c9302c',
    onAccent: '#fff6f3',
    pop: '#8fb4cd',
  },
];

/** The theme with this id; an unknown one falls back to the first. */
export const themeFor = (id: string): Theme => THEMES.find((theme) => theme.id === id) ?? THEMES[0];
