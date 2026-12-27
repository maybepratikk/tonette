import type { Sound } from "./engine";
import { render, toWav } from "./render";

export function download(name: string, file: Blob) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadWav(name: string, sound: Sound) {
  download(`${name}.wav`, toWav(await render(sound)));
}
