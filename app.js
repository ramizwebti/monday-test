/* All input comes from fixed choices. No browser storage, requests or tracking. */
(() => {
  'use strict';
  const M=window.Monday, $=id=>document.getElementById(id);
  const put=(id,text)=>{$(id).textContent=text;};
  const names={pass:'Met',unknown:'Unverified',fail:'Failed'};
  const colors={pass:'#126047',unknown:'#95600b',fail:'#b43e2c'};
  const levels=['fail','unknown','pass'];
  const words=['No','One','Two','Three','Four','Five','Six'];
  const glyphs={pass:'M3 8l3 3 7-7',unknown:'M8 4v5m0 3v.1',fail:'M4 4l8 8M4 12l8-8'};
  const mark=s=>'<span class="check '+s+'" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="'+glyphs[s]+'"/></svg></span>';
  const replay=window.ShiftReplay;
  const data={example:replay.run().state,team:M.start('team')};
  let votes={resident:'pending',staff:'pending'};
  const selected={example:0,team:0};
  const previous=new Map();
  let mode='example',editing=false;
  const current=()=>data[mode];
  const spec=()=>M.rules[selected[mode]];
  const say=t=>put('live',t);
  const when=s=>s.replaceAll('{due}',M.deadline[current().due]);
  const modal=$('modal');
  const el=(tag,label,cls)=>{const item=document.createElement(tag);if(label!==undefined)item.textContent=label;if(cls)item.className=cls;return item;};
  const button=(label,cls,action)=>{
    const b=el('button',label,cls);b.type='button';b.addEventListener('click',action);return b;
  };
  function diagram(r) {
    // Each line is one fictional record. Its endpoint is the observed service result.
    const content=r.items.map((v,i)=>{
      const y=45+i*22, c=colors[v.status], key=v.id, k=selected[mode]===i;
      const x=154+i%3*12;
      const seen=current().rows[key].arrived==='yes';
      return (k?'<rect x="1" y="'+(y-10)+'" width="358" height="20" rx="6" fill="#e8eceb"/>':'')+
        '<text class="mark" x="11" y="'+(y+4)+'" fill="#586984">'+key+'</text>'+
        '<rect x="44" y="'+(y-4)+'" width="8" height="8" rx="1" fill="#263563"/>'+
        '<path d="M54 '+y+'H'+(x-7)+'" fill="none" stroke="#95a3b4" stroke-width="1.45"/>'+
        '<rect x="'+(x-4)+'" y="'+(y-4)+'" width="8" height="8" rx="1" stroke="#5e6980" fill="'+(seen?'#5e6980':'#f7f7f0')+'"/>'+
        '<path d="M'+(x+7)+' '+y+'H308" stroke="'+c+'" stroke-width="'+(k?2.3:1.5)+'" '+(v.status==='unknown'?'stroke-dasharray="4,4"':'')+'/>'+
        '<g transform="translate(322 '+y+')"><circle r="8" fill="'+c+'"/><path d="'+glyphs[v.status]+'" transform="translate(-6,-6) scale(.75)" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></g>';
    }).join('');
    $('map').innerHTML='<svg viewBox="0 0 360 182" xmlns="http://www.w3.org/2000/svg">'+
      '<g fill="#52617c"><text x="11" y="17">FRIDAY</text><text x="166" y="17" text-anchor="middle">TRANSFER</text><text x="349" y="17" text-anchor="end">MONDAY</text></g>'+
      '<path d="M2 27H357M2 174H357" stroke="#c8d1d2"/>'+content+'</svg>';
  }
  function summary(r) {
    const demo=mode==='example';
    for(const m of ['example','team'])$(m).setAttribute('aria-pressed',String(mode===m));
    $('teamBrief').hidden=demo;$('after').hidden=!demo;
    $('review').hidden=demo;$('compare').hidden=!demo;$('reviewSummary').hidden=demo;
    if(!demo)refreshVotes(r);
    $('due').value=current().due;
    put('kicker',demo?'Service continuity  /  Fictional example':'Service continuity  /  Team rehearsal');
    let first=r.arrived===6?'All six records moved.':r.arrived+' of 6 arrivals verified.';
    let second=r.fail?words[r.fail]+' '+(r.fail===1?'check failed.':'checks failed.'):
      r.unknown?words[r.unknown]+(r.unknown===1?' check is':' checks are')+' open.':'All six checks met.';
    if(!demo&&r.missing===r.items.reduce((n,x)=>n+x.checks.length,0)){
      first='Rehearse the switch.';second='Start with six cases.';
    }
    const pause=!demo&&Object.values(votes).includes('hold');
    if(pause) {
      first='A reviewer called a pause.';
      second='Review the concern.';
    }
    $('headline').replaceChildren(document.createTextNode(first+' '),el('span',second,pause?'fail':r.status));
    put('lead',demo?'A nonprofit changes software on Friday. Will people still get the follow-up they asked for on Monday?':'Use a training space or a paper exercise. A missing observation stays unverified. Your choices last only in this tab.');
    $('totals').innerHTML=levels.map(k=>'<span class="stat">'+mark(k)+r[k]+' '+names[k].toLowerCase()+'</span>').join('');
    diagram(r);
  }
  function choices(r) {
    const active=selected[mode];
    put('counter',String(active+1).padStart(2,'0')+' / 06');
    const list=$('cases'),pick=$('pick');
    list.replaceChildren();pick.replaceChildren();
    r.items.forEach((v,i)=>{
      const b=button(undefined,'caseRow',()=>choose(i));
      b.id='case-'+v.id;
      b.append(el('span',v.id,'num'),el('span',v.label));
      b.insertAdjacentHTML('beforeend',mark(v.status));
      b.setAttribute('aria-label',v.label+', '+names[v.status]);
      b.setAttribute('aria-current',String(active===i));
      b.setAttribute('aria-controls','caseTitle');
      list.append(b);
      const opt=el('option',v.id+' · '+v.label+' — '+names[v.status]);
      opt.value=String(i);opt.selected=active===i;pick.append(opt);
    });
    const demo=mode==='example';
    $('note').replaceChildren(el('strong',demo?'Simulated outcomes':'Only what you can verify'),
      document.createTextNode(demo?'Choose a check to see what happened. Test a fix or change one observation to see the result.':'Work through the six cards. Mark anything you cannot confirm as “Not checked.” No messages are sent.'));
  }
  function statusBox(v) {
    $('state').innerHTML='<span class="badge '+v.status+'">'+mark(v.status)+names[v.status]+'</span>';
    const exp=$('explain'), s=spec();
    exp.className='explain '+v.status;
    const title=v.status==='pass'?'Check met. ':v.status==='fail'?'What to revisit. ':'Evidence missing. ';
    const text=v.status==='pass'?s.want:v.status==='fail'?v.bad.map(c=>c.remedy).join(' '):mode==='example'?s.observe:('Still to check · '+v.missing.map(c=>c.question).join(' / '));
    const p=el('p');
    p.append(el('strong',title),document.createTextNode(when(text)));
    exp.replaceChildren(p);
    if(v.status==='fail'&&v.missing.length) p.append(document.createTextNode(' '+v.missing.length+' more observation'+(v.missing.length===1?' is':'s are')+' unchecked.'));
    if(v.status==='pass'&&mode==='example')p.append(document.createTextNode(' These results are simulated.'));
    const example=mode==='example';
    $('repair').hidden=!example||v.status==='pass';
    put('repair',v.status==='unknown'?'Simulate the missing check':'Simulate a fix');
    $('undo').hidden=!example||!previous.has(s.id);
    const final=selected[mode]===M.rules.length-1;
    $('next').innerHTML=(final?'Review report':'Next check')+' <span aria-hidden="true">→</span>';
    $('next').className=(!example||v.status==='pass')?'primary nextPrimary':'next';
  }
  function observations(v) {
    const box=$('observations'),demo=mode==='example',s=spec();
    const edit=!demo||editing;
    put('evidenceLabel',edit?'Record observations':'Observed on Monday');
    $('edit').hidden=!demo;
    put('edit',editing?'Done editing':'Change observations');
    $('edit').setAttribute('aria-expanded',String(editing));
    $('edit').setAttribute('aria-controls','observations');
    box.replaceChildren();
    const fields=M.allFields(s);
    v.checks.forEach((c,i)=>{
      const f=fields[i],line=el('div',undefined,'obs '+c.status);
      const lab=el(edit?'label':'span',undefined,'label');
      const fieldID='observed-'+f.key;
      lab.innerHTML=mark(c.status);
      lab.append(el('span',c.question));
      line.append(lab);
      if(edit) {
        lab.htmlFor=fieldID;
        const select=el('select');
        select.id=fieldID;
        for(const [key,value] of Object.entries({'?':'Not checked',...f.values})){
          const opt=el('option',value);opt.value=key;opt.selected=current().rows[s.id][f.key]===key;select.append(opt);
        }
        select.addEventListener('change',()=>{
          const row=current().rows[s.id];
          if(demo) previous.set(s.id,{...row});
          row[f.key]=select.value;if(!demo)reopen();
          const out=render(fieldID);
          say(s.label+'. '+names[out.items[selected[mode]].status]+'. '+out.fail+' failed, '+out.unknown+' unverified.');
        });
        line.append(select);
      } else {
        const val=el('span',c.observed,'value');
        if(c.status!=='pass')val.append(el('small','  ·  Expected '+c.target));
        line.append(val);
      }
      lab.append(el('span',', '+names[c.status],'sr'));
      box.append(line);
    });
  }
  function render(focus) {
    const r=M.report(current()),s=spec(),i=selected[mode];
    summary(r);choices(r);
    put('caseIndex','Check '+String(i+1).padStart(2,'0')+' / 06  ·  '+s.label);
    put('caseTitle',s.title);
    for(const key of ['friday','change','want'])put(key,when(s[key]));
    put('observe',s.observe);$('observe').hidden=mode==='example';
    observations(r.items[i]);statusBox(r.items[i]);
    if(focus && $(focus)) $(focus).focus({preventScroll:true});
    return r;
  }
  function choose(i) {
    if(!Number.isInteger(i)||i<0||i>=M.rules.length)return;
    selected[mode]=i;editing=false;
    const r=render('caseTitle');
    say(spec().label+'. '+names[r.items[i].status]+'.');
    const top=$('exercise').getBoundingClientRect().top;
    if(top<0||top>window.innerHeight*.47)$('exercise').scrollIntoView({block:'start'});
  }
  function switchMode(to) {
    if(mode===to)return;
    mode=to;editing=false;render();
    window.scrollTo(0,0);
    say(mode==='team'?'Team rehearsal. Enter only synthetic observations.':'Example restored.');
  }
  function close(){modal.close();}
  function show(title,nodes,actions) {
    put('modalTitle',title);
    $('modalBody').replaceChildren(...nodes);
    $('modalActions').replaceChildren(...actions);
    modal.showModal();modal.scrollTop=0;$('modalTitle').focus({preventScroll:true});
  }
  function guideNodes() {
    const intro=el('p','Run this exercise before a migration, during an outage drill or when replacing an automated queue. The question is whether the next shift can honor each commitment.');
    const list=el('ol');
    for(const [head,body] of [
      ['Choose two desks. ','One person plays the original team and another plays the receiving shift. Use paper or an isolated training space with all outbound contact off. Never use real cases or addresses.'],
      ['Agree on the rules. ','Ask staff and people who use the service to decide what would cause harm. Set a callback deadline together. Record additional concerns on paper. If these checks miss an important local rule, stop and adapt the exercise.'],
      ['Replay Friday. ','Set up the six fictional cards. Take a snapshot, then introduce the changes on each card. Give the second desk what the replacement workflow would actually show.'],
      ['Inspect Monday. ','Check assignments, pending actions, contact preferences and role previews. Record only what can be observed. Never actually send or release anything.'],
      ['Review together. ','One failed observation is enough to fail that case. Missing evidence leaves it unverified unless there is already a failure. Print the report before making changes, repeat, then compare. Either group can flag a reason to wait.']
    ]) {const li=el('li');li.append(el('strong',head),document.createTextNode(body));list.append(li);}
    const caution=el('p','The tool evaluates selected observations only. It cannot access another system, verify a worker’s account, certify a migration or decide whether to proceed. The example and the team drill keep separate state in memory. Reloading clears both.');
    return [intro,list,caution];
  }
  function fieldCards() {
    return M.rules.map(r=>{
      const s=el('section');s.append(el('h3',r.id+' · '+r.label));
      for(const [head,k] of [['Friday','friday'],['Change','change'],['Expected','want']]) {
        const p=el('p');p.append(el('strong',head+'  '),document.createTextNode(when(r[k])));s.append(p);
      }
      s.append(el('p','Observed   □ Met    □ Failed    □ Not checked'));
      return s;
    });
  }
  function printContent(guide) {
    const target=$('printArea');
    target.replaceChildren(el('h2','The Monday Test · '+(guide?'Field cards':'Rehearsal report')));
    if(guide)target.append(...guideNodes(),...fieldCards());
    else {
      const chunks=reportText().split('\n\n');
      target.append(...chunks.map(chunk=>{const s=el('section');s.append(el('pre',chunk));return s;}));
    }
  }
  let printingGuide=false;
  function print(guide){printingGuide=guide;printContent(guide);window.print();}
  function guide() {
    const details=el('details');details.append(el('summary','View all six fictional cards'),...fieldCards());
    show('How to run the test',[...guideNodes(),details],[button('Print field cards','lined',()=>print(true)),
      button(mode==='example'?'Start a rehearsal':'Continue rehearsal','primary',()=>{close();switchMode('team');})]);
  }
  function report() {
    const r=M.report(current());
    const head=el('p',r.fail?r.fail+' failed. Review the failed checks together before you repeat the drill.':
      r.unknown?'Important evidence is still missing. Record what you can verify.':'All six rehearsed checks were met. Local concerns still need a human decision.');
    const pre=el('pre',reportText(),'reporttext');pre.tabIndex=0;
    const copy=button('Copy report','lined',async()=>{
      try {await navigator.clipboard.writeText(pre.textContent);copy.textContent='Copied';}
      catch {const selection=window.getSelection();selection.removeAllRanges();const range=document.createRange();range.selectNodeContents(pre);selection.addRange(range);copy.textContent='Selected · use Ctrl/Cmd+C';}
    });
    const pending=r.items.findIndex(i=>i.status!=='pass');
    const needsReview=mode==='team'&&(Object.values(votes).includes('hold')||(pending<0&&Object.values(votes).includes('pending')));
    if(mode==='team')head.textContent=M.review(r,votes).detail;
    show('Rehearsal report',[head,pre],[copy,button('Print report','lined',()=>print(false)),
      button(needsReview?'Return to joint review':pending<0?'Close':'Review first open check','primary',()=>{close();if(needsReview)$('goReview').click();else if(pending>=0)choose(pending);})]);
  }
  function reset() {
    const demo=mode==='example';
    const go=()=>{data[mode]=demo?replay.run().state:M.start(mode);if(demo)previous.clear();else votes={resident:'pending',staff:'pending'};editing=false;close();choose(0);say('Rehearsal reset.');};
    show(demo?'Reset the example?':'Clear team observations?',
      [el('p',demo?'This restores the six simulated cases. Your team rehearsal will stay as it is.':'This clears this tab’s team observations and resets the callback deadline. The example will stay as it is.')],
      [button('Keep current work','lined',close),button(demo?'Reset example':'Clear rehearsal','primary',go)]);
  }
  function reopen() {
    votes=M.revisit(votes);
  }
  function refreshVotes(r) {
    for (const key of Object.keys(votes))$(key).value=votes[key];
    const review=M.review(r,votes);
    $('reviewStatus').className='reviewLine '+review.status;
    put('reviewStatus',review.detail);
    $('reviewSummary').className='reviewSummary '+review.status;
    const hold=Object.values(votes).includes('hold');
    const both=Object.values(votes).every(v=>v==='clear');
    const pending=Object.values(votes).filter(v=>v==='pending').length;
    const label=hold?'Joint review paused. ':both?'Both groups have reviewed. ':pending===1?'One group still needs to review. ':'Both groups still need to review. ';
    put('jointResult',hold?review.detail:label+(r.fail?'At least one check failed.':r.unknown?'Some evidence is missing.':both?'The decision to switch stays with the team.':'All six technical checks were met.'));
  }
  function reportText() {
    const state=current();
    if(mode==='example')return M.receipt(state);
    return M.teamReceipt(state,votes);
  }
  function compareRuns() {
    const body=el('div');
    body.append(el('p','Replay the same six fictional records twice. Both copies contain every record. Only the actions taken during the handoff differ. These runs are separate from any edits in the example.'));
    const picks=el('fieldset',undefined,'interventions');
    picks.append(el('legend','What changes in the second run?'));
    const controls=[];
    for (const [key,label] of Object.entries(replay.choices)) {
      const line=el('label'),box=el('input');box.type='checkbox';box.value=key;
      box.checked=key!=='observe';controls.push(box);
      line.append(box,document.createTextNode(label));picks.append(line);
    }
    const table=el('table',undefined,'comparison');
    const summary=el('p',undefined,'compareResult');summary.setAttribute('role','status');
    const base=replay.run().result;
    function update() {
      const actions=controls.filter(b=>b.checked).map(b=>b.value);
      const second=replay.run(actions).result;
      const head=el('thead'),tr=el('tr'),rows=el('tbody');
      for(const label of ['Check','Copy only','Second run'])tr.append(el('th',label));head.append(tr);
      const vals=(label,before,after,showStatus=true)=>{
        const r=el('tr');r.append(el('th',label));
        for (const result of [before,after]) {
          const v=el('td',showStatus?names[result]:result,showStatus?result:'');
          r.append(v);
        }
        rows.append(r);
      };
      vals('Records moved',base.arrived+'/6',second.arrived+'/6',false);
      base.items.forEach((e,i)=>vals(e.label,e.status,second.items[i].status));
      table.replaceChildren(head,rows);
      const unknown=second.unknown?' The volunteer view is still unverified.':'';
      summary.textContent='Second run · '+second.fail+' failed, '+second.unknown+' unverified, '+second.pass+' met.'+unknown;
    }
    for(const box of controls)box.onchange=update;
    const more=el('details');more.append(el('summary','What happens between Friday and Monday?'));
    const l=el('ol');for(const e of replay.events)l.append(el('li',e));more.append(l);
    body.append(picks,table,summary,more);update();
    show('Same records, different handoff',[body],[button('Close comparison','primary',close)]);
  }
  $('compare').onclick=compareRuns;
  $('goReview').onclick=()=>{
    $('review').scrollIntoView({block:'center'});
    $('resident').focus({preventScroll:true});
  };
  for(const key of Object.keys(votes)) $(key).onchange=e=>{
    votes[key]=e.target.value;summary(M.report(current()));say($('reviewStatus').textContent);
  };
  $('close').onclick=close;
  $('example').onclick=()=>switchMode('example');
  $('team').onclick=$('start').onclick=()=>switchMode('team');
  $('pick').onchange=e=>choose(Number(e.target.value));
  $('guide').onclick=$('instruction').onclick=guide;
  $('reset').onclick=reset;$('report').onclick=report;
  $('due').onchange=e=>{current().due=e.target.value;reopen();render('due');say('Callback time updated. '+names[M.report(current()).items[0].status]+'.');};
  $('edit').onclick=()=>{editing=!editing;render(editing?'observed-arrived':'edit');};
  $('repair').onclick=()=>{
    if(mode!=='example')return;
    const s=spec(),state=current();
    previous.set(s.id,{...state.rows[s.id]});state.rows[s.id]=M.fixture(s,'fixed',state.due);editing=false;
    const r=render('undo');say('Simulated '+s.label+' check met. '+r.fail+' failed and '+r.unknown+' unverified.');
  };
  $('undo').onclick=()=>{
    if(mode!=='example'||!previous.has(spec().id))return;
    current().rows[spec().id]=previous.get(spec().id);previous.delete(spec().id);editing=false;
    render('edit');say('Previous observation restored.');
  };
  $('next').onclick=()=>selected[mode]===M.rules.length-1?report():choose(selected[mode]+1);
  window.addEventListener('beforeprint',()=>printContent(printingGuide));
  window.addEventListener('afterprint',()=>{printingGuide=false;});
  render();
})();
