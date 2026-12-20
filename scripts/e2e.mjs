const B = 'http://127.0.0.1:3123';
function jar() { let cookie = ''; return {
  get: () => cookie,
  set: (res) => { const sc = res.headers.getSetCookie?.() || []; if (sc.length) cookie = sc.map(c => c.split(';')[0]).join('; '); },
}; }
async function call(sess, path, init = {}) {
  const res = await fetch(B + path, { ...init, headers: { 'content-type': 'application/json', ...(sess.get() ? { cookie: sess.get() } : {}), ...(init.headers || {}) }, redirect: 'manual' });
  sess.set(res);
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json };
}
const stamp = Date.now();
const cust = jar();
const reg = await call(cust, '/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Test Customer', phone: '03001234567', email: `t${stamp}@example.com`, password: 'TestPass123' }) });
console.log('register', reg.status, reg.json?.user?.role);
const phone2 = '030012345' + String(stamp).slice(-2);
const start = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
const av = await call(cust, `/api/availability?from=${start}&days=14`);
const open = (av.json?.availability || []).find(d => !d.closed && (d.slots || []).some(s => s.available));
console.log('availability', av.status, 'openDays', (av.json?.availability || []).filter(d => !d.closed).length);
const slot = open.slots.find(s => s.available).slot;
const book = await call(cust, '/api/bookings', { method: 'POST', body: JSON.stringify({ packageId: 'quarterly', customerName: 'Test Customer', phone: phone2, area: 'satellite_town', address: 'House 1', roof: 'flat_concrete', panelCount: 12, preferredDate: open.date, timeSlot: slot, paymentMethod: 'cash', notes: '' }) });
console.log('book', book.status, book.json?.booking?.reference, book.json?.simulatedMessage ? 'sms-logged' : 'no-sms');
const dup = await call(cust, '/api/bookings', { method: 'POST', body: JSON.stringify({ packageId: 'monthly', customerName: 'Other Person', phone: '03001234598', area: 'model_town', address: 'x', roof: 'flat_concrete', panelCount: 8, preferredDate: open.date, timeSlot: slot, paymentMethod: 'cash', notes: '' }) });
console.log('double-book', dup.status, dup.json?.code);
const admin = jar();
const lg = await call(admin, '/api/auth/login', { method: 'POST', body: JSON.stringify({ email: 'admin@solarcare.pk', password: 'SolarCare@2026!' }) });
console.log('admin login', lg.status, lg.json?.user?.role);
const data = await call(admin, '/api/admin/data');
const job = data.json.jobs.find(j => j.id === book.json.booking.id);
console.log('admin sees job', !!job, job?.status, 'crews', data.json.crews.length);
const conf = await call(admin, `/api/admin/jobs/${job.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'confirm' }) });
console.log('confirm', conf.status);
const prop = await call(admin, '/api/admin/routes', { method: 'POST', body: JSON.stringify({ action: 'propose', date: open.date }) });
console.log('propose', prop.status, (prop.json?.routes || []).map(r => r.stops.length).join(','));
const routes = prop.json.routes.filter(r => r.stops.length > 0).map(r => ({ crewId: r.crewId, bookingIds: r.stops.map(s => s.bookingId) }));
const confRoutes = await call(admin, '/api/admin/routes', { method: 'POST', body: JSON.stringify({ action: 'confirm', date: open.date, routes }) });
console.log('confirm routes', confRoutes.status, String(JSON.stringify(confRoutes.json)).slice(0, 200));
const noteOnly = await call(admin, `/api/admin/jobs/${job.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'complete', crewNote: 'Cleaned all 12 panels.' }) });
console.log('complete without photos', noteOnly.status, noteOnly.json?.code);
const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000100' + '05fe02fea7'.slice(0,0) + '0d0a2db40000000049454e44ae426082', 'hex');
async function upload(phase) {
  const fd = new FormData(); fd.set('phase', phase); fd.set('file', new Blob([png], { type: 'image/png' }), phase + '.png');
  const res = await fetch(`${B}/api/admin/jobs/${job.id}/photos`, { method: 'POST', body: fd, headers: { cookie: admin.get() } });
  return res.status;
}
console.log('upload before', await upload('before'), 'after', await upload('after'));
const done = await call(admin, `/api/admin/jobs/${job.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'complete', crewNote: 'Cleaned all 12 panels, no faults seen.' }) });
console.log('complete', done.status, 'nextBooking', done.json?.nextBooking?.preferred_date ?? 'none');
const acc = await call(cust, '/api/account');
const past = (acc.json?.past || []).find(b => b.id === job.id);
console.log('account past', acc.status, past?.status, 'photos', past?.photos?.length, 'upcoming', (acc.json?.upcoming||[]).length, 'rec', acc.json?.recommendation?.dueDate);
const photoId = past?.photos?.[0]?.id;
const ph = await fetch(`${B}/api/photos/${photoId}`, { headers: { cookie: cust.get() } });
console.log('photo fetch', ph.status, ph.headers.get('content-type'));
const guest = jar();
const phGuest = await fetch(`${B}/api/photos/${photoId}`);
console.log('photo as guest', phGuest.status);
const rv = await call(cust, '/api/reviews', { method: 'POST', body: JSON.stringify({ bookingId: job.id, rating: 5, body: 'Great clean, tidy crew and clear photos.' }) });
console.log('review', rv.status);
const rv2 = await call(cust, '/api/reviews', { method: 'POST', body: JSON.stringify({ bookingId: job.id, rating: 4, body: 'Second review attempt here.' }) });
console.log('review dup', rv2.status, rv2.json?.code);
const csv = await fetch(`${B}/api/admin/export?type=jobs`, { headers: { cookie: admin.get() } });
console.log('export', csv.status, (await csv.text()).split('\r\n').length, 'lines');