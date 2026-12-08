import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('../js/coaching-logic.js', import.meta.url), 'utf8'), context);
const { assessmentEligibility: eligibility, trainingGroups } = context.AcademyLogic;
const collections = ['spark', 'scout', 'star', 'champ'].map((id, idx) => ({ id, idx }));
const skills = collections.flatMap(collection => Array.from({ length: 4 }, (_, i) => ({ id: `${collection.id}${i}`, tier: collection.id, order: collection.idx * 4 + i })));
const player = id => ({ id, coachId: 'c1', venue: 'mal', batchId: 'b1' });
function progress(missing = skills.map(skill => skill.id), failures = {}, lv = {}) {
  return { lv, sk: Object.fromEntries(skills.map(skill => [skill.id, { earned: missing.includes(skill.id) ? null : '2026-11-01', streak: failures[skill.id] || 0, history: [] }])) };
}
const ids = tier => skills.filter(skill => skill.tier === tier).map(skill => skill.id);
const plain = value => JSON.parse(JSON.stringify(value));
const group = (players, data, options = {}) => plain(trainingGroups(players, skills, data, { collections, ...options }));

test('Scout players can enroll in all four Champ-named skills of the plus-one Star collection', () => {
  const p = progress(skills.filter(skill => skill.tier !== 'spark').map(skill => skill.id), {}, { spark: '2026-11-01' });
  assert.equal(eligibility(p, 'scout', collections, skills).kind, 'current');
  const next = plain(eligibility(p, 'star', collections, skills));
  assert.equal(next.eligible, true);
  assert.equal(next.kind, 'plus-one');
  assert.deepEqual(next.skillIds, ids('star'));
  assert.equal(eligibility(p, 'champ', collections, skills).eligible, false);
});

test('cleared collections are unavailable while a partly earned collection still requires every skill', () => {
  const p = progress(['spark1', 'spark2', 'spark3', ...ids('scout'), ...ids('star'), ...ids('champ')]);
  const result = plain(eligibility(p, 'spark', collections, skills));
  assert.equal(result.eligible, true);
  assert.deepEqual(result.skillIds, ids('spark'));
  p.sk.spark1.earned = p.sk.spark2.earned = p.sk.spark3.earned = '2026-11-02';
  assert.equal(eligibility(p, 'spark', collections, skills).reason, 'cleared');
  assert.equal(eligibility(p, 'scout', collections, skills).kind, 'current');
});

test('an awarded level also excludes retakes under historical count-rule progression', () => {
  const p = progress(undefined, {}, { spark: '2026-11-01' });
  assert.equal(eligibility(p, 'spark', collections, skills).reason, 'cleared');
  assert.equal(eligibility(p, 'scout', collections, skills).kind, 'current');
});

test('terminal, unknown and unconfigured collections never produce a fake plus-one assessment', () => {
  const p = progress(ids('champ'));
  assert.equal(eligibility(p, 'champ', collections, skills).kind, 'current');
  assert.equal(eligibility(p, 'missing', collections, skills).reason, 'unknown');
  assert.equal(eligibility(null, 'spark', collections, skills).eligible, false);
  assert.equal(eligibility(p, 'spark', collections, skills.filter(skill => skill.tier !== 'spark')).reason, 'unknown');
  assert(collections.every(collection => !eligibility(progress([]), collection.id, collections, skills).eligible));
});

test('different immediate badge gaps merge around a shared unassessed plus-one skill', () => {
  const players = ['a', 'b', 'c'].map(player);
  const data = Object.fromEntries(players.map((p, i) => [p.id, progress([`spark${i}`, ...ids('scout')])]));
  const result = group(players, data);
  assert.equal(result.groups.length, 1);
  assert.equal(result.groups[0].badgeId, 'scout0');
  assert.deepEqual(result.groups[0].studentIds, ['a', 'b', 'c']);
  assert.equal(result.groups[0].kind, 'shared-gap');
});

test('three common-skill cohorts fit the cap without isolating ordinary learners', () => {
  const players = Array.from({ length: 6 }, (_, i) => player(String(i)));
  const data = Object.fromEntries(players.map((p, i) => [p.id, progress([`spark${Math.floor(i / 2)}`])]));
  const result = group(players, data, { maxGroups: 50 });
  assert.equal(result.groups.length, 3);
  assert(result.groups.every(item => item.studentIds.length === 2));
});

test('a rare unique repeatedly failed skill can receive one dedicated support group', () => {
  const players = ['a', 'b', 'c', 'd'].map(player);
  const data = {
    a: progress(['spark0', ...ids('scout')], { spark0: 3 }),
    b: progress(ids('scout')), c: progress(ids('scout')), d: progress(ids('scout')),
  };
  const result = group(players, data);
  assert.equal(result.groups.length, 2);
  assert.deepEqual(result.groups.find(item => item.kind === 'support').studentIds, ['a']);
  assert.equal(result.groups.find(item => item.kind === 'support').badgeId, 'spark0');
  assert.equal(result.groups.filter(item => item.kind === 'support').length, 1);
});

