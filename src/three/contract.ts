export type MachineKind = 'M3' | 'M4';

export interface SceneMachineView {
  kind: MachineKind;
  /** Final window positions of the three moving rotors after processing the input. */
  positions: readonly [number, number, number];
  /** M4 Greek rotor position; ignored for M3. */
  greekPosition: number;
}

export interface SceneHighlights {
  /** Last A-Z letter that went into the rotors, or null. */
  input: string | null;
  /** Last A-Z letter that came out, or null. */
  output: string | null;
}

export type PlugPair = readonly [number, number];

export interface EnigmaSceneHandle {
  setMachine(view: SceneMachineView): void;
  setHighlights(highlights: SceneHighlights): void;
  setPlugboard(pairs: readonly PlugPair[]): void;
  resetView(): void;
  dispose(): void;
}

export interface EnigmaSceneModule {
  createEnigmaScene(container: HTMLElement): Promise<EnigmaSceneHandle>;
}
