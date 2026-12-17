// Download the sound bank into public/soundbanks/ before dev and build.
//
// The file is not kept in git. It is pinned to one commit of the SpessaSynth
// repository and checked against a SHA-256, so every build ships the same
// bytes. Skips the download when a matching file is already there.

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SOUND_BANK = {
  // GeneralUser GS v2.0.3 by S. Christian Collins, as SF3 (Ogg Vorbis samples).
  url: "https://raw.githubusercontent.com/spessasus/SpessaSynth/04c8c580209fcedf1dca6784396d8aed42ea99b2/soundfonts/GeneralUserGS.sf3",
  sha256: "e2ed326ff44d15f78f2fdc72403b6fa6b77ee7266d3aad0d2198bc95797bc66c",
  file: "GeneralUser-GS.sf3",
};

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "public", "soundbanks", SOUND_BANK.file);

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function existingMatches() {
  try {
    return sha256(await readFile(target)) === SOUND_BANK.sha256;
  } catch {
    return false;
  }
}

if (await existingMatches()) {
  console.log(`Sound bank up to date: ${SOUND_BANK.file}`);
} else {
  console.log(`Downloading ${SOUND_BANK.file}…`);
  const response = await fetch(SOUND_BANK.url);
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status} ${response.statusText} (${SOUND_BANK.url})`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = sha256(bytes);
  if (actual !== SOUND_BANK.sha256) {
    throw new Error(`Checksum mismatch for ${SOUND_BANK.file}: expected ${SOUND_BANK.sha256}, got ${actual}`);
  }
  await mkdir(dirname(target), { recursive: true });
  await writeFile(`${target}.part`, bytes);
  await rename(`${target}.part`, target);
  console.log(`Saved ${SOUND_BANK.file} (${(bytes.length / 1e6).toFixed(1)} MB)`);
}