test('one failed attempt does not create a solitary support group', () => {
  const players = ['a', 'b', 'c'].map(player);
  const data = { a: progress(['spark0', ...ids('scout')], { spark0: 1 }), b: progress(ids('scout')), c: progress(ids('scout')) };
  const result = group(players, data);
  assert.equal(result.groups.length, 1);
  assert.equal(result.groups[0].badgeId, 'scout0');
});

test('shared remediation stays a group instead of creating a needless singleton', () => {
  const players = ['a', 'b', 'c'].map(player);
  const data = Object.fromEntries(players.map(p => [p.id, progress(['spark0', ...ids('scout')], p.id === 'a' ? { spark0: 3 } : {})]));
  const result = group(players, data);
  assert.equal(result.groups.length, 1);
  assert.equal(result.groups[0].badgeId, 'spark0');
  assert.equal(result.groups[0].studentIds.length, 3);
});

test('incompatible gaps use an honest guided rotation, never a false common target or fourth group', () => {
  const players = ['a', 'b', 'c', 'd'].map(player);
  const data = Object.fromEntries(players.map((p, i) => [p.id, progress([`spark${i}`])]));
  const result = group(players, data);
  assert.equal(result.groups.length, 1);
  assert.equal(result.groups[0].kind, 'guided-rotation');
  assert.equal(result.groups[0].badgeId, null);
  players.forEach((p, i) => assert.equal(result.groups[0].targetByStudent[p.id], `spark${i}`));
});

test('completed learners remain within the group limit and do maintenance practice', () => {
  const players = ['a', 'b', 'c', 'd'].map(player);
  const data = { a: progress(['spark0']), b: progress([]), c: progress([]), d: progress([]) };
  for (const maxGroups of [1, 3]) {
    const result = group(players, data, { maxGroups });
    assert(result.groups.length <= maxGroups);
    assert.deepEqual(result.groups.flatMap(item => item.studentIds).sort(), ['a', 'b', 'c', 'd']);
    assert(result.groups.every(item => item.studentIds.length > 1));
  }
  const allDone = group(players, Object.fromEntries(players.map(p => [p.id, progress([])])));
  assert.equal(allDone.groups.length, 1);
  assert.equal(allDone.groups[0].kind, 'continued-practice');
});

test('input order and duplicate students do not change grouping or mutate history', () => {
  const players = ['a', 'b', 'c'].map(player), data = Object.fromEntries(players.map(p => [p.id, progress()]));
  const before = JSON.stringify({ players, skills, data });
  const result = group(players, data);
  assert.deepEqual(group([players[2], players[0], players[1], players[0]], data), result);
  assert.equal(JSON.stringify({ players, skills, data }), before);
});

test('batch, coach and venue boundaries are enforced before grouping', () => {
  const a = player('a'), data = { a: progress(), b: progress() };
  for (const change of [{ batchId: 'b2' }, { coachId: 'c2' }, { venue: 'ind' }]) {
    assert.throws(() => group([a, { ...player('b'), ...change }], data), /one coach, venue and batch/);
  }
});

test('empty and single-player sessions are explicit and do not invent peers', () => {
  assert.deepEqual(group([], {}), { groups: [], complete: [] });
  const result = group([player('a')], { a: progress() });
  assert.equal(result.groups.length, 1);
  assert.deepEqual(result.groups[0].studentIds, ['a']);
  assert.match(result.groups[0].reason, /Only one player/);
});

test('varied cohorts retain every learner once, never exceed three groups or assign earned gaps', () => {
  let seed = 713;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let run = 0; run < 40; run++) {
    const players = Array.from({ length: 2 + Math.floor(random() * 16) }, (_, i) => player('p' + i));
    const data = Object.fromEntries(players.map(p => {
      const gaps = skills.filter(() => random() < 0.35).map(skill => skill.id);
      return [p.id, progress(gaps, Object.fromEntries(gaps.map(id => [id, random() < 0.2 ? 2 : 0])))];
    }));
    const result = group(players, data);
    assert(result.groups.length <= 3);
    assert.deepEqual(result.groups.flatMap(item => item.studentIds).sort(), players.map(p => p.id).sort());
    assert(result.groups.filter(item => item.kind === 'support').length <= 1);
    for (const item of result.groups) for (const id of item.studentIds) {
      const target = item.targetByStudent[id];
      assert(target);
      if (!result.complete.includes(id)) assert(!data[id].sk[target].earned);
      if (item.kind === 'shared-gap') assert.equal(target, item.badgeId);
      if (item.studentIds.length === 1) assert.equal(item.kind, 'support');
    }
  }
});

test('a single completed player does not take a teaching group away from the others', () => {
  const players = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(player);
  const data = { a: progress(['spark0']), b: progress(['spark0']), c: progress(['spark1']), d: progress(['spark1']), e: progress(['spark2']), f: progress(['spark2']), g: progress([]) };
  const result = group(players, data, { maxGroups: 3 });
  assert.equal(result.groups.length, 3, 'three different needs fit in three groups');
  assert.deepEqual(result.groups.flatMap(item => item.studentIds).sort(), ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
  assert.deepEqual(result.complete, ['g']);
  // Two or more completed players still get their own continued-practice group.
  const two = group([...players, player('h')], { ...data, h: progress([]) }, { maxGroups: 3 });
  assert(two.groups.length <= 3);
  assert(two.groups.some(item => item.kind === 'continued-practice'));
});
