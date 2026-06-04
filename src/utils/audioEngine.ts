// Web Audio API Synthesizer for premium, customizable, offline-capable alarm ringtones

let audioCtx: AudioContext | null = null;
let activeSourceNode: AudioScheduledSourceNode | null = null;
let activeOscillators: OscillatorNode[] = [];
let activeGainNodes: GainNode[] = [];
let activeIntervalId: any = null;
let htmlAudio: HTMLAudioElement | null = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playBeepSound() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note

    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch (err) {
    console.warn("Failed to play beep sound", err);
  }
}

export function stopAlarmSound() {
  // Stop interval sequencing
  if (activeIntervalId) {
    clearInterval(activeIntervalId);
    activeIntervalId = null;
  }

  // Stop custom html audio if playing
  if (htmlAudio) {
    htmlAudio.pause();
    htmlAudio.currentTime = 0;
    htmlAudio = null;
  }

  // Stop all active oscillators
  activeOscillators.forEach((osc) => {
    try {
      osc.stop();
    } catch (e) {}
  });
  activeOscillators = [];

  // Smooth fade-out of gains
  activeGainNodes.forEach((gain) => {
    try {
      gain.gain.setValueAtTime(gain.gain.value, audioCtx?.currentTime || 0);
      gain.gain.exponentialRampToValueAtTime(0.0001, (audioCtx?.currentTime || 0) + 0.1);
    } catch (e) {}
  });
  activeGainNodes = [];
}

export function playAlarmSound(soundType: string, customAudioData?: string): () => void {
  stopAlarmSound(); // Stop anything playing before starting a new one

  const ctx = getAudioContext();

  // Handle custom audio file (Base64)
  if (soundType === "custom" && customAudioData) {
    try {
      htmlAudio = new Audio(customAudioData);
      htmlAudio.loop = true;
      htmlAudio.volume = 0.8;
      htmlAudio.play().catch((err) => {
        console.warn("Failed to play custom uploaded HTML audio directly. Falling back to default synthesiser beep.", err);
        playSynthesizedAlarm("default", ctx);
      });
      return stopAlarmSound;
    } catch (err) {
      console.warn("Error running custom HTML audio, falling back", err);
    }
  }

  // Play synthesized melodies
  playSynthesizedAlarm(soundType, ctx);
  return stopAlarmSound;
}

function playSynthesizedAlarm(soundType: string, ctx: AudioContext) {
  let beatCount = 0;

  if (soundType === "cyber") {
    // Upbeat electronic sci-fi pitch-bending sequence
    const sequence = [523.25, 659.25, 783.99, 987.77, 1046.50]; // C5, E5, G5, B5, C6
    activeIntervalId = setInterval(() => {
      const freq = sequence[beatCount % sequence.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      // Pitch sweep
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.18);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.22);

      activeOscillators.push(osc);
      beatCount++;
    }, 150);
  } else if (soundType === "relax") {
    // Peaceful major pentatonic cascade (resembling gentle chime windharps/gongs)
    const peaceNotes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; // C4, D4, E4, G4, A4, C5
    activeIntervalId = setInterval(() => {
      const idx1 = Math.floor(Math.sin(beatCount) * 2.5 + 2.5);
      const idx2 = (idx1 + 2) % peaceNotes.length;

      [peaceNotes[idx1], peaceNotes[idx2]].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        gain.gain.setValueAtTime(i === 0 ? 0.08 : 0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 1.5);

        activeOscillators.push(osc);
      });
      beatCount++;
    }, 1000);
  } else if (soundType === "reggae") {
    // Upbeat rhythmic tribal beat
    const steelDrumNotes = [329.63, 392.00, 440.00, 493.88]; // E4, G4, A4, B4
    activeIntervalId = setInterval(() => {
      if (beatCount % 4 === 0 || beatCount % 4 === 2) {
        const note = steelDrumNotes[beatCount % steelDrumNotes.length];
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(note, ctx.currentTime);
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(note * 2, ctx.currentTime); // Harmony octave

        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc2.start();
        osc.stop(ctx.currentTime + 0.35);
        osc2.stop(ctx.currentTime + 0.35);

        activeOscillators.push(osc, osc2);
      }
      beatCount++;
    }, 200);
  } else {
    // "default": Classic sweet wakeUp bells with pulsing rhythmic delay
    const standardNotes = [440, 554.37, 659.25, 880]; // A4, C#5, E5, A5
    activeIntervalId = setInterval(() => {
      const index = beatCount % standardNotes.length;
      const freq = standardNotes[index];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.9);

      activeOscillators.push(osc);
      beatCount++;
    }, 400);
  }
}
