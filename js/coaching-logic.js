/* Pure eligibility and teaching-group rules; the workspace supplies data and progress. */
(() => {
  'use strict';

  function assessmentEligibility(progress, collectionId, collections, skills) {
    const index = collections.findIndex(collection => collection.id === collectionId);
    const skillIds = skills.filter(skill => skill.tier === collectionId).map(skill => skill.id);
    const cleared = collection => {
      const members = skills.filter(skill => skill.tier === collection.id);
      return !!progress?.lv?.[collection.id] || (members.length > 0 && members.every(skill => !!progress?.sk?.[skill.id]?.earned));
    };
    const current = collections.findIndex(collection => skills.some(skill => skill.tier === collection.id) && !cleared(collection));
    const result = { eligible: false, kind: null, reason: null, currentId: collections[current]?.id || null, skillIds };
    if (!progress || index < 0 || !skillIds.length) return { ...result, reason: 'unknown' };
    if (cleared(collections[index])) return { ...result, reason: 'cleared' };
    if (current < 0) return { ...result, reason: 'complete' };
    if (index !== current && index !== current + 1) return { ...result, reason: 'beyond-plus-one' };
    return { ...result, eligible: true, kind: index === current ? 'current' : 'plus-one' };
  }

  function trainingGroups(players, skills, progressById, { maxGroups = 3, collections = [] } = {}) {
    const limit = Math.max(1, Math.min(3, Math.floor(Number(maxGroups) || 3)));
    const badges = [...skills].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id));
    const students = [...new Map(players.map(player => [player.id, player])).values()].sort((a, b) => a.id.localeCompare(b.id));
    if (new Set(students.map(student => JSON.stringify([student.coachId || '', student.venue || '', student.batchId || '']))).size > 1) {
      throw new Error('Teaching groups must be planned within one coach, venue and batch.');
    }
    const progress = id => typeof progressById?.get === 'function' ? progressById.get(id) : progressById?.[id];
    const missing = new Map(), ready = new Map(), complete = [], active = [];
    const streak = (id, badgeId) => Math.max(0, Number(progress(id)?.sk?.[badgeId]?.streak) || 0);
    for (const student of students) {
      if (!progress(student.id)) throw new Error('Progress is required for every player.');
      const gaps = badges.filter(badge => !progress(student.id).sk?.[badge.id]?.earned);
      missing.set(student.id, gaps);
      if (!gaps.length) { complete.push(student.id); continue; }
      const allowed = new Set(collections.flatMap(collection => {
        const eligibility = assessmentEligibility(progress(student.id), collection.id, collections, badges);
        return eligibility.eligible ? eligibility.skillIds : [];
      }));
      const appropriate = collections.length ? gaps.filter(badge => allowed.has(badge.id)) : gaps;
      // Remapped curricula can add teaching work after a level award; never discard that work.
      ready.set(student.id, appropriate.length ? appropriate : gaps);
      active.push(student.id);
    }

    const makeGroup = (badgeId, ids, kind, reason) => ({
      badgeId, studentIds: [...ids].sort(), targetByStudent: Object.fromEntries(ids.map(id => [id, badgeId])),
      kind, supportStudentIds: ids.filter(id => streak(id, badgeId) >= 2), reason,
    });
    const preferred = id => [...ready.get(id)].sort((a, b) => streak(id, b.id) - streak(id, a.id) || (a.order ?? 0) - (b.order ?? 0))[0];
    const rotation = ids => ({
      badgeId: null, studentIds: [...ids].sort(), targetByStudent: Object.fromEntries(ids.map(id => [id, preferred(id).id])),
      kind: 'guided-rotation', supportStudentIds: ids.filter(id => streak(id, preferred(id).id) >= 2),
      reason: 'No shared missing skill covers everyone. Keep this group together and work through the listed drills in sequence.',
    });
    const maintenance = badges.find(badge => badge.tier === collections.at(-1)?.id) || badges.at(-1);
    if (!active.length) return {
      groups: complete.length && maintenance ? [makeGroup(maintenance.id, complete, 'continued-practice', 'All badges earned; continue practising this drill.')] : [],
      complete,
    };
    if (limit === 1 && complete.length) {
      const group = rotation(active);
      group.studentIds.push(...complete);
      group.practiceStudentIds = [...complete];
      complete.forEach(id => { group.targetByStudent[id] = maintenance.id; });
      group.reason = 'Work through these drills together, including maintenance practice for players who have completed their badges.';
      return { groups: [group], complete };
    }

    const groups = [];
    // Completed players get their own continued-practice group only when there are at least two of them;
    // a single one joins another group (see below), so they don't use up a teaching group.
    let remaining = [...active], available = limit - (complete.length > 1 ? 1 : 0);
    // A solitary remediation group is exceptional, based on repeated failures and a unique gap.
    if (available > 1 && remaining.length >= 3) {
      const urgent = remaining.flatMap(id => ready.get(id)
        .filter(badge => streak(id, badge.id) >= 2 && remaining.every(other => other === id || !ready.get(other).some(candidate => candidate.id === badge.id)))
        .map(badge => ({ id, badge, streak: streak(id, badge.id) })))
        .sort((a, b) => b.streak - a.streak || (a.badge.order ?? 0) - (b.badge.order ?? 0) || a.id.localeCompare(b.id))[0];
      if (urgent) {
        groups.push(makeGroup(urgent.badge.id, [urgent.id], 'support', 'Repeated assessment failures need focused support for this skill.'));
        remaining = remaining.filter(id => id !== urgent.id);
        available--;
      }
    }

    const candidates = badges.map(badge => ({ badge, ids: remaining.filter(id => ready.get(id).some(item => item.id === badge.id)) }))
      .filter(candidate => candidate.ids.length);
    const supportAllowance = groups.some(group => group.kind === 'support') ? 0 : 1;
    function partition(chosen, supportIndex = -1) {
      const options = remaining.map(id => chosen.map((candidate, index) => candidate.ids.includes(id) ? index : -1).filter(index => index >= 0));
      if (options.some(list => !list.length)) return null;
      const slots = chosen.flatMap((_, group) => Array.from({ length: remaining.length === 1 || group === supportIndex ? 1 : 2 }, () => ({ group, support: group === supportIndex })));
      if (slots.length > remaining.length) return null;
      const matched = Array(remaining.length).fill(-1);
      const ordered = remaining.map((_, index) => index).sort((a, b) => options[a].length - options[b].length || remaining[a].localeCompare(remaining[b]));
      function place(slotIndex, seen) {
        const slot = slots[slotIndex];
        for (const index of ordered) {
          if (seen.has(index) || !options[index].includes(slot.group) || (slot.support && streak(remaining[index], chosen[slot.group].badge.id) < 2)) continue;
          seen.add(index);
          if (matched[index] < 0 || place(matched[index], seen)) { matched[index] = slotIndex; return true; }
        }
        return false;
      }
      for (let index = 0; index < slots.length; index++) if (!place(index, new Set())) return null;
      const buckets = chosen.map(() => []);
      remaining.forEach((id, index) => {
        const group = matched[index] >= 0 ? slots[matched[index]].group : [...options[index]].sort((a, b) =>
          streak(id, chosen[b].badge.id) - streak(id, chosen[a].badge.id) || chosen[b].ids.length - chosen[a].ids.length || (chosen[a].badge.order ?? 0) - (chosen[b].badge.order ?? 0))[0];
        buckets[group].push(id);
      });
      return buckets.map((ids, index) => makeGroup(chosen[index].badge.id, ids,
        ids.length === 1 && students.length > 1 && streak(ids[0], chosen[index].badge.id) >= 2 ? 'support' : 'shared-gap',
        students.length === 1 ? 'Only one player is present in this session.' : 'Players share this missing or unassessed skill.'));
    }

    let best = null;
    const quality = result => result.reduce((score, group) => score - (group.kind === 'support' ? 10000 : 0)
      + group.studentIds.reduce((sum, id) => sum + streak(id, group.badgeId) * 100, 0)
      - (badges.find(badge => badge.id === group.badgeId)?.order ?? 0), 0);
    for (let size = 1; size <= available && !best; size++) {
      let bestScore = -Infinity;
      function consider(chosen) {
        const variants = [partition(chosen)];
        if (supportAllowance && remaining.length > 1) chosen.forEach((_, index) => variants.push(partition(chosen, index)));
        for (const result of variants) {
          if (!result || result.filter(group => group.kind === 'support').length > supportAllowance) continue;
          const score = quality(result);
          if (score > bestScore) { best = result; bestScore = score; }
        }
      }
      function combinations(start, chosen) {
        if (chosen.length === size) { consider(chosen); return; }
        for (let index = start; index <= candidates.length - (size - chosen.length); index++) combinations(index + 1, [...chosen, candidates[index]]);
      }
      combinations(0, []);
    }
    groups.push(...(best || [rotation(remaining)]));
    if (complete.length && maintenance) groups.push(makeGroup(maintenance.id, complete, 'continued-practice', 'All badges earned; continue practising this drill.'));

    // Do not leave an ordinary learner alone when maintenance peers can share the session.
    for (const group of [...groups]) {
      if (group.studentIds.length !== 1 || group.kind === 'support' || students.length === 1) continue;
      const other = groups.find(candidate => candidate !== group && candidate.kind !== 'support');
      if (!other) continue;
      const index = groups.indexOf(group);
      other.studentIds.push(...group.studentIds);
      other.studentIds.sort();
      Object.assign(other.targetByStudent, group.targetByStudent);
      other.supportStudentIds.push(...group.supportStudentIds);
      other.practiceStudentIds = [...new Set([...(other.practiceStudentIds || []), ...(group.practiceStudentIds || []), ...other.studentIds.filter(id => complete.includes(id))])];
      other.badgeId = null;
      other.kind = 'guided-rotation';
      other.reason = 'Keep the group together for these drills; the listed players need each target and others practise for maintenance.';
      groups.splice(index, 1);
    }
    return { groups, complete };
  }

  globalThis.AcademyLogic = Object.freeze({ assessmentEligibility, trainingGroups });
})();
