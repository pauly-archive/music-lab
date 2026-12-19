#!/usr/bin/env python3
"""Prepare browser-friendly mono stems from the band's CC BY-SA remix kits."""
import argparse
import array
import hashlib
import json
import pathlib
import shutil
import subprocess
import tempfile
import zipfile

VERSION = 1
SAMPLE_RATE = 32000
BINS = 72
BASE = "https://s3.wasabisys.com/blocsonic/remix-kits/2024-lorenzosmusic"
KITS = {
    "if-i-was-alone": {
        "title": "If I was alone", "bpm": 125.775, "duration": 191.771020,
        "file": "LorenzosMusic-IfIwasalone-RemixKit-blocSonic.zip",
        "sha256": "96f72f3e15f63dc8703d3d719e24ae72ca6644d83a2ef6ffcd668d13481f9bb2",
        "parts": ["Drums", "Guitar", "Bass", "Piano", "Vocals", "Marimba"],
    },
    "friction-called-quest": {
        "title": "Friction called quest", "bpm": 98, "duration": 154.285714,
        "file": "LorenzosMusic-Frictioncalledquest-RemixKit-blocSonic.zip",
        "sha256": "b8a88ee016531e90e5a7f948cf1a11840e803b4479ca081f9dff89aea2c46352",
        "parts": ["Drums", "Guitar", "Bass", "Piano", "Vocals", "Sax"],
    },
}


def waveform(path):
    data = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le",
        "-ac", "1", "-ar", str(SAMPLE_RATE), "pipe:1"
    ])
    values = array.array("h")
    values.frombytes(data)
    if not values:
        raise ValueError(f"empty audio: {path}")
    ends = []
    for i in range(BINS):
        block = values[len(values)*i//BINS:len(values)*(i+1)//BINS]
        ends.append(max(abs(min(block)), abs(max(block))) if block else 0)
    peak = max(ends) or 1
    return [round(v / peak, 3) for v in ends]


def complete(out, kit):
    try:
        manifest = json.loads((out / "manifest.json").read_text())
        return (manifest["version"] == VERSION
                and manifest["sha256"] == kit["sha256"]
                and set(manifest["waveforms"]) == {part.lower() for part in kit["parts"]}
                and all((out / f"{part.lower()}.mp3").stat().st_size > 1000 for part in kit["parts"])
                and (out / "LICENSE.txt").is_file())
    except (OSError, ValueError, KeyError, TypeError):
        return False


def prepare(slug, kit, root, archives):
    out = root / slug
    if complete(out, kit):
        print(f"{slug}: prepared", flush=True)
        return
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        work = pathlib.Path(tmp)
        archive = archives / f"{slug}.zip" if archives else work / "kit.zip"
        url = f"{BASE}/{kit['file']}"
        if not archives:
            subprocess.run(["curl", "-fL", "--retry", "2", "--connect-timeout", "20",
                            "--max-time", "300", "--silent", "--show-error", url, "-o", str(archive)], check=True)
        with archive.open("rb") as file:
            digest = hashlib.file_digest(file, "sha256").hexdigest()
        if digest != kit["sha256"]:
            raise ValueError(f"{slug}: remix kit checksum changed; verify the source before building")
        with zipfile.ZipFile(archive) as pack:
            members = pack.namelist()
            waves = {}
            for part in kit["parts"]:
                suffix = f"({part}).wav".lower()
                matches = [name for name in members if name.lower().endswith(suffix)]
                if len(matches) != 1:
                    raise ValueError(f"{slug}: missing or ambiguous {part} stem")
                wav = work / "stem.wav"
                with pack.open(matches[0]) as source, wav.open("wb") as target:
                    shutil.copyfileobj(source, target)
                output = out / f"{part.lower()}.mp3"
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav),
                    "-map_metadata", "-1", "-ac", "1", "-ar", str(SAMPLE_RATE),
                    "-c:a", "libmp3lame", "-b:a", "96k", str(output)], check=True)
                waves[part.lower()] = waveform(output)
                print(f"{slug}: {part} {output.stat().st_size} bytes", flush=True)
        (out / "LICENSE.txt").write_text(
            f"{kit['title']} by Lorenzo's Music (blocSonic remix kit)\n"
            f"Source: {url}\n"
            "CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/\n"
            "Changes: individual WAV stems converted to mono MP3 at 32 kHz; no notes or timeline edited. "
            "Playback can mix, mute and solo the licensed stems.\n",
            encoding="utf-8")
        result = {"version": VERSION, "sha256": digest, "title": kit["title"],
                  "bpm": kit["bpm"], "duration": kit["duration"], "waveforms": waves}
        (out / "manifest.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=pathlib.Path, default=pathlib.Path("public/audio/band-stems"))
    parser.add_argument("--archives", type=pathlib.Path, help="Optional directory containing the verified source ZIP files")
    args = parser.parse_args()
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg is required to prepare the licensed band stems")
    for slug, kit in KITS.items():
        prepare(slug, kit, args.output, args.archives)


if __name__ == "__main__":
    main()
