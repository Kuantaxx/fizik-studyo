// Optional single-school LAN host. Session data stays in this process.
import { createServer } from 'node:http';
import { createHmac, randomBytes } from 'node:crypto';
import { realpath, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stations, stationComparison } from '../src/core/city_webgl/stations.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary'
};
const token = () => randomBytes(16).toString('hex');
function validResult(station, trial) {
  if (!trial || !station) return false;
  const { x, y, guess, direction, gravity, friction, density, temp } = trial;
  if (![x, y, guess, direction, gravity, friction, density, temp].every(Number.isFinite)) return false;
  const step = (x - station.low) / station.step;
  if (
    x < station.low ||
    x > station.high ||
    Math.abs(step - Math.round(step)) > 1e-6 ||
    ![9.81, 3.71, 1.62].includes(gravity) ||
    friction < 0.1199 ||
    friction > 1 ||
    density < 0.1 ||
    density > 2 ||
    temp < -20 ||
    temp > 45 ||
    Math.abs(guess) > 1e12
  )
    return false;
  if (trial.secondary != null) {
    const control = station.secondary;
    if (
      !control ||
      !Number.isFinite(trial.secondary) ||
      trial.secondary < control.min ||
      trial.secondary > control.max ||
      !Number.isInteger((trial.secondary - control.min) / control.step)
    )
      return false;
  }
  const expected = station.solve(x, trial);
  return Math.abs(expected - y) < 1e-5 && direction === stationComparison(station, x, trial).direction;
}
// Copy only the numeric starting values. Do not relay arbitrary client fields.
function startingConditions(station, values) {
  const { x, secondary, gravity, mu, density, temp, weather } = values;
  if (!['clear', 'wind', 'rain', 'fog'].includes(weather)) return;
  const stepped = (value, min, max, step) => {
    const n = (value - min) / step;
    return Number.isFinite(value) && value >= min && value <= max && Math.abs(n - Math.round(n)) < 1e-6;
  };
  if (
    !stepped(x, station.low, station.high, station.step) ||
    ![1.62, 3.71, 9.81].includes(gravity) ||
    !stepped(mu, 0.2, 1, 0.05) ||
    !stepped(density, 0.1, 2, 0.025) ||
    !stepped(temp, -20, 45, 1)
  )
    return;
  const ctrl = station.secondary;
  if (ctrl ? !stepped(secondary, ctrl.min, ctrl.max, ctrl.step) : secondary != null) return;
  return { x, secondary, gravity, mu, density, temp, weather };
}
function session(rooms, data, now) {
  for (const [id, r] of rooms) if (now - r.last > 3600000) rooms.delete(id);
  if (data.action === 'create' && rooms.size < 50) {
    const code = randomBytes(4).toString('hex').toUpperCase();
    const teacher = token();
    rooms.set(code, {
      teacher,
      last: now,
      members: new Map(),
      seq: 0,
      assignment: null,
      counter: 0,
      paused: false
    });
    return { code, token: teacher };
  }
  const room = rooms.get(data.code);
  if (!room) return;
  for (const [id, m] of room.members) if (now - m.last > 60000) room.members.delete(id);
  const teacher = data.token === room.teacher;
  if (data.action === 'join' && room.members.size < 40) {
    const key = token();
    room.members.set(key, { number: ++room.counter, last: now, done: false, pos: null });
    return { code: data.code, token: key };
  }
  const me = room.members.get(data.token);
  if (!teacher && !me) return;
  if (data.action === 'leave') {
    if (teacher) rooms.delete(data.code);
    else room.members.delete(data.token);
    return { left: true };
  }
  if (data.action === 'pause') {
    if (!teacher || typeof data.paused !== 'boolean') return;
    room.paused = data.paused;
  }
  if (data.action === 'assign') {
    if (!teacher || !Number.isInteger(data.station) || !stations[data.station]) return;
    const initial = data.initial ? startingConditions(stations[data.station], data.initial) : null;
    if (data.initial && !initial) return;
    room.initial = initial;
    room.assignment = data.station;
    room.seq++;
    for (const m of room.members.values()) {
      m.done = false;
      m.result = null;
    }
  }
  if (me) {
    me.last = now;
    if (
      !room.paused &&
      data.seq === room.seq &&
      data.completed === room.assignment &&
      room.seq > 0 &&
      validResult(stations[room.assignment], data.trial)
    ) {
      const { x, y, guess } = data.trial;
      me.done = true;
      me.result = { x, y, guess, secondary: data.trial.secondary };
    }
    const p = data.pos;
    me.pos =
      Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n) && Math.abs(n) <= 310)
        ? p
        : null;
  }
  if (teacher) room.last = now;
  return {
    station: room.assignment,
    initial: room.initial,
    paused: room.paused,
    seq: room.seq,
    number: me?.number,
    members: [...room.members.values()].map(({ number, done, pos, result }) => ({
      number,
      done,
      pos,
      ...(teacher && result ? { result } : {})
    }))
  };
}
// Five creation attempts per minute per direct LAN peer. Never keep raw
// addresses, trust forwarded addresses, or count joins and lesson updates.
function creationLimit() {
  const salt = randomBytes(32);
  const recent = new Map();
  return (address, now) => {
    for (const [id, times] of recent) {
      while (times.length && times[0] <= now - 60000) times.shift();
      if (!times.length) recent.delete(id);
    }
    const id = createHmac('sha256', salt).update(address).digest('hex');
    const times = recent.get(id);
    if (!times && recent.size >= 256) return 60;
    if (times?.length >= 5) return Math.ceil((times[0] + 60000 - now) / 1000);
    if (times) times.push(now);
    else recent.set(id, [now]);
    return 0;
  };
}
export function classroomServer(now = Date.now) {
  const rooms = new Map();
  const limit = creationLimit();
  return createServer(async (req, res) => {
    const fail = (status = 404) => {
      res.writeHead(status);
      res.end();
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && url.pathname === '/city-class') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        return res.end(JSON.stringify({ service: 'city-class' }));
      }
      if (req.method === 'POST' && url.pathname === '/city-class') {
        if (
          req.headers['content-type'] !== 'application/json' ||
          (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
        )
          return fail(403);
        let body = '';
        for await (const part of req) {
          body += part;
          if (body.length > 2048) return fail(413);
        }
        const data = JSON.parse(body);
        const time = now();
        if (data.action === 'create') {
          const retry = limit(req.socket.remoteAddress || 'unknown', time);
          if (retry) {
            res.writeHead(429, { 'Retry-After': retry, 'Cache-Control': 'no-store' });
            return res.end();
          }
        }
        const result = session(rooms, data, time);
        if (!result) return fail(403);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(result));
        return;
      }
      const path = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
      if (
        req.method !== 'GET' ||
        !/^((assets|vendor|data|css|src)\/|index\.html$|manifest\.webmanifest$|favicon\.ico$|sw\.js$)/.test(
          path
        ) ||
        path.includes('..')
      )
        return fail();
      const file = await realpath(resolve(root, path));
      if (
        !file.startsWith(root) ||
        !file.startsWith(resolve(root, path.split('/')[0]) + (path.includes('/') ? sep : ''))
      )
        return fail();
      const info = await stat(file);
      if (!info.isFile()) return fail();
      res.writeHead(200, {
        'Content-Type': mime[extname(file)] || 'application/octet-stream',
        'Content-Length': info.size
      });
      createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res);
    } catch {
      fail();
    }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const host = process.env.CITY_HOST || '127.0.0.1';
  classroomServer().listen(8181, host, () => console.log('Fizik Şehri http://' + host + ':8181'));
}
