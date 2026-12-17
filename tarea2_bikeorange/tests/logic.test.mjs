// Pruebas automatizadas de la lógica de negocio de Bike Orange.
// Ejecutar desde la raíz del proyecto: node --test tests/
import './setup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const base = '../js';
const { KEYS, WEIGHTS, REWARDS, GUEST_RETENTION_MS } = await import(`${base}/config.js`);
const db = await import(`${base}/core/storage.js`);
const geo = await import(`${base}/services/geo.js`);
const rec = await import(`${base}/services/recommendations.js`);
const gam = await import(`${base}/services/gamification.js`);
const ride = await import(`${base}/services/ride.js`);
const catalog = await import(`${base}/services/catalog.js`);
const history = await import(`${base}/services/history.js`);
const auth = await import(`${base}/services/auth.js`);
const library = await import(`${base}/services/library.js`);
const { ensureSeed } = await import(`${base}/services/seeder.js`);
const { contrastRatio } = await import(`${base}/core/validation.js`);
const { brandPalette } = await import(`${base}/services/settings.js`);

await ensureSeed({ force: true });
const OP = { approachRadius: 150, arrivalRadius: 30, simSpeedKmh: 12 };

test('las ponderaciones suman 100 %', () => {
  const sum = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
  assert.equal(Math.round(sum * 100), 100);
});

test('coincidencia total con preferencias idénticas y clasificación', () => {
  const exp = { categories: ['historia'], audience: 'tourist', durationMin: 90, difficulty: 'easy', discovery: 'iconic' };
  const pref = { completed: true, profile: 'tourist', interests: ['historia'], time: '120', difficulty: 'easy', discovery: 'iconic' };
  const s = rec.score(pref, exp);
  assert.equal(s.total, 100);
  assert.equal(s.level, 'match.high');
});

test('criterios parciales y "sin preferencia" compatible con todo', () => {
  const exp = { categories: ['naturaleza'], audience: 'local', durationMin: 120, difficulty: 'hard', discovery: 'hidden' };
  const pref = { completed: true, profile: 'tourist', interests: ['historia', 'naturaleza'], time: '60', difficulty: 'easy', discovery: 'any' };
  const s = rec.score(pref, exp);
  // intereses 0,5*40=20; perfil 0,2*20=4; tiempo 0*15=0; dificultad 0*15=0; descubrimiento 1*10=10 → 34
  assert.equal(s.total, 34);
  assert.equal(s.level, 'match.alternative');
});

test('sin encuesta se ordena por popularidad y no se elimina ninguna experiencia (RN-12, RN-16)', () => {
  const exps = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const pop = { a: 1, b: 5, c: 3 };
  const r = rec.rank(exps, null, (e) => pop[e.id]);
  assert.deepEqual(r.map((x) => x.exp.id), ['b', 'c', 'a']);
  assert.equal(r[0].score, null);
});

test('Haversine: La Moneda a Plaza de Armas ≈ 0,7 km', () => {
  const d = geo.haversine([-33.44289, -70.65393], [-33.43778, -70.65046]);
  assert.ok(d > 600 && d < 700, `distancia ${d}`);
});

test('proyección sobre el trazado devuelve la posición interpolada', () => {
  const r = geo.buildRoute([[0, 0], [0, 0.01], [0.01, 0.01]]);
  const mid = geo.pointAt(r, r.cum[1] / 2);
  const p = geo.project(r, mid);
  assert.ok(Math.abs(p.s - r.cum[1] / 2) < 1);
});

test('niveles del avatar según puntos acumulados', () => {
  assert.equal(gam.levelFor(0).level, 1);
  assert.equal(gam.levelFor(99).level, 1);
  assert.equal(gam.levelFor(100).level, 2);
  assert.equal(gam.levelFor(1899).level, 7);
  assert.equal(gam.levelFor(1900).level, 8);
  assert.equal(gam.levelFor(320).missing, 130);
});

