// Optional single-school LAN host. Session data stays in this process.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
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
const rooms = new Map();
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
  return (
    Math.abs(expected - y) < 1e-5 &&
    direction === stationComparison(station, x, trial).direction
  );
}
function session(data) {
  const now = Date.now();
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
      Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n) && Math.abs(n) < 300)
        ? p
        : null;
  }
  if (teacher) room.last = now;
  return {
    station: room.assignment,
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
export function classroomServer() {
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
        const result = session(JSON.parse(body));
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
