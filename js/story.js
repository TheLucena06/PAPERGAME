/* story.js  (engine, v3.6) – story flags, endings and run timing, saved between runs.
   Nothing in the game uses it yet: it's the base for the planned storylines (ROADMAP Phase 6: the cult path,
   accepting the King's award, the Author's Hand's "really fast + other endings cleared" unlock).
   - Story.has(flag) / Story.set(flag) / Story.clear(flag): any named unlock, e.g. 'cultPath' (saved at once).
   - Story.ending(id, ms): records an ending as cleared with its best time; Story.endingsCleared().
   - Every run keeps split times: scene.run.splits = [{ stage, step, ms }] (ms since the run started), so a
     "reach X in under Y" check can be written later: Story.splitAt(scene, stageId).
   - Today the only ending is beating the last boss: it's recorded as 'main'. */
const Story = {
  data() {
    const d = SaveData.data;
    if (!d.story) d.story = { flags: {}, endings: {} };
    return d.story;
  },
  has(flag) { return !!this.data().flags[flag]; },
  set(flag, value) { this.data().flags[flag] = value === undefined ? true : value; SaveData.save(); },
  clear(flag) { delete this.data().flags[flag]; SaveData.save(); },
  ending(id, ms) {
    const e = this.data().endings, cur = e[id];
    e[id] = { times: (cur ? cur.times : 0) + 1, bestMs: cur && cur.bestMs <= ms ? cur.bestMs : Math.round(ms) };
    SaveData.save();
  },
  endingsCleared() { return Object.keys(this.data().endings); },
  splitAt(scene, stageId) {
    const sp = scene && scene.run && scene.run.splits;
    if (!sp) return -1;
    for (let i = 0; i < sp.length; i++) if (sp[i].stage === stageId) return sp[i].ms;
    return -1;
  },
  reset() { SaveData.data.story = { flags: {}, endings: {} }; SaveData.save(); },
  // one line for the debug menu
  summary() {
    const s = this.data(), f = Object.keys(s.flags), e = Object.keys(s.endings);
    const t = (ms) => Math.floor(ms / 60000) + ':' + ('0' + Math.floor(ms / 1000) % 60).slice(-2);
    return 'Flags: ' + (f.length ? f.join(', ') : 'none') + '   Endings: ' + (e.length ? e.map((k) => k + ' x' + s.endings[k].times + ' (best ' + t(s.endings[k].bestMs) + ')').join(', ') : 'none');
  }
};

const StoryMixin = {
  // runStep: a split time each time the run moves to a new step
  storyStep() {
    if (!this.run || this.testMode) return;
    if (!this.run.splits) this.run.splits = [];
    this.run.splits.push({ stage: this.run.stageId, step: this.run.step, ms: Math.round(this.elapsedMs || 0) });
  },
  storyWin() {
    if (!this.run || this.testMode) return;
    Story.ending('main', this.elapsedMs || 0);
  }
};
