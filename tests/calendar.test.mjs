// Calendar sign-in: Google Calendar and Outlook accounts instead of iCal links.
// Chrome's sign-in window, permission prompt and the services are faked in the page.
import { launch } from './lib.mjs';

const { evalIn, openTab, check, done, page, quiet } = await launch(undefined, 9337);
const { sid } = await openTab(page, 2500);
await evalIn(sid, `${quiet}; chrome.storage.local.clear().then(() => location.reload())`);
await new Promise((r) => setTimeout(r, 2000));

// Fakes: every sign-in, permission and request the page makes is recorded in window.T.
await evalIn(sid, `
  window.T = { auth: [], hits: [], quietOk: true, eventsStatus: 200 };
  chrome.permissions.request = async () => true;
  chrome.identity = {
    getRedirectURL: (p) => 'https://test.chromiumapp.org/' + p,
    async launchWebAuthFlow({ url, interactive }) {
      const u = new URL(url), state = u.searchParams.get('state');
      T.auth.push({ url, interactive });
      if (!interactive && !T.quietOk) throw new Error('needs the user');
      if (u.host === 'accounts.google.com') return 'https://test.chromiumapp.org/google#access_token=G' + T.auth.length + '&expires_in=3600&state=' + state;
      return 'https://test.chromiumapp.org/microsoft?code=CODE&state=' + state;
    },
  };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (url, opts = {}) => {
    url = String(url);
    T.hits.push({ url, token: opts.headers?.Authorization, body: opts.body ? String(opts.body) : '' });
    if (url.includes('/calendarList')) return json({ items: [{ id: 'me@x.com', selected: true }, { id: 'hidden#y', selected: false }] });
    if (url.includes('/calendar/v3/calendars/')) return T.eventsStatus !== 200 ? json({}, T.eventsStatus) : json({ items: [
      { summary: 'Standup', start: { dateTime: '2030-01-02T15:00:00Z' }, end: { dateTime: '2030-01-02T15:30:00Z' }, htmlLink: 'https://calendar.google.com/event?eid=1' },
      { summary: 'Holiday', start: { date: '2030-01-03' }, end: { date: '2030-01-04' } },
      { summary: 'Gone', status: 'cancelled', start: { dateTime: '2030-01-02T16:00:00Z' }, end: { dateTime: '2030-01-02T17:00:00Z' } },
    ] });
    if (url.includes('login.microsoftonline.com') && url.endsWith('/token')) return json({ access_token: 'M1', refresh_token: 'R1', expires_in: 3600 });
    if (url.includes('graph.microsoft.com') && url.includes('/calendarView')) return json({ value: [
      { subject: 'Review', start: { dateTime: '2030-01-02T18:00:00.0000000', timeZone: 'UTC' }, end: { dateTime: '2030-01-02T19:00:00.0000000', timeZone: 'UTC' }, isAllDay: false, webLink: 'https://outlook.live.com/x' },
      { subject: 'Off', start: { dateTime: '2030-01-05T00:00:00.0000000' }, end: { dateTime: '2030-01-06T00:00:00.0000000' }, isAllDay: true },
      { subject: 'Nope', isCancelled: true, start: { dateTime: '2030-01-02T10:00:00.0000000' }, end: { dateTime: '2030-01-02T11:00:00.0000000' } },
    ] });
    if (url.includes('graph.microsoft.com') && url.includes('/calendars')) return json({ value: [{ id: 'cal/1=' }] });
    return json({}, 404);
  };
  1`);

const from = `new Date('2030-01-01T00:00:00')`, to = `new Date('2030-01-09T00:00:00')`;

// Buttons: offered only for services with a client ID.
check('Google sign-in offered', await evalIn(sid, `!document.querySelector('#calAccounts').hidden && !document.querySelector('[data-cal=google]').hidden`));
check('Outlook sign-in hidden without a client ID', await evalIn(sid, `document.querySelector('[data-cal=microsoft]').hidden`));
check('Google button asks to sign in', (await evalIn(sid, `document.querySelector('[data-cal=google]').textContent`)) === 'Sign in with Google');

// Google sign-in asks only for read-only calendar access.
await evalIn(sid, `calAccountClick('google')`);
const gAuth = await evalIn(sid, `T.auth[0]`);
check('Google sign-in is interactive', gAuth.interactive === true);
check('Google asks for read-only calendar', new URL(gAuth.url).searchParams.get('scope') === 'https://www.googleapis.com/auth/calendar.readonly');
check('Google token kept locally', (await evalIn(sid, `chrome.storage.local.get('calSignIn').then((x) => x.calSignIn.google.access)`)) === 'G1');
check('nothing in synced settings', !(await evalIn(sid, `chrome.storage.sync.get(null).then((x) => JSON.stringify(x).includes('G1'))`)));
check('Google button now signs out', /Signed in to Google Calendar/.test(await evalIn(sid, `document.querySelector('[data-cal=google]').textContent`)));
check('summary names the account', /Google Calendar/.test(await evalIn(sid, `document.querySelector('#sumCalendar').textContent`)));
check('calendar widget turned on', await evalIn(sid, `S.layout.some((w) => w.k === 'calendar')`));

