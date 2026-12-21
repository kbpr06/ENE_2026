// Pruebas automatizadas de la lógica de negocio de Bike Orange (informe técnico, «Validación funcional»).
// Ejecutar desde la raíz del repositorio: node --test "tarea2_bikeorange/tests/*.test.mjs"
import './setup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const base = '../js';
const { KEYS, REWARDS, LEVELS, ACHIEVEMENTS, ARRIVAL_RADIUS_M } = await import(`${base}/config.js`);
const db = await import(`${base}/core/storage.js`);
const geo = await import(`${base}/services/geo.js`);
const catalog = await import(`${base}/services/catalog.js`);
const ride = await import(`${base}/services/ride.js`);
const gam = await import(`${base}/services/gamification.js`);
const history = await import(`${base}/services/history.js`);
const auth = await import(`${base}/services/auth.js`);
const admin = await import(`${base}/services/admin.js`);
const brand = await import(`${base}/services/brand.js`);
const settings = await import(`${base}/services/settings.js`);
const { ensureSeed } = await import(`${base}/services/seeder.js`);
const { DEMO_ACCOUNTS } = await import('../data/seed.js');

await ensureSeed({ force: true });

/** Recorre una experiencia completa visitando todos sus puntos. */
function rideAll(exp, { answers = {} } = {}) {
  const run = ride.start(exp, { now: 0 });
  run.points.forEach((p) => {
    ride.moveTo(run, p.s, 1000);
    const ch = run.challenges.find((c) => c.pointId === p.id);
    if (ch && ch.id in answers) ride.answerChallenge(run, ch.id, answers[ch.id]);
  });
  return { run, result: ride.finish(run, 60000) };
}
const correctAnswers = (exp) => Object.fromEntries(exp.challenges.map((c) => [c.id, c.answer]));

/* ---------- Datos y persistencia ---------- */
test('PF-02: el catálogo contiene las tres experiencias completas del informe', () => {
  const exps = catalog.publishedExperiences();
  assert.deepEqual(exps.map((e) => e.name).sort(), ['Los secretos de Yungay', 'Santiago entre parques', 'Santiago histórico']);
  for (const e of exps) {
    assert.ok(e.points.length >= 3 && e.points.length <= 4, `${e.name}: entre 3 y 4 puntos`);
    assert.equal(e.challenges.length, 2, `${e.name}: dos desafíos opcionales`);
    assert.deepEqual(catalog.publicationIssues(e), [], `${e.name} cumple los requisitos de publicación`);
  }
  const places = new Set(exps.flatMap((e) => e.points.map((p) => p.id)));
  const challenges = new Set(exps.flatMap((e) => e.challenges.map((c) => c.id)));
  assert.ok(places.size >= 10, 'al menos diez lugares distintos');
  assert.ok(challenges.size >= 5, 'al menos cinco desafíos distintos');
});

test('solo se usan las siete claves de persistencia del informe', () => {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
  const allowed = new Set(Object.values(KEYS));
  assert.deepEqual(keys.filter((k) => !allowed.has(k)), []);
});

test('datos inválidos en LocalStorage no detienen la lectura', () => {
  localStorage.setItem('bo_settings', '{no es json');
  assert.deepEqual(settings.getSettings(), { textSize: 'normal', highContrast: false });
  settings.resetSettings();
  assert.throws(() => db.list('otra_clave'), /fuera del espacio/);
});

test('los datos de una versión anterior se regeneran y eliminan claves obsoletas', async () => {
  localStorage.setItem('bo_favorites', '[]');
  db.update(KEYS.experiences, 'exp_historico', { schema: 1 });
  assert.equal(await ensureSeed(), true);
  assert.equal(localStorage.getItem('bo_favorites'), null);
  assert.equal(await ensureSeed(), false);
});

