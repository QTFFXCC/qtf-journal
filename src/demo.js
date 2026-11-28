import { uid, ymd } from './utils'
export function demoData() {
  const accounts = [
    { id: uid(), name: 'TopStep 150K', firm: 'TopStep', size: 150000, target: 9000, maxDD: 4500, ddType: 'eod', status: 'Eval' },
    { id: uid(), name: 'FundedNext 100K', firm: 'FundedNext', size: 100000, target: 8000, maxDD: 6000, ddType: 'static', status: 'Funded' },
  ]
  const instrs = [['NQ', 20, 18000], ['GC', 100, 2650], ['SI', 5000, 31]]
  const trades = []; let seed = 7;
  // hidden edge per combo so Setups analytics shows a clear best/worst
  const edge = { T1: .08, T2: 0, T3: -.1, M1: -.05, M2: .1, M3: 0, I1: .05, I2: -.04, I3: 0 }
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const d = new Date(); d.setDate(d.getDate() - 120)
  for (let day = 0; day < 120; day++) {
    d.setDate(d.getDate() + 1); if ([0, 6].includes(d.getDay())) continue
    const k = 1 + Math.floor(rnd() * 3)
    for (let j = 0; j < k; j++) {
      const [instr, pv, px] = instrs[Math.floor(rnd() * instrs.length)]
      const side = rnd() > .5 ? 'Long' : 'Short'
      const sT = ['T1', 'T2', 'T3'][Math.floor(rnd() * 3)], sM = ['M1', 'M2', 'M3'][Math.floor(rnd() * 3)], sI = [['I1', 'I2', 'I3'][Math.floor(rnd() * 3)]]
      const sTarget = rnd() < .5 ? '0.5' : 'R', sRR = ['1:1', '1:2', '1:3'][Math.floor(rnd() * 3)]
      const win = rnd() < .5 + edge[sT] + edge[sM] + edge[sI[0]] + (sRR === '1:1' ? .1 : sRR === '1:3' ? -.1 : 0)
      const stopPts = instr === 'NQ' ? 18 : instr === 'GC' ? 6 : .08
      const rr = win ? (+sRR.split(':')[1]) * (.8 + rnd() * .3) : -(.8 + rnd() * .2)
      const mv = stopPts * rr, qty = instr === 'SI' ? 1 : 2 + Math.floor(rnd() * 3)
      const entry = +(px + rnd() * 20).toFixed(2), exit = +(entry + (side === 'Long' ? mv : -mv)).toFixed(2)
      const stop = +(entry + (side === 'Long' ? -stopPts : stopPts)).toFixed(2)
      const pnl = +(mv * pv * qty).toFixed(2), r = +(rr).toFixed(2)
      trades.push({ id: uid(), date: ymd(d), time: `${String(9 + Math.floor(rnd() * 3)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`,
        instr, side, ...(a => ({ accountId: a.id, account: a.name }))(accounts[Math.floor(rnd() * 2)]), setup: '', sT, sM, sI, sTarget, sRR,
        entry, exit, stop, qty, pnl, r, rating: 1 + Math.floor(rnd() * 5),
        tags: [...new Set(['HTF bias','Liquidity sweep','Range edge','VWAP','Volume','Session open'].filter(() => rnd() < (win ? .45 : .3)))], holdMin: Math.round(3 + rnd() * 55),
        mae: +(win ? Math.abs(stopPts) * pv * qty * rnd() * .7 : Math.abs(pnl) * (1 + rnd() * .03)).toFixed(2), mfe: +(win ? pnl * (1 + rnd() * .7) : Math.abs(pnl) * rnd() * .8).toFixed(2),
        emotion: ['Calm', 'Confident', 'FOMO', 'Fear'][Math.floor(rnd() * 4)], mistake: win ? 'None' : ['None', 'Early entry', 'Moved stop'][Math.floor(rnd() * 3)], onPlan: rnd() < (win ? .9 : .65) ? 'yes' : 'no', note: '', img: '' })
    }
  }
  // journal entries for most trading days
  const days = [...new Set(trades.map(t => t.date))].filter(() => rnd() < .8).map(date => {
    const dayPnl = trades.filter(t => t.date === date).reduce((a, t) => a + t.pnl, 0)
    const good = dayPnl > 0 ? .9 : .6
    return { id: date, date, plan: rnd() < .7 ? 'NQ: fade range edges after 9:45, max 3 trades' : '', bias: ['Long', 'Short', 'Neutral'][Math.floor(rnd() * 3)], mood: 2 + Math.floor(rnd() * 4), focus: 2 + Math.floor(rnd() * 4),
      rules: Object.fromEntries(['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].map(r => [r, rnd() < good])), review: '', lessons: '' }
  })
  return { trades, accounts, days }
}
