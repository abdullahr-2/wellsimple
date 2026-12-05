import assert from 'node:assert/strict';
import {databricksApi} from '../pages/databricks_api.js';
const secret = process.env.WELLSIMPLE_TEST_SECRET;
assert.ok(secret);
const env = {DATABRICKS_CLIENT_SECRET: secret};
async function get(path) {
  const response = await databricksApi(new Request('https://example.invalid' + path),env);
  assert.equal(response.status,200,path + ': ' + (response.status === 200 ? '' : await response.text()));
  return response.json();
}
const riskPath = '/api/wells?sort=risk&limit=30&min_risk=0.4';
const [overview, pilot, scored, ranked, crews, assignments] = await Promise.all([
  get('/api/overview'), get('/api/pilot'), get(riskPath+'&rescore=true'),
  get(riskPath), get('/api/crews'), get('/api/assignments')
]);
assert.equal(scored.scored_wells,overview.producing_wells);
assert.equal(scored.high_risk_wells,overview.high_risk_wells);
assert.deepEqual(scored.wells.map(w=>w.uwi),ranked.wells.map(w=>w.uwi));
for (const path of ['/api/model', '/api/model/inputs']) {
  assert.equal((await databricksApi(new Request('https://example.invalid'+path),env)).status,404);
}
assert.equal(pilot.n_system+pilot.n_control,369);
assert.equal(crews.length,4);
assert.ok(ranked.wells.length);
assert.ok(assignments.length >= 3);
const detail=await get('/api/wells/'+encodeURIComponent(ranked.wells[0].uwi));
assert.ok(detail.precedents.length && detail.autopsy.notes.length);
console.log('Databricks service identity verified:',scored.scored_wells,'wells,',
  assignments.length,'existing assignments. Detail and pilot checks passed.');
