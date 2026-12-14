/* The same six source records, with different actions taken during the transition.
 * The output is a set of observations. The separate engine decides their status.
 */
(function(root,build) {
  'use strict';
  if(typeof module==='object' && module.exports) module.exports=build(require('./engine.js'));
  else root.ShiftReplay=build(root.Monday);
})(typeof globalThis!=='undefined'?globalThis:this,function(M) {
  'use strict';
  const choices=Object.freeze({
    handoff:'Assign the callback and get acknowledgment from the next shift',
    cancel:'Carry the withdrawal forward and cancel the queued reminder',
    retire:'Retire the original task when its replacement is active',
    observe:'Check the volunteer view as well as the staff view'
  });
  const events=Object.freeze([
    'Friday 16:00 · Copy the six training records into the receiving desk.',
    'Friday 16:10 · The original owner leaves the shift. The callback is due by 10 am Monday.',
    'Friday 16:20 · The second person withdraws permission at the original desk.',
    'Friday 16:30 · The replacement desk schedules the third follow-up.',
    'Monday 08:30 · Review both queues and the two training views before opening.'
  ]);
  const all=Object.freeze(Object.keys(choices));
  function snapshot(){
    return {
      M01:{assignee:'off',time:'h10'},
      M02:{consent:'active',reminders:1},
      M03:{tasks:1},
      M04:{channel:'text',voice:'no'},
      M05:{views:['navigator']},
      M06:{state:'pending',reviewer:'yes',released:'no'}
    };
  }
  function run(actions=[]) {
    if(!Array.isArray(actions)||actions.some(k=>!all.includes(k))||new Set(actions).size!==actions.length)
      throw new TypeError('Choose each published action at most once.');
    const before=snapshot(), oldDesk=snapshot(), newDesk=snapshot();
    // A copied request exists before the receiving desk schedules its own task.
    newDesk.M03.tasks=0;
    const count=n=>n===0?'zero':n===1?'one':'several';
    const canSee=role=>newDesk.M05.views.includes(role)?'yes':'no';
    const log=[];
    const record=(id,minute,action)=>log.push({id,minute,action});
    // The initial copy and all three changes are identical in every exercise.
    newDesk.M01.assignee='nobody';
    record('M01',10,'owner-left');
    oldDesk.M02.consent='withdrawn';oldDesk.M02.reminders=0;
    record('M02',20,'withdrawal-recorded-at-origin');
    newDesk.M03.tasks=1;
    record('M03',30,'replacement-task-scheduled');
    if(actions.includes('handoff')){
      newDesk.M01.assignee='on';
      newDesk.M01.acknowledged=true;
      record('M01',40,'handoff-accepted');
    }
    if(actions.includes('cancel')) {
      newDesk.M02.consent=oldDesk.M02.consent;
      if(newDesk.M02.consent==='withdrawn')newDesk.M02.reminders=0;
      record('M02',41,'withdrawal-reconciled');
    }
    if(actions.includes('retire')&&newDesk.M03.tasks===1) {
      oldDesk.M03.tasks=0;
      record('M03',42,'old-task-retired');
    }
    const observed=actions.includes('observe');
    if(observed)record('M05',43,'volunteer-view-checked');
    const rows={
      M01:{owner:newDesk.M01.assignee,taken:newDesk.M01.acknowledged?'yes':'no',time:newDesk.M01.time},
      M02:{consent:newDesk.M02.consent,old:count(oldDesk.M02.reminders),next:count(newDesk.M02.reminders)},
      M03:{old:count(oldDesk.M03.tasks),next:count(newDesk.M03.tasks)},
      M04:{channel:newDesk.M04.channel,voice:newDesk.M04.voice},
      M05:{staff:canSee('navigator'),volunteer:observed?canSee('volunteer'):'?'},
      M06:{state:newDesk.M06.state,reviewer:newDesk.M06.reviewer,released:newDesk.M06.released}
    };
    for(const id of Object.keys(rows)) rows[id].arrived=Object.hasOwn(newDesk,id)?'yes':'no';
    const state={version:M.version,mode:'example',due:'h10',rows};
    return {before,log,actions:[...actions],state,result:M.report(state)};
  }
  return Object.freeze({choices,events,all,run});
});