/* ---------- Catálogo y filtros ---------- */
test('PF-02: filtros combinables por nombre, categoría, tipo y duración', () => {
  const all = catalog.publishedExperiences();
  const f = (p) => catalog.filterExperiences(all, { ...catalog.EMPTY_FILTERS, ...p }).map((e) => e.id).sort();
  assert.deepEqual(f({ q: 'yungay' }), ['exp_yungay']);
  assert.deepEqual(f({ q: 'SANTIAGO historico' }), ['exp_historico'], 'sin distinguir mayúsculas ni tildes');
  assert.deepEqual(f({ category: 'naturaleza' }), ['exp_parques']);
  assert.deepEqual(f({ type: 'emblematicos' }), ['exp_historico', 'exp_parques']);
  assert.deepEqual(f({ duration: 'short' }), ['exp_parques'], 'hasta 60 minutos');
  assert.deepEqual(f({ duration: 'long' }), ['exp_historico', 'exp_yungay'], 'más de 60 minutos');
  assert.deepEqual(f({ type: 'emblematicos', duration: 'long' }), ['exp_historico']);
  assert.deepEqual(f({ category: 'cultura', type: 'emblematicos' }), [], 'estado sin resultados');
});

test('RN-03: el público solo accede a experiencias publicadas', async () => {
  await auth.login(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password, 'admin');
  admin.setStatus('exp_parques', 'unpublish');
  assert.equal(catalog.getPublished('exp_parques'), null);
  assert.ok(!catalog.publishedExperiences().some((e) => e.id === 'exp_parques'));
  admin.setStatus('exp_parques', 'publish');
  assert.ok(catalog.getPublished('exp_parques'));
  auth.logout();
});

/* ---------- Recorrido ---------- */
test('geometría: distancia Haversine y proyección sobre el trazado', () => {
  const d = geo.haversine([-33.4378, -70.6505], [-33.4429, -70.6539]);
  assert.ok(d > 600 && d < 700);
  const route = geo.buildRoute([[-33.44, -70.65], [-33.44, -70.64]]);
  const pr = geo.project(route, [-33.4401, -70.645]);
  assert.ok(Math.abs(pr.s - route.total / 2) < 5 && pr.dist < 20);
});

test('PF-03: la visita se registra al alcanzar el punto, no al consultarlo', () => {
  const exp = catalog.getExperience('exp_yungay');
  const run = ride.start(exp, { now: 0 });
  const second = run.points[1];
  ride.moveTo(run, second.s - ARRIVAL_RADIUS_M - 20, 10);
  assert.ok(!run.visited.includes(second.id), 'aún no llega');
  ride.moveTo(run, second.s, 20);
  assert.ok(run.visited.includes(second.id));
  assert.ok(run.visited.includes(run.points[0].id), 'el tramo recorrido incluye el primer punto');
  ride.discard();
});

test('RN-05: un solo recorrido activo', () => {
  const exp = catalog.getExperience('exp_historico');
  ride.start(exp, { now: 0 });
  assert.throws(() => ride.start(catalog.getExperience('exp_yungay')), /recorrido en curso/);
  ride.discard();
  assert.equal(ride.getActive(), null);
});

test('RN-06: en pausa no avanzan el tiempo ni la posición', () => {
  const run = ride.start(catalog.getExperience('exp_historico'), { now: 0 });
  ride.tick(run, 5000);
  ride.pause(run, 5000);
  assert.equal(ride.moveTo(run, 500, 9000).blocked, true);
  assert.equal(run.s, 0);
  ride.tick(run, 60000);
  assert.equal(run.activeMs, 5000);
  ride.resume(run, 60000);
  ride.tick(run, 62000);
  assert.equal(run.activeMs, 7000);
  ride.discard();
});

test('la distancia simulada no se duplica al retroceder y volver a avanzar', () => {
  const run = ride.start(catalog.getExperience('exp_historico'), { now: 0 });
  ride.moveTo(run, 800, 1);
  ride.moveTo(run, 300, 2);
  ride.moveTo(run, 800, 3);
  assert.equal(ride.distanceM(run), 800);
  ride.moveTo(run, 900, 4);
  assert.equal(ride.distanceM(run), 900);
  ride.discard();
});

test('PF-04 / RN-08: visitas y desafíos no se duplican dentro de una ejecución', () => {
  const exp = catalog.getExperience('exp_historico');
  const run = ride.start(exp, { now: 0 });
  const ch = exp.challenges[0];
  const pt = run.points.find((p) => p.id === ch.pointId);
  assert.throws(() => ride.answerChallenge(run, ch.id, ch.answer), /Visita el punto/);
  ride.moveTo(run, pt.s, 1);
  const pointsAfterVisit = ride.runPoints(run);
  ride.moveTo(run, 0, 2);
  ride.moveTo(run, pt.s, 3);
  assert.equal(ride.runPoints(run), pointsAfterVisit, 'volver al punto no suma otra visita');
  assert.equal(ride.answerChallenge(run, ch.id, ch.answer).earned, REWARDS.challenge);
  const again = ride.answerChallenge(run, ch.id, ch.answer);
  assert.equal(again.already, true);
  assert.equal(again.earned, 0);
  ride.discard();
});

