// Mobile inference. All inputs are RGBA pixels, media timestamps and optional microphone peaks.
(() => {
  "use strict";
  const W = 288, H = 192, pixels = W * H;
  const clubs = ["driver", "wood", "iron", "putter"];
  const unpack = s => new Float32Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  const decode = weights => weights.map(l => ({n: l.channels, b: unpack(l.bias), w: unpack(l.weights)}));
  const course = decode(self.caddieWeights);
  const range = self.rangeWeights ? decode(self.rangeWeights) : course;
  const sigmoid = x => 1 / (1 + Math.exp(-x));
  const mean = xs => xs.reduce((a,b) => a+b, 0) / Math.max(1, xs.length);
  const distance = (a,b) => Math.hypot(a.x - b.x, a.y - b.y);

  // Each filter is a contiguous 3x3xC vector. The final layer uses all six spatial cells.
  function classify(rgb, layers) {
    let x = rgb, w = 96, h = 64, c = 3;
    for (const {n, w:weights, b} of layers.slice(0, -1)) {
      const y = new Float32Array((w>>1) * (h>>1) * n);
      const patch = new Float32Array(9*c);
      let i = 0;
      for (let row = 0; row < h; row += 2) {
        for (let col = 0; col < w; col += 2) {
          let k = 0;
          for (let dy = -1; dy <= 1; dy++) {
            let j = ((row+dy)*w + col-1)*c;
            for (let dx = -1; dx <= 1; dx++) {
              if (row+dy < 0 || col+dx < 0) {
                patch.fill(0, k, k+c);
                k += c;
                j += c;
              } else {
                for (let u = 0; u < c; ++u) patch[k++] = x[j++];
              }
            }
          }
          for (let f = 0, a = 0; f < n; f++) {
            let value = b[f];
            for (let j = 0; j < patch.length; j++) value += patch[j]*weights[a++];
            y[i++] = Math.max(0, value);
          }
        }
      }
      w >>= 1;
      h >>= 1;
      c = n;
      x = y;
    }
    const fc = layers[layers.length-1];
    const z = Array.from(fc.b);
    for (let f = 0, a = 0; f < z.length; ++f) {
      for (let j = 0; j < x.length; j++) z[f] += x[j]*fc.w[a++];
    }
    const ready = sigmoid(z.shift());
    const top = Math.max(...z);
    const p = z.map(v => Math.exp(v-top));
    const total = p.reduce((a,b) => a+b);
    return {ready, p: p.map(v => v/total)};
  }

  // Compact white regions with a darker surround. Reject hands, shirts and blown-out backgrounds.
  function findBalls(mask, light) {
    const queue = new Int32Array(pixels), candidates = [];
    for (let i = 0; i < pixels; ++i) {
      if (!mask[i]) continue;
      let x0 = W, y0 = H, x1 = 0, y1 = 0, size = 1, sum = 0;
      mask[i] = 0;
      queue[0] = i;
      for (let j = 0; j < size; ++j) {
        const point = queue[j], y = Math.floor(point/W), x = point%W;
        x0 = Math.min(x,x0); x1 = Math.max(x,x1);
        y0 = Math.min(y,y0); y1 = Math.max(y,y1);
        sum += light[point];
        for (const k of [point-1,point+1,point-W,point+W]) {
          if (mask[k]) { mask[k] = 0; queue[size++] = k; }
        }
      }
      const w = x1-x0+1, h = y1-y0+1;
      if (size < 5 || size > 180 || w/h < .55 || w/h > 1.75 || size < .5*w*h) continue;
      const x = (x0+x1)>>1, y = (y0+y1)>>1, r = Math.max(4, Math.ceil(Math.max(w,h)*.85));
      if (x < r || y < r || x+r >= W || y+r >= H) continue;
      const c = y*W+x;
      const contrast = sum/size - (light[c-r]+light[c+r]+light[c-r*W]+light[c+r*W])*.25;
      if (contrast < 36) continue;
      candidates.push({x:x/W, y:y/W, score:contrast*Math.min(size/15, 1)/(1+Math.abs(w-h)/4)});
    }
    return candidates.sort((a,b) => b.score-a.score).slice(0,6);
  }

  function measure(data, previous) {
    const image = new Float32Array(96*64*3);
    const gray = new Uint8Array(96*64);
    const mask = new Uint8Array(pixels), light = new Uint8Array(pixels);
    let change = 0, green = 0, turf = 0;
    for (let i=0; i<pixels; ++i) {
      const j = i*4, r = data[j], g = data[j+1], b = data[j+2];
      if (g > 45 && g > 1.45*r && g > 1.12*b) ++green;
      if (g > 42 && g > r*1.05 && g > b*1.12) ++turf;
      light[i] = (r*77 + g*150 + b*29)>>8;
      mask[i] = light[i] >= 172 && Math.max(r,g,b)-Math.min(r,g,b) < 58;
    }
    for (let i=0; i<gray.length; ++i) {
      const pos = (Math.floor(i/96)*W + i%96)*12;
      let r=0, g=0, b=0;
      for (let y=0; y<3; ++y) {
        for (let j=pos+y*W*4; j<pos+y*W*4+12; j+=4) {
          r += data[j]; g += data[j+1]; b += data[j+2];
        }
      }
      image[i*3] = r/1147.5-1;
      image[i*3+1] = g/1147.5-1;
      image[i*3+2] = b/1147.5-1;
      gray[i] = Math.round((.299*r+.587*g+.114*b)/9);
      if (previous) change += Math.abs(gray[i]-previous[i]);
    }
    // A large saturated green mat uses the range-adapted model. Run just one network per frame.
    const scene = green/pixels > .32 ? range : course;
    return {...classify(image,scene), gray, turf:turf/pixels, motion: change/gray.length, balls: findBalls(mask,light)};
  }

  function setupBall(frames) {
    // A point must recur in multiple steady frames, even if another ball is brighter.
    let winner = null, max = 0;
    for (const f of frames) {
      for (const b of f.balls) {
        if (b.score < 42) continue;
        const votes = frames.filter(a => a.balls.some(c => c.score > 38 && distance(b,c) < .065)).length;
        const value = votes*b.score;
        if (votes >= 3 && value > max) { max = value; winner = b; }
      }
    }
    return winner;
  }

  function rolling(frames) {
    for (let i = 0; i+3 < frames.length; i++) {
      for (const a of frames[i].balls) {
        for (const b of frames[i+1].balls) {
          const dx = b.x-a.x, dy = b.y-a.y;
          const d = distance(a,b);
          if (Math.min(a.score,b.score) < 42 || d < .03 || d > .16) continue;
          if ([2,3].every(k => frames[i+k].balls.some(c =>
            c.score >= 35 && distance(c,{x:a.x+k*dx,y:a.y+k*dy}) < d*.7))) return true;
        }
      }
    }
    return false;
  }

  // Only frames that triggered preparation are available here. When the two
  // short-club scores are close, use the angle of the stable ball in this
  // chest-mounted view as a tie-breaker. Never look ahead to a full swing.
  function setupClub(recent) {
    const scores=clubs.map((_,i)=>mean(recent.map(f=>f.p[i])));
    const [,,iron,putter]=scores;
    if(iron+putter>.78 && Math.abs(iron-putter)<.24) {
      const ball=setupBall(recent);
      if(ball && ball.y<.15) return "iron";
      if(ball && ball.y>=.15 && putter>.4) return "putter";
    }
    const best=Math.max(...scores);
    return best<.38 ? null : clubs[scores.indexOf(best)];
  }

  function clubEvidence(before, after) {
    const onset = after[0].t;
    const contact = after.filter(a => a.t-onset >= .25 && a.t-onset < 1.5);
    const motion = Math.max(...after.map(x => x.motion));
    const full = motion > 24 && after.filter(a => a.motion > 14).length >= 3;
    const scores = clubs.map((_,i) => mean(before.map(a => a.p[i])));
    const roll = !full && rolling(contact);
    const putt = !full && (roll || scores[3] > .55);
    let club = clubs[scores.indexOf(Math.max(...scores))];
    if (putt) {
      club = "putter";
    } else if (full && club === "putter") {
      // A long backswing rules out putting. Use wood evidence or a compact head at the ball.
      club = scores[0]+scores[1] > .55 ? (scores[0] > scores[1] ? "driver" : "wood") : "iron";
    } else if (Math.max(...scores) < .4) {
      club = null;
    }
    return {club, contact, motion, full, roll, putt};
  }

  function decide(before, after) {
    const onset = after[0].t;
    const {club, contact, motion, full, roll, putt} = clubEvidence(before, after);
    const peak = Math.max(0, ...contact.map(x => x.peak));
    const ball = setupBall(before);
    if (!full && !roll && !(peak > .014 && motion > 6 && ball)) return null;
    let outcome = "unknown", reason = "证据不足";
    const follow = after.filter(s => s.t-onset >= 1.25);
    // The same ball should persist across successive frames as the wearer turns back.
    // Two unrelated flashes anywhere near the setup position are insufficient.
    const nearby = ball && follow.map(s => s.balls.filter(b =>
      b.score >= Math.max(40,ball.score*.50) && distance(ball,b) < .28));
    const returned = ball && nearby.some((points,i) => i > 0 && follow[i].t-follow[i-1].t < .25 &&
      points.some(b => nearby[i-1].some(a => distance(a,b) < .125)));
    if (roll) {
      outcome = "hit"; reason = "检测到球滚动";
    } else if (peak >= (putt ? .014 : .09)) {
      outcome = "hit"; reason = "挥杆伴随击球声";
    } else if (returned || (!ball && full && peak > 0 && peak < .04)) {
      outcome = "practice"; reason = returned ? "挥杆后仍见原位球" : "未见触球信号";
    } else if (ball && follow.length >= 4 &&
               (!nearby[nearby.length-1].length || follow[follow.length-1].t-onset >= 2.5)) {
      // A candidate entering on the last frame still needs one chance to persist.
      outcome = "hit"; reason = "挥杆后球离开球位";
    }
    return {club, outcome, reason};
  }

  class Analyzer {
    constructor() { this.reset(); }
    reset() {
      this.history = [];
      this.ready = null;
      this.onset = null;
      this.cooldown = 0;
      this.previous = null;
    }
    frame(pixels, time, peak=0) {
      const {gray, ...sample} = measure(pixels, this.previous);
      this.previous = gray;
      return this.step({...sample,t:time,peak});
    }
    step(s) {
      const t = s.t;
      const last = this.history[this.history.length-1];
      if (last && (t <= last.t || t-last.t > .55)) {
        const wasActive = this.ready !== null;
        this.reset();
        if (wasActive) return {kind:"reset", at:t};
      }
      this.history.push(s);
      if (this.history.length > 128) this.history.shift();
      if (t < this.cooldown) return;
      const recent = this.history.filter(a => t-a.t <= .65);
      const steady = mean(recent.map(a => a.motion));
      const pose = mean(recent.map(a => a.ready));
      if (this.ready === null) {
        if (recent.length < 4 || steady >= 10 || pose < .38) return;
        // A stationary image and the pose score alone do not establish a setup.
        // A real mat may be grey, and a ball may be too small on a distant tee.
        const ball=setupBall(recent);
        const surface=mean(recent.map(f=>f.turf ?? 0));
        if (!ball && surface < .10) return;
        if (pose >= .56 || (steady < 7 && ball)) {
          this.ready = t;
          return {kind:"ready", at:t, club:setupClub(recent)};
        }
        return;
      }
      if (this.onset === null) {
        if (t-this.ready > 12) {
          this.ready = null;
          this.cooldown = t+1;
          return {kind:"reset",at:t};
        }
        const putt = mean(recent.map(a => a.p[3])) > .65;
        const prior = mean(recent.slice(0,-1).map(a => a.motion));
        if (s.motion >= 14 || (putt && s.motion > Math.max(6, prior*2) && t-this.ready >= .55)) {
          this.onset = t;
          return {kind:"swing", at:t};
        }
        return;
      }
      if (t-this.onset < 2.25) return;
      return this.finish(t, false);
    }
    currentSwing() {
      const start = Math.max(this.ready-.5,this.onset-3.5);
      return {
        before: this.history.filter(a => a.t >= start && a.t < this.onset),
        after: this.history.filter(a => a.t >= this.onset)
      };
    }
    finish(t, endOfStream=true) {
      if (this.onset === null || t-this.onset < 1.15) return;
      const {ready, onset} = this;
      const {before,after} = this.currentSwing();
      const decision = decide(before,after);
      // During a fast turn the camera can take a little longer to return to the ball.
      if (!endOfStream && decision?.outcome==="unknown" && t-onset < 2.8) return;
      this.onset = this.ready = null;
      this.cooldown = t+.35;
      return decision ? {kind:"result",at:t,ready,onset,...decision} : {kind:"reset",at:t};
    }
  }
  self.Caddie = {Analyzer,measure,clubs,W,H};
})();
