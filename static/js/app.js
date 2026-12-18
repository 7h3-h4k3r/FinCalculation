$(function () {
  const C = (k, l, min, max, step, def) => ({ k, l, min, max, step, def, t: 'cur' });
  const P = (k, l, def, max = 30) => ({ k, l, min: 0, max, step: 0.1, def, t: 'pct' });
  const Y = (k, l, def, max = 40) => ({ k, l, min: 1, max, step: 1, def, t: 'yr' });
  const freq = { k: 'freq', l: 'Compounding', type: 'select', opts: [[365, 'Daily'], [12, 'Monthly'], [4, 'Quarterly'], [2, 'Half-yearly'], [1, 'Yearly']], def: 4 };
  const CALCS = {
    sip: { n: 'SIP', g: 'Mutual Funds & Equity', i: '📈', tip: 'Start early: time does the heavy lifting!', f: 'FV = P × [((1+r)^n − 1) / r] × (1+r), r = annual rate ÷ 12, n = months.',
      fields: [C('amount', 'Monthly SIP', 500, 200000, 500, 10000), P('rate', 'Expected return (% p.a.)', 12), Y('years', 'Duration (years)', 15)],
      extra: [{ k: 'adjust', l: 'Adjust for inflation', type: 'check' }, P('inflation', 'Inflation (% p.a.)', 6, 15)] },
    stepup: { n: 'Step-Up SIP', g: 'Mutual Funds & Equity', i: '🪜', tip: 'Step-up SIP grows much faster than flat SIP!', f: 'Monthly SIP rises each year by a % and/or a fixed ₹ amount; compounded monthly. Flat SIP shown for comparison.',
      fields: [C('amount', 'Starting monthly SIP', 500, 200000, 500, 10000), P('step', 'Annual step-up (%)', 10, 50), C('step_fixed', 'Annual step-up (₹)', 0, 20000, 100, 0), P('rate', 'Expected return (% p.a.)', 12), Y('years', 'Duration (years)', 20)] },
    lumpsum: { n: 'Lumpsum', g: 'Mutual Funds & Equity', i: '💰', tip: 'One shot, many years: patience pays.', f: 'A = P(1 + r/n)^(nt), here compounded yearly.',
      fields: [C('amount', 'Investment', 5000, 10000000, 5000, 100000), P('rate', 'Expected return (% p.a.)', 12), Y('years', 'Duration (years)', 10)] },
    swp: { n: 'SWP', g: 'Mutual Funds & Equity', i: '🏧', tip: 'Withdraw less than your corpus earns and it lasts forever.', f: 'Each month: withdraw, then balance grows by r/12. Withdrawal can step up yearly.',
      fields: [C('corpus', 'Initial corpus', 100000, 100000000, 50000, 5000000), C('withdrawal', 'Monthly withdrawal', 1000, 500000, 1000, 30000), P('rate', 'Expected return (% p.a.)', 9), P('step', 'Yearly withdrawal step-up (%)', 0, 15), Y('years', 'Duration (years)', 20)] },
    xirr: { n: 'XIRR', g: 'Mutual Funds & Equity', i: '🧮', tip: 'Investments negative, redemptions positive.', f: 'Solves Σ CFᵢ / (1+x)^((dᵢ−d₀)/365) = 0 using bisection on the server.', custom: 'xirr' },
    cagr: { n: 'CAGR', g: 'Mutual Funds & Equity', i: '🚀', tip: 'CAGR smooths bumpy returns into one number.', f: 'CAGR = (Ending / Beginning)^(1/years) − 1',
      fields: [C('begin', 'Beginning value', 1000, 10000000, 1000, 100000), C('end', 'Ending value', 1000, 100000000, 1000, 250000), Y('years', 'Years', 5)] },
    fd: { n: 'Fixed Deposit', g: 'Fixed Income & Post Office', i: '🏦', tip: 'Cumulative FDs compound; payout FDs pay you regularly.', f: 'Cumulative: A = P(1 + r/n)^(nt). Payout: interest = P × r / n per period.',
      fields: [C('amount', 'Deposit', 10000, 10000000, 5000, 100000), P('rate', 'Interest (% p.a.)', 7, 12), Y('years', 'Tenure (years)', 5, 10)],
      extra: [{ k: 'mode', l: 'Mode', type: 'select', opts: [['cumulative', 'Cumulative'], ['payout', 'Non-cumulative (payout)']], def: 'cumulative' }, freq] },
    rd: { n: 'Recurring Deposit', g: 'Fixed Income & Post Office', i: '🐖', tip: 'Banks compound RDs quarterly.', f: 'Each deposit grows at (1 + r/4)^(4t); compared with monthly compounding.',
      fields: [C('amount', 'Monthly deposit', 500, 100000, 500, 5000), P('rate', 'Interest (% p.a.)', 6.5, 12), Y('years', 'Tenure (years)', 5, 10)] },
    ppf: { n: 'PPF', g: 'Fixed Income & Post Office', i: '🏛️', tip: 'Max deposit is ₹1.5L a year. Extend in 5-year blocks.', f: 'Yearly compounding; tenure is 15 years plus optional 5-year extensions.',
      fields: [C('amount', 'Yearly deposit', 500, 150000, 500, 150000), P('rate', 'Interest (% p.a.)', 7.1, 10), { k: 'years', l: 'Tenure (15, 20, 25…)', min: 15, max: 50, step: 5, def: 15, t: 'yr' }] },
    si: { n: 'Simple Interest', g: 'Interest & Loans', i: '➕', tip: 'Simple interest never earns interest on interest.', f: 'SI = (P × R × T) / 100',
      fields: [C('amount', 'Principal', 1000, 10000000, 1000, 100000), P('rate', 'Rate (% p.a.)', 8, 30), Y('years', 'Time (years)', 5)] },
    ci: { n: 'Compound Interest', g: 'Interest & Loans', i: '✖️', tip: 'Interest on interest: the eighth wonder of the world.', f: 'A = P(1 + r/n)^(nt). The chart also plots simple interest.',
      fields: [C('amount', 'Principal', 1000, 10000000, 1000, 100000), P('rate', 'Rate (% p.a.)', 8, 30), Y('years', 'Time (years)', 10)], extra: [freq] },
    emi: { n: 'EMI / Loan', g: 'Interest & Loans', i: '🏠', tip: 'A small monthly prepayment can shave years off.', f: 'EMI = P·r·(1+r)^n / ((1+r)^n − 1), r = annual rate ÷ 12.',
      fields: [C('amount', 'Loan amount', 50000, 50000000, 50000, 3000000), P('rate', 'Interest (% p.a.)', 8.5, 25), Y('years', 'Tenure (years)', 20, 30), C('prepay', 'Extra prepayment / month', 0, 100000, 500, 0)] },
    goal: { n: 'Goal / Reverse SIP', g: 'Goals & Inflation', i: '🎯', tip: 'Name the goal, and the SIP falls out.', f: 'SIP = (Target − Savings × (1+i)^t) ÷ annuity-due factor. Lumpsum = shortfall ÷ (1+i)^t.',
      fields: [C('target', 'Target amount', 100000, 1000000000, 100000, 10000000), C('current', 'Current savings', 0, 100000000, 10000, 0), P('rate', 'Expected return (% p.a.)', 12), Y('years', 'Years', 15)] },
    inflation: { n: 'Inflation', g: 'Goals & Inflation', i: '🎈', tip: 'Today’s ₹50,000 will not buy the same life later.', f: 'Future cost = Expense × (1 + inflation)^years',
      fields: [C('amount', 'Monthly expense today', 1000, 1000000, 1000, 50000), P('rate', 'Inflation (% p.a.)', 6, 15), Y('years', 'Years', 20)] },
  };
  const GROUPS = ['Mutual Funds & Equity', 'Fixed Income & Post Office', 'Interest & Loans', 'Goals & Inflation'];
  const COL = ['#FFD166', '#06D6A0', '#73C2FB', '#FF8FA3', '#C8B6FF'];
  const PRESET = { yr: [5, 10, 15, 25], pct: [10, 12, 14] };
  let cur, last, short = false, charts = {}, timer, inputs = {};

  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const shortInr = n => { const a = Math.abs(n), s = n < 0 ? '-' : ''; return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} Cr` : a >= 1e5 ? `${s}₹${(a / 1e5).toFixed(2)} L` : inr(n); };
  const money = n => short ? shortInr(n) : inr(n);
  const toast = m => { const t = $('<div class="toast-b">').text('💬 ' + m).appendTo('#toasts'); setTimeout(() => t.fadeOut(300, () => t.remove()), 3500); };
  const show = id => { $('#home,#work,#saved').prop('hidden', true); $(id).prop('hidden', false); };

  function nav() {
    let h = '<a data-go="home" style="background:#FFD166">🏠 Home</a>';
    GROUPS.forEach((g, i) => { h += `<div class="grp">${g}</div>`; Object.entries(CALCS).filter(([, c]) => c.g === g).forEach(([k, c]) => h += `<a data-calc="${k}" style="background:${COL[i]}">${c.i} ${c.n}</a>`); });
    h += '<a data-go="saved" style="background:#C8B6FF;margin-top:20px">💾 Saved Scenarios</a>';
    $('#side').html(h);
    $('#calclist').html(Object.entries(CALCS).map(([k, c]) => `<option value="${c.n}">`).join(''));
  }
  function home() {
    let h = '<h2>What shall we work out today?</h2><div class="row g-3">';
    Object.entries(CALCS).forEach(([k, c], i) => h += `<div class="col-6 col-md-4 col-xl-3"><div class="card-toon tile" data-calc="${k}" style="background:${COL[i % 5]}">${c.i}<br>${c.n}</div></div>`);
    $('#home').html(h + '</div>');
  }
  function fieldHtml(f) {
    const pre = (PRESET[f.t] || []).filter(p => p >= f.min && p <= f.max).map(p => `<button type="button" class="pill" data-k="${f.k}" data-v="${p}">${p}${f.t === 'pct' ? '%' : 'Y'}</button>`).join('');
    return `<div class="field"><label>${f.l}</label><div class="top"><input type="number" class="form-control toon-in num" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${inputs[f.k]}"><input type="range" class="rng" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${inputs[f.k]}"></div>${pre}</div>`;
  }
  function extraHtml(e) {
    if (e.type === 'check') return `<div class="field"><label><span>${e.l}</span><input type="checkbox" class="chk" data-k="${e.k}" ${inputs[e.k] ? 'checked' : ''}></label></div>`;
    if (e.type === 'select') return `<div class="field"><label>${e.l}</label><select class="form-select toon-in sel" data-k="${e.k}">${e.opts.map(o => `<option value="${o[0]}" ${String(inputs[e.k]) === String(o[0]) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
    return fieldHtml(e);
  }
  function open(key, saved) {
    cur = key; const c = CALCS[key]; inputs = {};
    (c.fields || []).concat(c.extra || []).forEach(f => inputs[f.k] = f.def);
    if (saved) Object.assign(inputs, saved);
    $('#title').text(c.i + ' ' + c.n); $('#tip').text('Tip: ' + c.tip);
    $('#formula').html(`<b>The math</b><p class="mb-1">${c.f}</p><small>Illustrative estimates only: pre-tax and pre-exit-load.</small>`);
    $('#inputs').html(c.custom === 'xirr' ? xirrHtml() : (c.fields.map(fieldHtml).join('') + (c.extra || []).map(extraHtml).join('')));
    $('#ledger').prop('hidden', true); $('#charts').toggle(c.custom !== 'xirr'); $('#tbl').toggle(c.custom !== 'xirr');
    show('#work'); calc();
  }
  const xirrHtml = () => `<label class="fw-bold">Cash flows (one per line: YYYY-MM-DD, amount)</label><textarea id="xcsv" class="form-control toon-in" rows="9">${inputs.csv || '2022-01-01,-10000\n2023-01-01,-10000\n2024-01-01,-10000\n2025-01-01,38000'}</textarea><button class="btn-toon mt-3" id="xgo">Calculate XIRR</button>`;

  function payload() {
    if (CALCS[cur].custom === 'xirr') return { csv: $('#xcsv').val() };
    return inputs;
  }
  function calc() {
    $.ajax({ url: '/api/calculate/' + cur, method: 'POST', contentType: 'application/json', data: JSON.stringify(payload()) })
      .done(r => { last = r; render(r); })
      .fail(x => toast((x.responseJSON && x.responseJSON.error) || 'Something went wrong. Check your inputs.'));
  }
  const debounced = () => { clearTimeout(timer); timer = setTimeout(calc, 150); };

  function render(r) {
    $('#kpis').html(r.kpis.map((k, i) => `<div class="col-6"><div class="kpi" style="background:${COL[i % 5]}">${k[0]}<b>${typeof k[1] === 'number' ? (/%/.test(k[0]) ? k[1] + '%' : money(k[1])) : k[1]}</b></div></div>`).join(''));
    if (!r.chart.years.length) return;
    const ch = r.chart, last = r.kpis;
    const dark = $('html').attr('data-theme') === 'dark', tc = dark ? '#f5ecd7' : '#1E1E24';
    Chart.defaults.color = tc; Chart.defaults.font.family = 'Nunito';
    const ds = (l, d, c, extra) => Object.assign({ label: l, data: d, borderColor: '#1E1E24', borderWidth: 3, backgroundColor: c }, extra);
    const inv = ch.invested[ch.invested.length - 1], val = ch.value[ch.value.length - 1];
    charts.pie && charts.pie.destroy(); charts.line && charts.line.destroy();
    charts.pie = new Chart($('#pie'), { type: 'doughnut', data: { labels: ['Invested', 'Returns'], datasets: [{ data: [inv, Math.max(val - inv, 0)], backgroundColor: ['#73C2FB', '#FFD166'], borderColor: '#1E1E24', borderWidth: 3 }] }, options: { plugins: { tooltip: { callbacks: { label: c => ' ' + money(c.raw) } } } } });
    const sets = [ds('Invested', ch.invested, '#73C2FB', { type: 'bar' }), ds('Value', ch.value, '#06D6A0', { type: 'line', tension: .3, fill: false, borderColor: '#06D6A0' })];
    if (ch.second) sets.push(ds(ch.label2, ch.second, '#FF8FA3', { type: 'line', borderColor: '#FF8FA3', borderDash: [6, 4] }));
    charts.line = new Chart($('#line'), { data: { labels: ch.years.map(y => 'Y' + y), datasets: sets }, options: { plugins: { tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${money(c.raw)}` } } }, scales: { y: { ticks: { callback: v => shortInr(v) } } } } });
    $('#ledger').html(`<table class="ledger"><tr>${r.headers.map(h => `<th>${h}</th>`).join('')}</tr>${r.table.map(row => `<tr>${row.map((c, i) => `<td>${i ? money(c) : c}</td>`).join('')}</tr>`).join('')}</table>`);
  }

  function saved() {
    show('#saved');
    $.get('/api/scenarios', list => {
      let h = '<h2>Saved Scenarios</h2>' + (list.length ? '' : '<p>Nothing here yet. Run a calculator and press “Save scenario”.</p>');
      list.forEach(s => h += `<div class="card-toon d-flex justify-content-between align-items-center flex-wrap gap-2"><div><b>${$('<i>').text(s.name).html()}</b> (${(CALCS[s.calc_type] || {}).n})<br><small>${s.summary.map(k => k[0] + ': ' + (typeof k[1] === 'number' ? money(k[1]) : k[1])).join(' | ')}</small></div><div><button class="btn-toon load" data-id="${s.id}" data-t="${s.calc_type}">Reload</button> <button class="btn-toon del" style="background:#FF8FA3" data-id="${s.id}">Delete</button></div></div>`);
      $('#saved').html(h).data('list', list);
    });
  }

  // events
  $('body').on('click', '[data-calc]', function () { open($(this).data('calc')); })
    .on('click', '[data-go]', function () { const g = $(this).data('go'); g === 'saved' ? saved() : show('#home'); })
    .on('input', '.num,.rng', function () { const k = $(this).data('k'), v = parseFloat($(this).val()); if (isNaN(v)) return; inputs[k] = v; $(`[data-k="${k}"]`).not(this).filter('.num,.rng').val(v); debounced(); })
    .on('click', '.pill', function () { const k = $(this).data('k'), v = $(this).data('v'); inputs[k] = v; $(`[data-k="${k}"].num,[data-k="${k}"].rng`).val(v); calc(); })
    .on('change', '.chk', function () { inputs[$(this).data('k')] = this.checked; calc(); })
    .on('change', '.sel', function () { inputs[$(this).data('k')] = $(this).val(); calc(); })
    .on('click', '#xgo', calc)
    .on('click', '.del', function () { $.ajax({ url: '/api/scenarios/' + $(this).data('id'), method: 'DELETE' }).done(() => { toast('Deleted'); saved(); }); })
    .on('click', '.load', function () { const s = $('#saved').data('list').find(x => x.id == $(this).data('id')); open(s.calc_type, s.inputs); });
  $('#menu').click(() => $('#side').toggleClass('closed'));
  $('#short').click(function () { short = !short; $(this).text(short ? '₹ Full' : '₹ Short'); last && render(last); });
  $('#theme').click(function () { const d = $('html').attr('data-theme') !== 'dark'; $('html').attr('data-theme', d ? 'dark' : 'light'); try { localStorage.setItem('theme', d ? 'dark' : 'light'); } catch (e) {} $(this).text(d ? '☀️' : '🌙'); last && render(last); });
  $('#search').on('change', function () { const k = Object.keys(CALCS).find(k => CALCS[k].n.toLowerCase() === $(this).val().toLowerCase()); k ? open(k) : toast('No calculator with that name'); $(this).val(''); });
  $('#tbl').click(() => $('#ledger').prop('hidden', (_, v) => !v));
  $('#print').click(() => { $('#ledger').prop('hidden', false); window.print(); });
  $('#csv').click(() => { if (CALCS[cur].custom) return toast('CSV is available for schedule-based calculators'); location.href = '/api/export/csv/' + cur + '?' + $.param(inputs); });
  $('#save').click(() => { const name = prompt('Name this scenario'); if (name === null) return; $.ajax({ url: '/api/scenarios', method: 'POST', contentType: 'application/json', data: JSON.stringify({ name, calc_type: cur, inputs: payload(), summary: last.kpis }) }).done(() => toast('Saved!')); });

  try { const t = localStorage.getItem('theme'); if (t === 'dark') { $('html').attr('data-theme', 'dark'); $('#theme').text('☀️'); } } catch (e) {}
  nav(); home(); show('#home');
});