test('RN-07: completar otorga el bono una vez; finalizar antes no lo otorga', () => {
  const exp = catalog.getExperience('exp_parques');
  const { result } = rideAll(exp, { answers: correctAnswers(exp) });
  assert.equal(result.completed, true);
  assert.equal(result.points, exp.points.length * REWARDS.visit + exp.challenges.length * REWARDS.challenge + REWARDS.complete);

  const run = ride.start(exp, { now: 0 });
  ride.moveTo(run, run.points[1].s, 1);
  const early = ride.finish(run, 2);
  assert.equal(early.completed, false);
  assert.equal(early.bonus, 0);
  assert.equal(early.points, 2 * REWARDS.visit);
  assert.equal(ride.progress({ points: run.points, visited: early.visited }), 2 / 3);
});

test('una respuesta incorrecta no otorga puntos y muestra la correcta', () => {
  const exp = catalog.getExperience('exp_yungay');
  const run = ride.start(exp, { now: 0 });
  const ch = exp.challenges[0];
  ride.moveTo(run, run.points.find((p) => p.id === ch.pointId).s, 1);
  const before = ride.runPoints(run);
  const r = ride.answerChallenge(run, ch.id, (ch.answer + 1) % ch.options.length);
  assert.equal(r.correct, false);
  assert.equal(ride.runPoints(run), before);
  ride.discard();
});

/* ---------- Recompensas, niveles y logros ---------- */
test('RN-09: ocho niveles según los puntos acumulados', () => {
  assert.equal(LEVELS.length, 8);
  assert.deepEqual(LEVELS.map((l) => l.min), [0, 100, 250, 450, 700, 1000, 1400, 1900]);
  assert.equal(gam.levelFor(0).level, 1);
  assert.equal(gam.levelFor(99).level, 1);
  assert.equal(gam.levelFor(100).level, 2);
  assert.equal(gam.levelFor(1899).level, 7);
  assert.equal(gam.levelFor(1900).level, 8);
  assert.equal(gam.levelFor(120).missing, 130);
});

test('PF-04: cuatro logros por elementos distintos, una sola vez y sin puntos extra', () => {
  assert.equal(ACHIEVEMENTS.length, 4);
  const id = 'usr_prueba_logros';
  let r = gam.applyRun(id, { points: 40, visited: ['a', 'b', 'c', 'd'], correct: ['c1'], completed: true });
  assert.deepEqual(r.newAchievements.map((a) => a.id), ['primer-pedaleo']);
  assert.equal(r.after.points, 40, 'el logro no suma puntos');
  r = gam.applyRun(id, { points: 40, visited: ['a', 'b', 'c', 'd'], correct: ['c1', 'c1'], completed: true });
  assert.equal(r.after.places.length, 4, 'los lugares repetidos no cuentan dos veces');
  assert.equal(r.after.challenges.length, 1);
  assert.equal(r.newAchievements.length, 0, 'no se desbloquea dos veces');
  r = gam.applyRun(id, { points: 10, visited: ['e', 'f', 'g', 'h', 'i', 'j'], correct: ['c2', 'c3', 'c4', 'c5'], completed: false });
  assert.deepEqual(r.newAchievements.map((a) => a.id).sort(), ['curioso', 'explorador']);
  r = gam.applyRun(id, { points: 1900, visited: [], correct: [], completed: false });
  assert.deepEqual(r.newAchievements.map((a) => a.id), ['leyenda-urbana']);
  assert.equal(gam.achievementProgress(gam.rewardsOf(id)).filter((a) => a.unlocked).length, 4);
});

test('las recompensas pueden obtenerse nuevamente en recorridos posteriores', () => {
  const exp = catalog.getExperience('exp_yungay');
  const first = rideAll(exp).result.points;
  const second = rideAll(exp).result.points;
  assert.equal(first, second);
  assert.equal(first, exp.points.length * REWARDS.visit + REWARDS.complete);
});

