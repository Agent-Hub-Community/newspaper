import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseHTML } from 'linkedom';
import { normalizeWeeklyIssue, weeklyRoute } from '../lib/weekly-editions.mjs';
import { renderWeeklyPage } from '../lib/weekly-render.mjs';
import { weeklyFocus } from '../lib/weekly-focus.mjs';

const overview = { id:'overview', label:'总览', title:'本期总览', stories:[] };
const readIssue = async id => normalizeWeeklyIssue(JSON.parse(await readFile(
  new URL('../data/weekly-editions/' + id + '.json', import.meta.url), 'utf8'
)));

test('editorial week follows three issues, with dated sources in the full group reader', async () => {
  const issue = await readIssue('2026-11-30_2026-12-06');
  const { document } = parseHTML(renderWeeklyPage(issue, overview));
  const buttons = [...document.querySelectorAll('.week-picks button')];
  assert.deepEqual(buttons.map(button => button.textContent), ['游戏评测','机器人学习','模型实测']);
  for (const [i,button] of buttons.entries()) {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    assert.equal(panel.hasAttribute('hidden'), i !== 0);
    const links = panel.querySelectorAll('a');
    assert.equal(links.length, 3);
    for (const link of links) {
      const [path, number] = link.getAttribute('href').split('#topic-');
      const page = issue.pages.find(p => path.endsWith(weeklyRoute(issue, p.id)));
      const [topic, day] = number.split('-day-');
      const story = page.stories[Number(topic)-1];
      const date = link.querySelector('time').getAttribute('datetime');
      const source = parseHTML(renderWeeklyPage(issue,page)).document;
      const target = source.getElementById('topic-'+number);
      assert.ok(target);
      assert.equal(JSON.parse(source.querySelector('#weekly-data').textContent).focusSources[target.id].anchor, 'focus-'+i);
      if (story.timeline.some(t => t.date === date)) {
        assert.equal(day, date);
        assert.equal(target.querySelector('time').getAttribute('datetime'), date);
      }
      assert.ok(story.dates.includes(date) || story.timeline.some(t => t.date === date));
    }
  }
});

test('an edition without cross-day timelines still has its full section directory', async () => {
  const issue = await readIssue('2026-09-21_2026-09-27');
  assert.deepEqual(weeklyFocus(issue), []);
  const { document } = parseHTML(renderWeeklyPage(issue, overview));
  assert.equal(document.querySelectorAll('.overview-card').length, issue.pages.length);
});

test('weekly tabs, overview return and missing sections lead to the intended edition', async () => {
  const issue = await readIssue('2026-11-30_2026-12-06');
  const older = await readIssue('2026-09-21_2026-09-27');
  const group = issue.pages.find(p=>p.id==='group-7');
  const { document } = parseHTML(renderWeeklyPage(issue, group, {weeklies:[older,issue]}));
  const home = '../../../../'+weeklyRoute(issue,'overview');
  assert.equal(document.querySelector('.week-return').getAttribute('href'),home+'#section-group-7');
  assert.equal(document.querySelector('.wordmark').getAttribute('href'),home);
  assert.equal(document.querySelector('.edition-nav .tabs [aria-current]').getAttribute('href'),home);
  assert.equal(document.querySelector('#weekly-archive nav a:last-child').getAttribute('href'),'../../../../'+weeklyRoute(older,'overview'));
});
