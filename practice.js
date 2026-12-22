// Positions refer to the written score. Time is measured in quarter notes.
const practice = (() => {
  function measures(events, duration) {
    const rows = [];
    for (const n of events) {
      if (rows.at(-1)?.id === n.m) continue;
      if (rows.length) rows.at(-1).end = n.t;
      rows.push({id:n.m, start:n.t, end:duration});
    }
    // Some kern files omit the number of the first full measure.
    for (const row of rows) {
      row.label = row.id === '0' ? (rows[1]?.id === '2' ? '1' : '弱起') : row.id;
    }
    return rows;
  }

  function locate(rows, q) {
    return rows.findLastIndex(row => row.start <= q + 1e-7);
  }

  function read(state, rows) {
    const defaults = {beat:0, hand:2, loop:null, countIn:false};
    if (!state || state.version !== 1 || !rows.length) return defaults;
    const index = id => rows.findIndex(row => row.id === id);
    const first = index(state.from), last = index(state.to);
    const loop = first >= 0 && last >= first ? {first, last} : null;
    const row = rows[index(state.measure)];
    let beat = row && Number.isFinite(state.offset) && state.offset >= 0 &&
      row.start + state.offset < row.end ? row.start + state.offset : 0;
    if (loop && (beat < rows[first].start || beat >= rows[last].end)) beat = rows[first].start;
    return {beat, hand:[0,1,2].includes(state.hand) ? state.hand : 2, loop, countIn:state.countIn === true};
  }

  function write(rows, q, hand, loop, countIn) {
    const pos = q >= rows.at(-1).end ? 0 : q;
    const row = rows[locate(rows,pos)];
    return {version:1, measure:row.id, offset:Math.max(0,pos-row.start), hand, countIn,
      from:loop ? rows[loop.first].id : null, to:loop ? rows[loop.last].id : null};
  }
  return {measures, locate, read, write};
})();
if (typeof module !== 'undefined') module.exports = practice;
