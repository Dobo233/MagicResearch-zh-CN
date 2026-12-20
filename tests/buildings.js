'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { makeShim, buildKeyMap } = require('../patch/shim');
const dict = require('../patch/data/translations.json');
const pairs = [
  ['Mana Battery', 'Mana Batteries'],
  ['Mana Cascade', 'Mana Cascades'],
  ['Mana Crystal', 'Mana Crystals'],
  ['Dimensional Artifact', 'Dimensional Artifacts'],
  ['Researcher Villa', 'Researcher Villas']
];
const src = pairs.map(([b,u]) =>
  'getBuildingName(){return"'+b+'"} getName(){return"'+u+'"}'
).join('\n');
const script = makeShim(dict, buildKeyMap({}, src, dict), []).slice(8,-9);
const ctx = vm.createContext({});
vm.runInContext('class Storage {getItem(){return raw}};'+script, ctx);
for (const [building, upgrade] of pairs) {
  assert.notEqual(dict[building], dict[upgrade]);
  const save = name => ({
    resources: {}, buildings: {[building]: {current: 3}},
    flags: {['upgrade:'+name]: true},
    global: {flags: {['ever_upgrade:'+name]: true}}
  });
  for (const name of [building, upgrade, dict[building]]) {
    ctx.raw = JSON.stringify(save(name));
    for (const input of ['raw', 'new Storage().getItem("PlayerContextState")']) {
      const data = vm.runInContext('JSON.parse('+input+')', ctx);
      const flag = dict['upgrade:']+dict[upgrade];
      assert.equal(data.flags[flag], true);
      assert.equal(data.global.flags['ever_'+flag], true);
      assert.equal(data.buildings[dict[building]].current, 3);
      ctx.data = data;
      assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(data)',ctx)),save(upgrade));
    }
  }
}
console.log('OK: 5 building/upgrade pairs, import, localStorage and export');
