#!/usr/bin/env node
/* Offline evaluator. Reads only an explicitly specified local synthetic file. */
'use strict';
const fs=require('node:fs');
const M=require('./engine.js');
const R=require('./replay.js');
function verify(args) {
  const [action,...tail]=args;
  if(action==='replay') {
    const replay=R.run(tail);
    console.log(JSON.stringify({log:replay.log,observations:replay.state,result:replay.result},null,2));
    return replay.result.status;
  }
  if(action==='blank'&&tail.length===0) {
    console.log(JSON.stringify(M.start('team'),null,2));return 'pass';
  }
  if(action==='evaluate'&&tail.length===1) {
    const stat=fs.statSync(tail[0]);
    if(!stat.isFile()||stat.size>16384)throw new TypeError();
    const state=JSON.parse(fs.readFileSync(tail[0],'utf8'));
    const report=M.report(state);
    console.log(M.receipt(state));
    return report.status;
  }
  throw new TypeError();
}
try {
  const status=verify(process.argv.slice(2));
  process.exitCode={pass:0,fail:1,unknown:2}[status];
} catch {
  console.error('Expected a published simulation or a valid synthetic observation file up to 16 KiB.');
  console.error('node check.js replay [handoff] [cancel] [retire] [observe]');
  console.error('node check.js blank');
  console.error('node check.js evaluate examples/transfer.json');
  process.exitCode=3;
}
