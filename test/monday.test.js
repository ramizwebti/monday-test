'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const M=require('../engine.js'), R=require('../replay.js');
const dir=path.join(__dirname,'..');
const asSummary=r=>[r.arrived,r.fail,r.unknown,r.pass];
function correct() {return R.run(R.all).state;}
function change(code,patch,due='h10') {
  const state=correct();state.due=due;Object.assign(state.rows[code],patch);
  return M.report(state).items.find(i=>i.id===code);
}
test('all rows arrived but three checks fail and one is unknown',()=>{
  assert.deepEqual(asSummary(M.report(M.start())),[6,3,1,2]);
  assert.deepEqual(R.run().state,M.start());
});
test('same source records across every combination of operational choices',()=>{
  const before=R.run().before;
  for(let mask=0;mask<16;++mask) {
    const keys=R.all.filter((k,i)=>(mask & (1<<i))!==0);
    const next=R.run(keys);
    assert.deepEqual(next.before,before);
    assert.equal(next.result.arrived,6);
    assert.equal(next.result.unknown,(mask&8)?0:1);
    assert.equal(next.result.fail,3-keys.filter(k=>k!=='observe').length);
    assert.equal(next.result.pass,keys.length+2);
    assert.equal(next.result.status,mask===15?'pass':mask===7?'unknown':'fail');
  }
});
test('state is independent across runs and samples are unchanged',()=>{
  const run=R.run();run.state.rows.M03.old='zero';run.before.M03.tasks=0;
  assert.equal(R.run().state.rows.M03.old,'one');assert.equal(R.run().before.M03.tasks,1);
  assert.throws(()=>{M.rules[0].fields[0].target='off';});
});
test('a blank team drill is never proof of a successful move',()=>{
  const r=M.report(M.start('team'));assert.deepEqual(asSummary(r),[0,0,6,0]);
  assert.equal(r.missing,21);assert.equal(r.status,'unknown');
});
test('a record can be missing, unverified, or present',()=>{
  for(const spec of M.rules) for(const [arrived,status] of [['no','fail'],['?','unknown'],['yes','pass']])
    assert.equal(change(spec.id,{arrived}).status,status);
});
test('an on-duty owner must acknowledge the task',()=>{
  for(const owner of ['team','off','nobody'])assert.equal(change('M01',{owner}).status,'fail');
  assert.equal(change('M01',{taken:'?'}).status,'unknown');
  assert.equal(change('M01',{taken:'no'}).status,'fail');
});
test('time comparison is chronological, including the 9 to 10 boundary',()=>{
  for(const due of ['h9','h10','h12'])for(const time of ['h9','h10','h12','none','late','?']){
    const expected=time==='?'?'unknown':Number(time.slice(1))<=Number(due.slice(1))?'pass':'fail';
    assert.equal(change('M01',{time},due).status,expected);
  }
});
test('a cancelled tag is insufficient while either reminder remains',()=>{
  for(const field of ['old','next'])for(const n of ['one','several']) assert.equal(change('M02',{[field]:n}).status,'fail');
  assert.equal(change('M02',{consent:'active'}).status,'fail');
  assert.equal(change('M02',{consent:'blank'}).status,'fail');
  assert.equal(change('M02',{consent:'?'}).status,'unknown');
});
test('missing, duplicate and stale original tasks all fail',()=>{
  for(const next of ['zero','several'])assert.equal(change('M03',{next}).status,'fail');
  assert.equal(change('M03',{old:'one'}).status,'fail');
  assert.equal(change('M03',{old:'one',next:'zero'}).status,'fail');
});
test('text only also excludes voice fallback',()=>{
  assert.equal(change('M04',{voice:'yes'}).status,'fail');
  assert.equal(change('M04',{channel:'call'}).status,'fail');
});
test('both staff and volunteer views need direct observations',()=>{
  for(const patch of [{staff:'?'},{volunteer:'?'}])assert.equal(change('M05',patch).status,'unknown');
  for(const patch of [{staff:'no'},{volunteer:'yes'}])assert.equal(change('M05',patch).status,'fail');
});
test('a transfer acknowledgment cannot be substituted for approval',()=>{
  for(const patch of [{reviewer:'no'},{state:'approved'},{state:'closed'},{released:'yes'}])
    assert.equal(change('M06',patch).status,'fail');
});
test('a failure stays visible in a partially observed case',()=>{
  const t=change('M01',{time:'late',owner:'?',taken:'?'});
  assert.equal(t.status,'fail');assert.equal(t.missing.length,2);assert.equal(t.bad.length,1);
});
test('every allowed value is checked on every case including all unknowns',()=>{
  let total=0;
  for(const spec of M.rules) {
    const fields=M.allFields(spec);
    const walk=(i,row)=>{
      if(i===fields.length) {
        total++;
        const match=fields.map(f=>{
          const val=row[f.key];
          if(val==='?')return 'unknown';
          const pass=f.key==='time'?['h9','h10'].includes(val):f.target===val;
          return pass?'pass':'fail';
        });
        const expected=match.includes('fail')?'fail':match.includes('unknown')?'unknown':'pass';
        assert.equal(M.evaluate(spec,row).status,expected);
        return;
      }
      const f=fields[i];
      for(const val of ['?',...Object.keys(f.values)])walk(i+1,{...row,[f.key]:val});
    };
    walk(0,{});
  }
  assert.ok(total>600);console.log('Exhaustive per-case combinations at 10 am:',total);
});
test('joint review cannot clear a technical failure or missing observation',()=>{
  const clear={resident:'clear',staff:'clear'};
  assert.equal(M.review(R.run().result,clear).status,'fail');
  assert.equal(M.review(R.run(['handoff','cancel','retire']).result,clear).status,'unknown');
});
test('either group can pause after a complete technical run',()=>{
  const r=M.report(correct());
  for(const key of ['staff','resident']){
    assert.equal(M.review(r,{resident:'clear',staff:'clear',[key]:'hold'}).status,'fail');
    assert.equal(M.review(r,{resident:'clear',staff:'clear',[key]:'pending'}).status,'unknown');
  }
  assert.equal(M.review(r,{resident:'clear',staff:'clear'}).status,'pass');
});
test('malformed, non-enumerated or extra data is rejected',()=>{
  for(const edit of [t=>{delete t.rows.M05;},t=>{t.rows.M10={};},t=>{t.rows.M01.owner='constructor';},
    t=>{t.rows.M01.owner=true;},t=>{t.rows.M02.extra='free text';},t=>{t.mode='production';},
    t=>{t.due='__proto__';},t=>{t.rows=[];},t=>{t.version='9';},t=>{t.rows.M01.owner=['on'];}]) {
    const t=correct();edit(t);assert.throws(()=>M.report(t),TypeError);
  }
  assert.throws(()=>M.review(R.run().result,{resident:'test',staff:'hold'}),TypeError);
  assert.throws(()=>R.run(['cancel','cancel']),TypeError);assert.throws(()=>R.run(['all']),TypeError);
});
test('published fixtures match the executable runs',()=>{
  for(const [name,actions] of [['transfer',[]],['reconciled',R.all]]){
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'examples',name+'.json'),'utf8')),R.run(actions).state);
  }
});
test('the report identifies the mode and the observation behind each verdict',()=>{
  const text=M.receipt(M.start());assert.match(text,/SIMULATED EXAMPLE/);
  assert.match(M.receipt(M.start('team')),/TEAM OBSERVATIONS/);
  assert.match(text,/Unverified .*volunteer.*Not checked/i);
  assert.match(text,/Expected By 10 am/);assert.match(text,/Retry/);
});
test('CLI separates success, failure, unknown and malformed input',()=>{
  for(const [args,status] of [[['evaluate','examples/transfer.json'],1],[['evaluate','examples/reconciled.json'],0],
    [['replay','handoff','cancel','retire'],2],[['replay',...R.all],0],[['evaluate','no-such-file'],3],[['replay','secret-string'],3]]){
    const proc=spawnSync(process.execPath,['check.js',...args],{cwd:dir,encoding:'utf8'});
    assert.equal(proc.status,status);assert.ok(!proc.stderr.includes('secret-string'));
  }
});
test('the web interface has no analytics, persistence, uploads or network API',()=>{
  const all=['app.js','index.html','engine.js','replay.js','style.css'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  assert.doesNotMatch(all,/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB)\b|type="file"|@import/);
  assert.match(all,/connect-src 'none'/);
});
test('a participant pause is the first result before technical checks on a team report',()=>{
  const t=correct(); t.mode='team';
  const text=M.teamReceipt(t,{resident:'hold',staff:'clear'});
  assert.match(text.split('\n')[1],/Paused by a reviewer/);
  assert.ok(text.indexOf('Pause and revisit')<text.indexOf('6 met'));
  assert.throws(()=>M.teamReceipt(correct(),{resident:'clear',staff:'clear'}),TypeError);
});
test('changing evidence reopens previous clear reviews while preserving every pause',()=>{
  const values=['hold','pending','clear'];
  for(const resident of values)for(const staff of values) {
    const first={resident,staff};const updated=M.revisit(first);
    assert.deepEqual(updated,{resident:resident==='hold'?'hold':'pending',staff:staff==='hold'?'hold':'pending'});
    assert.deepEqual(first,{resident,staff});
    assert.deepEqual(M.revisit(updated),updated);
  }
});