test('flujo de recorrido de invitado: métricas, recompensas sin duplicar, historial temporal y expiración', () => {
  const guest = 'guest_test1';
  const exp = catalog.getExperience('exp_historico');
  const model = catalog.routeModel(exp);
  const nars = catalog.narrationsOf(exp.id);
  const chs = catalog.challengesOf(exp.id);
  const t0 = 1_000_000;
  const run = ride.start(guest, exp, { audio: true, mode: 'full', lang: 'es', challenges: true }, { now: t0 });
  assert.throws(() => ride.start(guest, exp, {}), /ride.alreadyActive/); // RN-23

  // Pausa: no acumula tiempo ni distancia (RN-28).
  ride.pause(run, t0 + 1000);
  const blocked = ride.moveTo(run, model, 500, OP, { now: t0 + 2000 });
  assert.equal(blocked.blocked, true);
  assert.equal(run.distanceM, 0);
  ride.resume(run, t0 + 10_000);

  // Avanza hasta el final en pasos de 100 m.
  let arrivals = 0; let zones = 0; let now = t0 + 10_000;
  for (let s = 100; s <= model.route.total + 100; s += 100) {
    now += 1000;
    const { events } = ride.moveTo(run, model, s, OP, { narrations: nars, now });
    events.filter((e) => e.type === 'arrival').forEach((e) => { arrivals++; ride.rewardArrival(run, e.point); });
    zones += events.filter((e) => e.type === 'zone').length;
  }
  assert.equal(arrivals, model.points.length);
  assert.equal(zones, nars.filter((n) => n.trigger.kind === 'zone').length);
  assert.ok(Math.abs(run.distanceM - model.route.total) < 1, 'la distancia coincide con el trazado recorrido');
  const speed = ride.avgSpeedKmh(run);
  assert.ok(speed > 0 && speed <= OP.simSpeedKmh, `velocidad promedio ${speed}`);

  // Desafíos: correcto otorga puntos una vez; repetir no duplica.
  const ch = chs[0];
  const a1 = ride.answerChallenge(run, ch, ch.correctIndex, chs);
  assert.equal(a1.correct, true);
  const a2 = ride.answerChallenge(run, ch, ch.correctIndex, chs);
  assert.equal(a2.already, true);

  const res = ride.finish(run, exp, model, { now: now + 1000, challengesTotal: chs.length });
  assert.equal(res.entry.status, 'completed');
  const specials = model.points.filter((p) => p.special).length;
  const expected = model.points.length * REWARDS.visit + specials * REWARDS.special + ch.points + REWARDS.complete;
  assert.equal(res.entry.pointsEarned, expected);
  assert.equal(gam.totalPoints(guest), expected);
  assert.equal(ride.getActive(guest), null);

  // Repetir la misma experiencia no vuelve a otorgar puntos (RN-45).
  const run2 = ride.start(guest, exp, {}, { now: now + 5000 });
  for (let s = 100; s <= model.route.total + 100; s += 100) {
    ride.moveTo(run2, model, s, OP, { now: now + 6000 }).events
      .filter((e) => e.type === 'arrival').forEach((e) => ride.rewardArrival(run2, e.point));
  }
  const res2 = ride.finish(run2, exp, model, { now: now + 7000 });
  assert.equal(res2.entry.pointsEarned, 0);
  assert.equal(gam.totalPoints(guest), expected);
  assert.equal(history.historyFor(guest, now + 8000).length, 2);

  // Expiración a las 24 horas (RN-08).
  const later = now + 7000 + GUEST_RETENTION_MS + 1;
  const purge = history.purgeExpiredGuestData(later);
  assert.equal(purge.removedRuns, 2);
  assert.equal(history.historyFor(guest, later).length, 0);
  assert.equal(gam.totalPoints(guest), 0);
});

test('finalización anticipada no entrega el bono de finalización (RN-26)', () => {
  const owner = 'guest_test2';
  const exp = catalog.getExperience('exp_yungay');
  const model = catalog.routeModel(exp);
  const run = ride.start(owner, exp, {}, { now: 0 });
  const second = model.points[1];
  ride.moveTo(run, model, second.s, OP, { now: 1000 }).events
    .filter((e) => e.type === 'arrival').forEach((e) => ride.rewardArrival(run, e.point));
  const res = ride.finish(run, exp, model, { now: 2000 });
  assert.equal(res.entry.status, 'early');
  assert.equal(gam.hasReward(owner, gam.rewardKey.complete(exp.id)), false);
  assert.ok(res.entry.pointsEarned > 0);
});

