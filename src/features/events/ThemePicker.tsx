import { ThemeArt } from '../../components/ThemeArt';
import { THEMES } from '../../../shared/themes';
import './ThemePicker.css';

export function ThemePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (theme: string) => void;
}) {
  return (
    <fieldset className="theme-picker">
      <legend>Look</legend>
      {THEMES.map((theme) => (
        <label key={theme.id}>
          <input
            type="radio"
            name="theme"
            value={theme.id}
            checked={theme.id === value}
            onChange={() => onChange(theme.id)}
          />
          <ThemeArt theme={theme.id} />
          <span>{theme.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
