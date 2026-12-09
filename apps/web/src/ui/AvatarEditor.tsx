import {
  ACCESSORIES,
  HAIR_STYLES,
  avatarFromSeed,
  type Avatar,
  type WorkerColor,
} from '@pixelops/shared';
import { Button, SelectField } from './Pixel.tsx';
import { HAIR_COLORS, PixelAvatar, SKIN_TONES } from './PixelAvatar.tsx';
import s from './avatarEditor.module.css';

const HAIR_LABELS: Record<Avatar['hair'], string> = {
  short: 'Corto',
  long: 'Largo',
  curly: 'Rizado',
  bun: 'Moño',
  buzz: 'Rapado',
  fringe: 'Flequillo',
  bald: 'Sin pelo',
};
const ACCESSORY_LABELS: Record<Avatar['accessory'], string> = {
  none: 'Ninguno',
  glasses: 'Gafas',
  beard: 'Barba',
  headphones: 'Cascos',
  cap: 'Gorra',
};

function Swatches({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: number;
  onChange: (i: number) => void;
}) {
  return (
    <div className={s.group}>
      <span className={s.label}>{label}</span>
      <div className={s.swatches} role="radiogroup" aria-label={label}>
        {colors.map((c, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={i === value}
            aria-label={`${label} ${i + 1}`}
            className={i === value ? `${s.swatch} ${s.on}` : s.swatch}
            style={{ background: c }}
            onClick={() => onChange(i)}
          />
        ))}
      </div>
    </div>
  );
}

export function AvatarEditor({
  avatar,
  color,
  onChange,
}: {
  avatar: Avatar;
  color: WorkerColor;
  onChange: (a: Avatar) => void;
}) {
  return (
    <div className={s.editor}>
      <div className={s.preview}>
        <PixelAvatar avatar={avatar} color={color} size={96} />
        <Button
          size="small"
          variant="secondary"
          onClick={() => onChange(avatarFromSeed(`${Date.now()}-${Math.random()}`))}
        >
          Aleatorio
        </Button>
      </div>
      <div className={s.controls}>
        <Swatches
          label="Piel"
          colors={SKIN_TONES}
          value={avatar.skin}
          onChange={(skin) => onChange({ ...avatar, skin })}
        />
        <Swatches
          label="Color de pelo"
          colors={HAIR_COLORS}
          value={avatar.hairColor}
          onChange={(hairColor) => onChange({ ...avatar, hairColor })}
        />
        <div className={s.selects}>
          <SelectField
            label="Pelo"
            value={avatar.hair}
            onChange={(e) => onChange({ ...avatar, hair: e.target.value as Avatar['hair'] })}
          >
            {HAIR_STYLES.map((h) => (
              <option key={h} value={h}>
                {HAIR_LABELS[h]}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Accesorio"
            value={avatar.accessory}
            onChange={(e) =>
              onChange({ ...avatar, accessory: e.target.value as Avatar['accessory'] })
            }
          >
            {ACCESSORIES.map((a) => (
              <option key={a} value={a}>
                {ACCESSORY_LABELS[a]}
              </option>
            ))}
          </SelectField>
        </div>
      </div>
    </div>
  );
}