test('registro: correo único y transferencia de resultados del invitado (RN-03, RN-09, RN-53)', async () => {
  const guest = 'guest_test3';
  const exp = catalog.getExperience('exp_cerros');
  const model = catalog.routeModel(exp);
  const run = ride.start(guest, exp, {}, { now: Date.now() });
  ride.moveTo(run, model, model.points[0].s, OP).events.filter((e) => e.type === 'arrival').forEach((e) => ride.rewardArrival(run, e.point));
  ride.finish(run, exp, model);
  const guestPts = gam.totalPoints(guest);
  assert.ok(guestPts > 0);

  const errs = auth.registerErrors({ name: 'Prueba', email: 'explorador@demo.cl', password: '12345678', confirm: '12345678' });
  assert.equal(errs.email, 'form.emailTaken');
  const user = await auth.register({ name: 'Nueva Cuenta', email: 'nueva@prueba.cl', password: '12345678' });
  history.transferGuestData(guest, user.id);
  assert.equal(gam.totalPoints(user.id), guestPts);
  assert.equal(history.historyFor(user.id).length, 1);
  assert.equal(gam.totalPoints(guest), 0);
  // Logro "Primer pedaleo" requiere completar una ruta: la ruta fue finalizada anticipadamente.
  assert.equal(gam.unlockedAchievements(user.id).some((a) => a.achievementId === 'first-ride'), false);
});

test('acceso demostrativo con contraseña correcta e incorrecta', async () => {
  assert.equal(await auth.login('explorador@demo.cl', 'incorrecta'), null);
  const u = await auth.login('explorador@demo.cl', 'BikeDemo2026');
  assert.equal(u.name, 'Camila Rojas');
  assert.ok(!JSON.stringify(db.list(KEYS.users)).includes('BikeDemo2026'), 'no se guarda la contraseña en texto plano');
  auth.logout();
});

test('cuenta demostrativa: puntos derivados del historial y logros desbloqueados', () => {
  const camila = db.findOne(KEYS.users, (u) => u.email === 'explorador@demo.cl');
  const pts = gam.totalPoints(camila.id);
  const fromHistory = history.historyFor(camila.id).reduce((s, h) => s + h.pointsEarned, 0);
  assert.equal(pts, fromHistory);
  assert.ok(gam.unlockedAchievements(camila.id).some((a) => a.achievementId === 'first-ride'));
});

test('valoración única por recorrido finalizado (RN-69)', () => {
  const owner = 'guest_test4';
  const exp = catalog.getExperience('exp_vr_mapocho');
  const model = catalog.routeModel(exp);
  const run = ride.start(owner, exp, {});
  const { entry } = ride.finish(run, exp, model);
  library.saveReview({ run: entry, ownerId: owner, rating: 4, comment: '<b>ok</b>' });
  assert.throws(() => library.saveReview({ run: entry, ownerId: owner, rating: 5 }), /existe/);
  assert.throws(() => library.saveReview({ run: { ...entry, status: 'active' }, ownerId: owner, rating: 5 }), /notFinished/);
});

test('favoritos sin duplicados', () => {
  assert.equal(library.toggleFavorite('guest_f', 'exp_historico'), true);
  assert.equal(library.favoritesOf('guest_f').length, 1);
  assert.equal(library.toggleFavorite('guest_f', 'exp_historico'), false);
  assert.equal(library.favoritesOf('guest_f').length, 0);
});

test('catálogo público: solo publicadas y del operador seleccionado (RN-15, RN-66)', () => {
  const bo = catalog.publicExperiences('op_bikeorange');
  assert.ok(bo.every((e) => e.status === 'published' && e.operatorId === 'op_bikeorange'));
  assert.ok(!bo.some((e) => e.id === 'exp_nocturno' || e.id === 'exp_gastro_draft'));
  const vr = catalog.publicExperiences('op_verderuta');
  assert.ok(vr.length >= 2 && vr.every((e) => e.operatorId === 'op_verderuta'));
});

test('validación de publicación exige recorrido y al menos dos puntos (RN-18, RN-19)', () => {
  const issues = catalog.publicationIssues(catalog.getExperience('exp_gastro_draft'));
  assert.ok(issues.includes('admin.issue.route'));
  assert.ok(issues.includes('admin.issue.points'));
  assert.deepEqual(catalog.publicationIssues(catalog.getExperience('exp_historico')), []);
});

test('identidad comercial: contraste AA del color principal', () => {
  assert.ok(contrastRatio('#DE2E03', '#FFFFFF') >= 4.5);
  const p = brandPalette('#FFE600');
  assert.equal(p.onPrimary, '#191C1B');
  assert.ok(p.inkRatio >= 4.5);
});
