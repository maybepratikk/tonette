export interface DemoProps {
  /**
   * Plays one of the chosen set's sounds. Returns what stops it early. Those
   * with takes play the next one each time, or the one that's asked for.
   */
  play: (sound: string, take?: number) => () => void;
}
