import type { GreekRotorId, MovingRotorId } from '../enigma';
import type { Translator } from '../i18n';
import type { Settings } from '../state/settings';
import { ALPHABET_LETTERS } from './layout';

interface Props {
  t: Translator;
  settings: Settings;
  onRotorChange(slot: 0 | 1 | 2, id: MovingRotorId): void;
  onRingChange(slot: 0 | 1 | 2, value: number): void;
  onStartChange(slot: 0 | 1 | 2, value: number): void;
  onGreekChange(patch: { greek?: GreekRotorId; greekRing?: number; greekPosition?: number }): void;
}

const MOVING_IDS: readonly MovingRotorId[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const GREEK_IDS: readonly GreekRotorId[] = ['Beta', 'Gamma'];

interface CardProps {
  slotLabel: string;
  badge: string;
  rotorLabel: string;
  rotorValue: string;
  rotorOptions: readonly string[];
  onRotorChange(value: string): void;
  ringValue: number;
  onRingChange(value: number): void;
  startValue: number;
  onStartChange(value: number): void;
  labels: { rotor: string; ring: string; start: string };
  aria: { rotor: string; ring: string; start: string };
  testId: string;
}

function LetterSelect({
  value,
  onChange,
  ariaLabel,
  testId,
}: {
  value: number;
  onChange(value: number): void;
  ariaLabel: string;
  testId: string;
}) {
  return (
    <span className="select-wrap">
      <select
        className="select--letter"
        value={value}
        aria-label={ariaLabel}
        data-testid={testId}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {ALPHABET_LETTERS.map((letter, index) => (
          <option key={letter} value={index}>
            {letter}
          </option>
        ))}
      </select>
    </span>
  );
}

function RotorCard(props: CardProps) {
  const { labels, aria, testId } = props;
  return (
    <article className="rotor-card" data-testid={testId}>
      <header className="rotor-card__head">
        <span className="rotor-card__slot">{props.slotLabel}</span>
        <span className="rotor-card__badge" aria-hidden="true">
          {props.badge}
        </span>
      </header>

      <label className="field">
        <span className="field__label">{labels.rotor}</span>
        <span className="select-wrap">
          <select
            className="select--rotor"
            value={props.rotorValue}
            aria-label={aria.rotor}
            data-testid={`${testId}-rotor`}
            onChange={(event) => props.onRotorChange(event.target.value)}
          >
            {props.rotorOptions.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </span>
      </label>

      <div className="rotor-card__pair">
        <label className="field">
          <span className="field__label">{labels.ring}</span>
          <LetterSelect
            value={props.ringValue}
            onChange={props.onRingChange}
            ariaLabel={aria.ring}
            testId={`${testId}-ring`}
          />
        </label>
        <label className="field">
          <span className="field__label">{labels.start}</span>
          <LetterSelect
            value={props.startValue}
            onChange={props.onStartChange}
            ariaLabel={aria.start}
            testId={`${testId}-start`}
          />
        </label>
      </div>
    </article>
  );
}

export function RotorBay({ t, settings, onRotorChange, onRingChange, onStartChange, onGreekChange }: Props) {
  const labels = { rotor: t('field.rotor'), ring: t('field.ring'), start: t('field.start') };
  const slotNames: [string, string, string] = [t('slot.left'), t('slot.middle'), t('slot.right')];

  return (
    <div className="rotor-bay-wrap">
      <div className="section-label">{t('settings.rotors')}</div>
      <div className="rotor-bay" role="group" aria-label={t('settings.rotors')}>
        {settings.kind === 'M4' && (
          <RotorCard
            slotLabel={t('slot.greek')}
            badge={settings.greek}
            rotorLabel={labels.rotor}
            rotorValue={settings.greek}
            rotorOptions={GREEK_IDS}
            onRotorChange={(value) => onGreekChange({ greek: value as GreekRotorId })}
            ringValue={settings.greekRing}
            onRingChange={(value) => onGreekChange({ greekRing: value })}
            startValue={settings.greekPosition}
            onStartChange={(value) => onGreekChange({ greekPosition: value })}
            labels={labels}
            aria={{
              rotor: t('aria.rotor', { slot: t('slot.greek') }),
              ring: t('aria.ring', { slot: t('slot.greek') }),
              start: t('aria.start', { slot: t('slot.greek') }),
            }}
            testId="rotor-greek"
          />
        )}

        {([0, 1, 2] as const).map((slot) => (
          <RotorCard
            key={slot}
            slotLabel={slotNames[slot]}
            badge={settings.rotors[slot]}
            rotorLabel={labels.rotor}
            rotorValue={settings.rotors[slot]}
            rotorOptions={MOVING_IDS}
            onRotorChange={(value) => onRotorChange(slot, value as MovingRotorId)}
            ringValue={settings.rings[slot]}
            onRingChange={(value) => onRingChange(slot, value)}
            startValue={settings.positions[slot]}
            onStartChange={(value) => onStartChange(slot, value)}
            labels={labels}
            aria={{
              rotor: t('aria.rotor', { slot: slotNames[slot]! }),
              ring: t('aria.ring', { slot: slotNames[slot]! }),
              start: t('aria.start', { slot: slotNames[slot]! }),
            }}
            testId={`rotor-${slot}`}
          />
        ))}
      </div>
    </div>
  );
}