// Google events: ticked calendars only, all-day dates in local time, cancelled ones left out.
const g = await evalIn(sid, `CAL_ACCOUNTS.google.events(${from}, ${to}).then((l) => l.map((e) => ({ t: e.title, s: +e.start, all: e.allDay, url: e.url, cal: e.cal })))`);
check('Google events read', g.map((e) => e.t).join() === 'Standup,Holiday', JSON.stringify(g.map((e) => e.t)));
check('Google timed event at the right moment', g[0]?.s === Date.parse('2030-01-02T15:00:00Z'));
check('Google all-day event on its local day', g[1]?.all === true && g[1]?.s === +new Date(2030, 0, 3));
check('Google event opens in Google Calendar', g[0]?.url === 'https://calendar.google.com/event?eid=1');
check('unticked calendar not read', !(await evalIn(sid, `T.hits.some((h) => h.url.includes('hidden'))`)));
check('requests carry the token', (await evalIn(sid, `T.hits.find((h) => h.url.includes('/calendarList')).token`)) === 'Bearer G1');

// getCalendar shows account events without any links.
check('widget data from sign-in alone', (await evalIn(sid, `chrome.storage.local.set({ calCache: null }).then(() => getCalendar()).then((x) => x ? 'ok' : 'none')`)) === 'ok');

// An expired token is renewed quietly.
await evalIn(sid, `calSignIn.google.expires = 0; T.auth = []; CAL_ACCOUNTS.google.events(${from}, ${to}).then(() => 1)`);
check('expired token renewed without a window', (await evalIn(sid, `T.auth.length === 1 && T.auth[0].interactive === false`)));
check('renewed token saved', await evalIn(sid, `chrome.storage.local.get('calSignIn').then((x) => x.calSignIn.google.expires > Date.now())`));

// A revoked sign-in that can't be renewed asks the user to sign in again.
await evalIn(sid, `T.eventsStatus = 401; T.quietOk = false; chrome.storage.local.set({ calCache: null }).then(() => getCalendar().catch(() => null)).then(() => 1)`);
check('revoked sign-in flagged', await evalIn(sid, `calProblem.has('google')`));
check('button asks to sign in again', /again/.test(await evalIn(sid, `document.querySelector('[data-cal=google]').textContent`)));
await evalIn(sid, `T.eventsStatus = 200; T.quietOk = true; calAccountClick('google')`);
check('signing in again clears the problem', !(await evalIn(sid, `calProblem.has('google')`)));

// Outlook, once a client ID is set: PKCE sign-in, calendar scope, UTC times.
await evalIn(sid, `SYNC_CLIENT_IDS.microsoft = 'test-client'; syncPanel(); T.auth = []; T.hits = []; 1`);
check('Outlook offered with a client ID', await evalIn(sid, `!document.querySelector('[data-cal=microsoft]').hidden`));
await evalIn(sid, `calAccountClick('microsoft')`);
const mUrl = new URL(await evalIn(sid, `T.auth[0].url`));
check('Outlook uses PKCE', mUrl.searchParams.get('code_challenge_method') === 'S256');
check('Outlook asks for read-only calendar', mUrl.searchParams.get('scope') === 'Calendars.Read offline_access');
check('Outlook token kept', (await evalIn(sid, `calSignIn.microsoft.access + calSignIn.microsoft.refresh`)) === 'M1R1');
const m = await evalIn(sid, `CAL_ACCOUNTS.microsoft.events(${from}, ${to}).then((l) => l.map((e) => ({ t: e.title, s: +e.start, all: e.allDay, url: e.url })))`);
check('Outlook events read', m.map((e) => e.t).join() === 'Review,Off', JSON.stringify(m.map((e) => e.t)));
check('Outlook time read as UTC', m[0]?.s === Date.parse('2030-01-02T18:00:00Z'));
check('Outlook all-day event on its local day', m[1]?.all === true && m[1]?.s === +new Date(2030, 0, 5));
check('Outlook calendar id escaped', await evalIn(sid, `T.hits.some((h) => h.url.includes('/calendars/cal%2F1%3D/calendarView'))`));
check('summary names both accounts', /Google Calendar · Outlook/.test(await evalIn(sid, `document.querySelector('#sumCalendar').textContent`)));
check('to-do sync left alone', (await evalIn(sid, `chrome.storage.local.get('todoSync').then((x) => x.todoSync ?? null)`)) === null);

// Signing out of both: no calendar left.
await evalIn(sid, `calAccountClick('google').then(() => calAccountClick('microsoft'))`);
check('signed out of both', (await evalIn(sid, `chrome.storage.local.get('calSignIn').then((x) => Object.keys(x.calSignIn).length)`)) === 0);
check('no calendar after signing out', (await evalIn(sid, `getCalendar()`)) === null);
check('summary back to not linked', (await evalIn(sid, `document.querySelector('#sumCalendar').textContent`)) === 'Not linked');

done();