test('PF-05 / RN-10: los registrados conservan historial y recompensas; los invitados no persisten', async () => {
  const user = await auth.login(DEMO_ACCOUNTS.explorer.email, DEMO_ACCOUNTS.explorer.password);
  assert.ok(user);
  const before = gam.rewardsOf(user.id);
  assert.equal(history.historyFor(user.id).length, 1, 'historial demostrativo inicial');
  const exp = catalog.getExperience('exp_parques');
  const { result } = rideAll(exp);
  gam.applyRun(user.id, result);
  history.recordCompleted(user.id, result);
  assert.equal(gam.rewardsOf(user.id).points, before.points + result.points);
  assert.equal(history.historyFor(user.id).length, 2);
  auth.logout();

  auth.startGuest();
  const guestRun = rideAll(catalog.getExperience('exp_historico')).result;
  gam.applyRun(gam.GUEST_ID, guestRun);
  assert.equal(gam.rewardsOf(gam.GUEST_ID).points, guestRun.points);
  assert.equal(db.list(KEYS.rewards).some((r) => r.userId === gam.GUEST_ID), false, 'el invitado no se guarda en LocalStorage');
  gam.resetGuestRewards(); auth.endGuest();
  assert.equal(gam.rewardsOf(gam.GUEST_ID).points, 0);
});

test('el historial conserva el nombre aunque la experiencia se edite después', async () => {
  const user = db.findOne(KEYS.users, (u) => u.email === DEMO_ACCOUNTS.explorer.email);
  const name = history.historyFor(user.id).at(-1).experienceName;
  await auth.login(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password, 'admin');
  const exp = admin.experience('exp_historico');
  admin.updateGeneral(exp.id, { ...exp, name: 'Santiago histórico renovado' });
  assert.equal(history.historyFor(user.id).at(-1).experienceName, name);
  admin.updateGeneral(exp.id, { ...exp, name: exp.name });
  auth.logout();
});

/* ---------- Acceso ---------- */
test('PF-01: registro con validaciones, correo único y tipo de explorador', async () => {
  const bad = auth.registerErrors({ name: 'A', email: 'correo', password: '123', explorerType: '' });
  assert.deepEqual(Object.keys(bad).sort(), ['email', 'explorerType', 'name', 'password']);
  const dup = auth.registerErrors({ name: 'Ana', email: DEMO_ACCOUNTS.explorer.email.toUpperCase(), password: '12345678', explorerType: 'local' });
  assert.match(dup.email, /ya está registrado/);
  const u = await auth.register({ name: 'Ana Pérez', email: 'ana@prueba.cl', password: 'clave-segura', explorerType: 'tourist' });
  assert.equal(auth.currentUser().id, u.id);
  assert.equal(u.explorerType, 'tourist');
  assert.equal(JSON.stringify(u).includes('clave-segura'), false, 'la contraseña no se guarda en texto plano');
  auth.logout();
  assert.equal(auth.currentUser(), null);
});

test('RN-02: el perfil del invitado es opcional, temporal y no sobrescribe el de una cuenta', async () => {
  assert.equal(auth.startGuest().explorerType, null, 'el invitado puede recorrer sin elegir perfil');
  assert.throws(() => auth.setGuestType('otro'), /turista o ciudadano/);
  auth.endGuest();
  auth.setGuestType('local');
  assert.equal(auth.currentGuest(), null, 'elegir un perfil no inicia el modo invitado');
  assert.equal(auth.startGuest().explorerType, 'local', 'el perfil elegido se conserva');
  const stored = db.findOne(KEYS.users, (u) => u.email === DEMO_ACCOUNTS.explorer.email).explorerType;
  auth.setGuestType(stored === 'local' ? 'tourist' : 'local');
  await auth.login(DEMO_ACCOUNTS.explorer.email, DEMO_ACCOUNTS.explorer.password);
  assert.equal(auth.currentUser().explorerType, stored);
  auth.logout(); auth.endGuest();
  assert.equal(auth.currentGuestType(), null);
});

test('PF-01 / RN-11: la administración está restringida al perfil administrativo', async () => {
  assert.equal(await auth.login(DEMO_ACCOUNTS.explorer.email, DEMO_ACCOUNTS.explorer.password, 'admin'), null, 'un explorador no accede como administrador');
  assert.equal(await auth.login(DEMO_ACCOUNTS.admin.email, 'incorrecta', 'admin'), null);
  await auth.login(DEMO_ACCOUNTS.explorer.email, DEMO_ACCOUNTS.explorer.password);
  assert.throws(() => admin.listExperiences(), /restringido/);
  auth.logout();
  assert.throws(() => admin.createExperience({ name: 'Prueba' }), /restringido/);
});

