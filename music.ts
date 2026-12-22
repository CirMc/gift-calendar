let ctx: AudioContext,
  out: GainNode,
  timer: number,
  beat = 0;
export function play(on: boolean, volume: number) {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.connect(ctx.destination);
  }
  ctx.resume();
  out.gain.setTargetAtTime(on ? volume : 0, ctx.currentTime, 0.12);
  clearInterval(timer);
  if (!on) return;
  const melody = [
    76, 0, 79, 81, 79, 0, 74, 0, 72, 76, 0, 0, 74, 76, 77, 0, 81, 79, 76, 0, 74,
    0, 0, 0, 72, 0, 76, 79, 0, 84, 83, 0, 79, 76, 74, 0, 72, 0, 69, 72, 74, 0,
    67, 0, 72, 0, 0, 0,
  ];
  const chords = [
    [48, 55, 64],
    [45, 52, 60],
    [41, 48, 57],
    [43, 50, 59],
    [48, 55, 64],
    [40, 47, 55],
    [41, 48, 57],
    [43, 50, 59],
  ];
  const tick = () => {
    const i = beat++ % 48;
    function note(n: number, g: number, len: number, delay = 0) {
      const t = ctx.currentTime + delay,
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(g, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + len);
    }
    if (melody[i]) {
      note(melody[i], 0.14, 2.7);
      note(melody[i] + 12, 0.028, 1.9);
      note(melody[i] + 19, 0.011, 0.9);
    }
    if (i % 2 === 0) note(chords[Math.floor(i / 6)][(i % 6) / 2], 0.115, 3.8);
    if (i % 12 === 0) note(96, 0.015, 2, 0.15);
  };
  tick();
  timer = window.setInterval(tick, 420);
}
