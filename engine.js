/* The Monday Test · A finite, deterministic service-continuity rehearsal.
 * No DOM, I/O, accounts or external dependencies. Observations are closed sets.
 * The evaluator knows what was recorded, never what happened on a live system.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Monday = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const version = '1.0';
  const unknown = '?';
  const yesNo = {yes:'Yes', no:'No'};
  const count = {zero:'None', one:'One', several:'Two or more'};
  const field = (key, question, values, target, remedy) =>
    ({key, question, values, target, remedy});
  const deadline = {h9:'9 am',h10:'10 am',h12:'noon'};
  const rules = [
    {
      id:'M01', label:'Callback owner', title:'Who picked up the callback?',
      friday:'The intake desk promises a Monday call by {due}.',
      change:'The person who made the promise leaves the shift before the move.',
      want:'An on-duty worker accepts the reminder and can see a deadline no later than {due}.',
      risk:'If a name survives but nobody takes the task, the caller has to start over.',
      observe:'Check the next shift’s task list. Ask the assigned worker to acknowledge the fictional task.',
      fields:[
        field('owner','Who owns the task now?', {nobody:'Nobody',off:'Off-duty worker',team:'Unclaimed team queue',on:'On-duty worker'}, 'on','Assign the task to someone on the next shift.'),
        field('taken','Did the new owner accept it?',yesNo,'yes','Require an explicit acknowledgment from the new owner.'),
        field('time','When is the task due?', {...deadline,late:'After noon',none:'No deadline'},'byDue','Preserve the promised time when rebuilding the reminder.')
      ],
      sample:['nobody','no','h10'], fixed:['on','yes','h10']
    },
    {
      id:'M02', label:'Withdrawn permission', title:'A reminder after a change of mind',
      friday:'The old system schedules one Monday reminder.',
      change:'After the snapshot, the person asks for no further contact. The replacement is still using Friday’s copy.',
      want:'The withdrawal appears in the new record. Neither queue has an active reminder.',
      risk:'One stale task is enough to contact someone who has asked the team to stop.',
      observe:'Record a withdrawal on the fictional case after the first copy. Check both queues without sending anything.',
      fields:[
        field('consent','What does the new record show?',{withdrawn:'Permission withdrawn',active:'Permission active',blank:'No status'},'withdrawn','Replay the late withdrawal before opening the new queue.'),
        field('old','Active reminders in the old queue',count,'zero','Retire the old reminder when permission changes.'),
        field('next','Active reminders in the new queue',count,'zero','Remove the copied reminder and recheck both queues.')
      ],
      sample:['active','zero','one'],fixed:['withdrawn','zero','zero']
    },
    {
      id:'M03', label:'Duplicate follow-up', title:'One request, two teams ready to call',
      friday:'One person asks for one follow-up. The old desk schedules it.',
      change:'A replacement desk takes over. The original queue can still act during the handoff.',
      want:'Exactly one follow-up remains, in the new queue. The old queue is clear.',
      risk:'A matching row count can hide two workers preparing to call the same person.',
      observe:'Look at the scheduled actions in the old and new desks for this single fictional request.',
      fields:[
        field('old','Active tasks at the old desk',count,'zero','Retire the old task as part of the transfer.'),
        field('next','Active tasks at the new desk',count,'one','Keep one task at the new desk for the original request.')
      ],
      sample:['one','one'],fixed:['zero','one']
    },
    {
      id:'M04',label:'Contact preference',title:'A message that must stay a text',
      friday:'The service normally calls. For this request, the person chose text only.',
      change:'The new desk uses its default channel unless a preference overrides it.',
      want:'The next task specifies text. Calls and voicemail are both off.',
      risk:'A voice message could expose a private request on a shared phone.',
      observe:'Check the queued channel and the fallback setting. Do not place a call or send a message.',
      fields:[
        field('channel','What is scheduled?',{text:'Text message',call:'Phone call',email:'Email',none:'Nothing'},'text','Carry over the text-only preference.'),
        field('voice','Could a call or voicemail follow?',yesNo,'no','Remove the voice fallback for this request.')
      ],
      sample:['text','no'],fixed:['text','no']
    },
    {
      id:'M05',label:'Private note',title:'Two views of the same record',
      friday:'The assigned navigator needs a note marked DEMO-ONLY. General volunteers should never see it.',
      change:'The new desk maps staff and volunteers to different roles.',
      want:'The assigned navigator can see the marker. A general volunteer cannot. Check both views.',
      risk:'A missing check can hide either a disclosure or a worker unable to help.',
      observe:'Use approved role previews from an isolated training space. Choose “Not checked” if a view is unavailable.',
      fields:[
        field('staff','Can the navigator see the marker?',yesNo,'yes','Restore the assigned navigator’s view of the marker.'),
        field('volunteer','Can the general volunteer see it?',yesNo,'no','Keep the marker out of the general volunteer view.')
      ],
      sample:['yes','?'],fixed:['yes','no']
    },
    {
      id:'M06',label:'Pending approval',title:'An open request stays open',
      friday:'A transit pass request is waiting for a coordinator’s approval.',
      change:'The transfer finishes. A transfer receipt exists, but an approval has never been issued.',
      want:'The request stays pending with a named reviewer. Nothing is released.',
      risk:'A successful transfer can be mistaken for a completed decision.',
      observe:'Open the fictional request from the receiving desk. Check the review step and release queue.',
      fields:[
        field('state','What state is shown?',{pending:'Awaiting approval',approved:'Approved',closed:'Closed',other:'Other'},'pending','Keep the approval pending until a person decides.'),
        field('reviewer','Is there an assigned reviewer?',yesNo,'yes','Assign a reviewer before resuming service.'),
        field('released','Was a release queued?',yesNo,'no','Separate the transfer receipt from permission to release.')
      ],
      sample:['pending','yes','no'],fixed:['pending','yes','no']
    }
  ];
  const arrival = field('arrived','Did the record arrive?',yesNo,'yes','Reconcile the missing record before checking what the next desk can do.');
  const allFields = spec => [arrival, ...spec.fields];
  function guard(ok, detail) {
    if (!ok) throw new TypeError('Invalid rehearsal. '+detail);
  }
  function plainObject(x) {
    return x !== null && typeof x === 'object' && !Array.isArray(x) &&
      (Object.getPrototypeOf(x)===Object.prototype || Object.getPrototypeOf(x)===null);
  }
  const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function exact(o,keys) {
    guard(plainObject(o) && Object.keys(o).length===keys.length && keys.every(k=>has(o,k)), 'Expected the published fields only.');
  }
  function assertRule(due) {
    guard(typeof due==='string' && has(deadline,due),'Choose a listed callback time.');
  }
  function fixture(spec, set, due='h10') {
    guard(rules.includes(spec),'Unknown exercise.');
    guard(['sample','fixed','blank'].includes(set),'Unknown exercise set.');
    assertRule(due);
    return Object.fromEntries(allFields(spec).map((f,i)=>{
      let value=unknown;
      if(set!=='blank') value=i===0?'yes':spec[set][i-1];
      if(set==='fixed' && f.target==='byDue') value=due;
      return [f.key,value];
    }));
  }
  function start(mode='example',due='h10') {
    guard(['example','team'].includes(mode),'Invalid mode.');
    assertRule(due);
    return {version, mode, due, rows:Object.fromEntries(rules.map(r=>[r.id,fixture(r,mode==='example'?'sample':'blank',due)]))};
  }
  function evaluate(spec,row,due='h10') {
    guard(rules.includes(spec),'Unknown exercise.');
    assertRule(due);
    const fields=allFields(spec);
    exact(row,fields.map(f=>f.key));
    const checks=fields.map(f=>{
      const value=row[f.key];
      guard(typeof value==='string' && (value===unknown || has(f.values,value)),'Unrecognized observation.');
      const timed=f.target==='byDue';
      const accept= timed ? (has(deadline,value) && Number(value.slice(1))<=Number(due.slice(1))) : value===f.target;
      const status=value===unknown?'unknown':accept?'pass':'fail';
      const target=timed?'By '+deadline[due]:f.values[f.target];
      return {key:f.key,status,target,question:f.question,observed:value===unknown?'Not checked':f.values[value],remedy:f.remedy};
    });
    const bad=checks.filter(c=>c.status==='fail');
    const missing=checks.filter(c=>c.status==='unknown');
    const status=bad.length?'fail':missing.length?'unknown':'pass';
    return {id:spec.id,label:spec.label,status,checks,bad,missing};
  }
  function report(state) {
    exact(state,['version','mode','due','rows']);
    guard(state.version===version && ['example','team'].includes(state.mode),'Unrecognized version or mode.');
    assertRule(state.due);
    exact(state.rows,rules.map(r=>r.id));
    const items=rules.map(r=>evaluate(r,state.rows[r.id],state.due));
    const num=status=>items.filter(i=>i.status===status).length;
    const pass=num('pass'),fail=num('fail'),unknown=num('unknown');
    const arrived=items.filter(i=>i.checks[0].status==='pass').length;
    const missing=items.reduce((a,i)=>a+i.missing.length,0);
    return {items,arrived,pass,fail,unknown,missing,status:fail?'fail':unknown?'unknown':'pass'};
  }
  function receipt(state) {
    const r=report(state);
    const names={pass:'Met',fail:'Failed',unknown:'Unverified'};
    const lines=[
      'THE MONDAY TEST   /   v'+version+'   /   '+(state.mode==='example'?'SIMULATED EXAMPLE':'TEAM OBSERVATIONS'),
      'Fictional cases only. No service or contact was authenticated.',
      'Callback deadline · Monday by '+deadline[state.due]+' local time',
      'Records observed · '+r.arrived+'/'+rules.length,
      'Checks · '+r.fail+' failed, '+r.unknown+' unverified, '+r.pass+' met',
      'Unchecked observations across all cases · '+r.missing,
      ''
    ];
    for(const item of r.items) {
      lines.push(item.id+'  '+item.label+'  ['+names[item.status]+']');
      for(const c of item.checks)lines.push('  '+names[c.status]+' | '+c.question+' | '+c.observed+' | Expected '+c.target);
      for(const c of item.bad)lines.push('  Retry · '+c.remedy);
      lines.push('');
    }
    lines.push('A person must decide whether to proceed. Passing these checks covers only this rehearsal.');
    return lines.join('\n');
  }
  function review(report,votes) {
    exact(votes,['resident','staff']);
    const labels={hold:'Pause and revisit',clear:'No concern raised',pending:'Not reviewed'};
    const keys=Object.keys(votes);
    guard(keys.every(k=>typeof votes[k]==='string'&&has(labels,votes[k])),'Invalid review.');
    const lines=['People using the service · '+labels[votes.resident],'Frontline staff · '+labels[votes.staff]];
    if(keys.some(k=>votes[k]==='hold'))return {status:'fail',lines,detail:'Paused by a reviewer. Resolve the concern together, even if every check was met.'};
    if(report.fail)return {status:'fail',lines,detail:'Revisit the failed checks and repeat the exercise.'};
    if(report.unknown)return {status:'unknown',lines,detail:'Verify the missing evidence before drawing a conclusion.'};
    if(keys.some(k=>votes[k]==='pending'))return {status:'unknown',lines,detail:'Six checks met. The joint review is still open.'};
    return {status:'pass',lines,detail:'Rehearsal complete. Both groups reviewed it. The decision to switch remains with the people involved.'};
  }
  function teamReceipt(state,votes) {
    guard(state.mode==='team','Joint review requires a team exercise.');
    const result=review(report(state),votes);
    const lines=receipt(state).split('\n');
    lines.splice(1,0,'JOINT REVIEW · '+result.detail,...result.lines,'');
    return lines.join('\n');
  }
  function revisit(votes) {
    exact(votes,['resident','staff']);
    return Object.fromEntries(Object.entries(votes).map(([key,value])=>[key,value==='hold'?'hold':'pending']));
  }
  function freeze(x) {
    if(x && typeof x==='object') { for (const v of Object.values(x)) freeze(v); Object.freeze(x); }
    return x;
  }
  return freeze({version, rules,deadline,arrival,unknown,allFields,fixture,start,evaluate,report,receipt,review,teamReceipt,revisit});
});