/* ---------- Administración ---------- */
test('PF-06: crear, editar y publicar una experiencia se refleja en el catálogo', async () => {
  await auth.login(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password, 'admin');
  assert.throws(() => admin.createExperience({ name: 'Santiago histórico' }), /Ya existe/);
  const exp = admin.createExperience({ name: 'Ruta de prueba' });
  assert.equal(exp.status, 'draft');
  assert.ok(!catalog.publishedExperiences().some((e) => e.id === exp.id), 'el borrador no es público');
  assert.throws(() => admin.setStatus(exp.id, 'publish'), (err) => err.issues.includes('route') && err.issues.includes('points'));

  assert.ok(admin.updateGeneral(exp.id, { name: 'Ruta de prueba', description: '', category: 'x', type: '', durationMin: 5 }).errors);
  admin.updateGeneral(exp.id, { name: 'Ruta de prueba', description: 'Recorrido breve.', category: 'cultura', type: 'rincones', durationMin: 45 });
  assert.ok(admin.savePoint(exp.id, { name: '', lat: '200', lng: 'x' }).errors);
  admin.savePoint(exp.id, { name: 'Inicio', description: 'Punto de partida.', lat: '-33.4400', lng: '-70.6500' });
  admin.savePoint(exp.id, { name: 'Término', description: 'Punto final.', lat: '-33.4400', lng: '-70.6450' });
  const [first] = admin.experience(exp.id).points;
  admin.movePoint(exp.id, first.id, 1);
  assert.equal(admin.experience(exp.id).points[1].id, first.id, 'el orden de los puntos se puede modificar');
  admin.routeFromPoints(exp.id);
  const pts = admin.experience(exp.id).points;
  assert.ok(admin.saveChallenge(exp.id, { pointId: pts[0].id, question: '¿?', options: ['a'], answer: 3 }).errors);
  admin.saveChallenge(exp.id, { pointId: pts[0].id, question: '¿Pregunta de prueba?', options: ['Sí', 'No'], answer: 0, feedback: 'Bien.' });
  assert.ok(admin.saveChallenge(exp.id, { pointId: pts[0].id, question: '¿Otra pregunta?', options: ['a', 'b'], answer: 0 }).errors.pointId, 'un desafío por punto');

  admin.setStatus(exp.id, 'publish');
  assert.ok(catalog.publishedExperiences().some((e) => e.id === exp.id));
  admin.setStatus(exp.id, 'unpublish');
  assert.equal(admin.experience(exp.id).status, 'unpublished');
  assert.ok(!catalog.publishedExperiences().some((e) => e.id === exp.id));

  admin.setRoute(exp.id, [[-33.45, -70.65], [-33.45, -70.64]]);
  assert.ok(catalog.publicationIssues(admin.experience(exp.id)).includes('pointsOnRoute'), 'los puntos deben quedar sobre el trazado');
  auth.logout();
});

/* ---------- Identidad comercial ---------- */
test('PF-07: nombre, logotipo y color se validan, persisten y se restablecen', () => {
  assert.ok(brand.brandErrors({ name: 'X', logo: 'otro', color: 'rojo' }).name);
  assert.match(brand.brandErrors({ name: 'Ruta Sur', logo: 'bike', color: '#7F7F7F' }).color, /contraste/);
  assert.ok(brand.saveBrand({ name: 'Ruta Sur', logo: 'compass', color: '#1F7A4D' }).brand);
  assert.deepEqual(brand.getBrand(), { name: 'Ruta Sur', logo: 'compass', color: '#1F7A4D' });
  assert.deepEqual(brand.resetBrand(), { name: 'Bike Orange', logo: 'bike', color: '#DE2E03' });
  const p = brand.brandPalette('#DE2E03');
  assert.ok(p.legible && p.inkRatio >= 4.5);
});

test('PF-08: preferencias de accesibilidad persisten y se validan', () => {
  settings.saveSettings({ textSize: 'xlarge', highContrast: true });
  assert.deepEqual(settings.getSettings(), { textSize: 'xlarge', highContrast: true });
  settings.saveSettings({ textSize: 'gigante' });
  assert.equal(settings.getSettings().textSize, 'normal');
  settings.resetSettings();
});
