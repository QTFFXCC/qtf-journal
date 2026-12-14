import { useEffect, useMemo, useRef, useState } from 'react'
import { getLang } from './i18n'
import Lessons from './Lessons'

// QTF methods: theories, entry models and tools — each one a short scene drawn in dust, step by step.
// Box is 640×400 (y grows down). A scene: geometry per branch (named points), base steps + branch steps.
// Step: { t, d, to: [point names the price walks through], show: [overlay ids], hide: [overlay ids], arrows }
// Overlays: hline · fib · band · label · ring · zone · arrow · candles — declared once, shown by id.
const W = 640, H = 400, GOLD = '#f5a524'
const L = (ru, en) => ({ ru, en })
const tx = v => v == null ? '' : typeof v === 'string' ? v : (getLang() === 'ru' ? v.ru : v.en)
const TH = L('Теория', 'Theory'), MD = L('Модель', 'Model')

// ——— T1 · range expansion ———
const LV = 150
const T1 = {
  code: 'T1', kind: 'theory', name: L('Расширение диапазона', 'Range expansion'),
  idea: L('При расширении диапазона и закреплении выше него продолжение вероятнее разворота. Нет закрепления, есть отторжение — вероятнее разворот, и самый вероятный таргет — середина диапазона.',
    'When the range expands and price holds above it, continuation is more likely than a reversal. No hold and a rejection — a reversal is more likely, and the most likely target is the middle of the range.'),
  branches: [['A', L('Закрепление', 'Hold')], ['B', L('Отторжение', 'Rejection')]],
  geo: {
    A: { s: [30, 385], h: [200, LV], l1: [300, 300], h2: [410, 34], p3: [470, LV - 5], tgt: [606, 14] },
    B: { s: [30, 385], h: [200, LV], l1: [300, 300], h2: [410, 128], up: [432, 178], p3: [455, LV + 1], tgt: [530, 214] },
  },
  ov: g => ({
    level: { type: 'hline', y: LV, x1: g.h[0], color: GOLD, text: L('уровень расширения', 'expansion level'), tx: g.h[0] - 6, ty: LV - 10, draw: true },
    p1: { type: 'label', at: [g.l1[0], g.l1[1] + 26], text: '1', cls: 'pt' },
    p2: { type: 'label', at: [g.h2[0], g.h2[1] - 11], text: '2', cls: 'pt' },
    p3: { type: 'label', at: [g.p3[0], g.p3[1] + (g.up ? -14 : 28)], text: '3', cls: 'pt' },
    hold: { type: 'candles', at: [g.p3[0] + 6, LV - 13] },
    rej: { type: 'label', at: [(g.up?.[0] || 0) + 10, (g.up?.[1] || 0) + 18], text: L('отторжение', 'rejection'), cls: 'tag', anchor: 'start' },
    fib: { type: 'fib', y0: g.h2[1], y1: g.l1[1], x1: g.l1[0] + 10 },
    zoneA: { type: 'zone', at: g.p3, text: L('T + M = вход', 'T + M = entry'), tat: [630, g.p3[1] + 26], anchor: 'end' },
    zoneB: { type: 'zone', at: g.p3, text: L('T + M = вход', 'T + M = entry'), tat: [g.p3[0] - 22, g.p3[1] + 46] },
    tA: { type: 'hline', y: g.h2[1], x1: g.h2[0], color: '#fff', faint: true, text: L('вероятная цель: точка 2', 'likely target: point 2'), tx: 612, ty: g.h2[1] + 18, anchor: 'end' },
    tB: { type: 'ring', at: g.tgt, text: L('вероятная цель: 0.5', 'likely target: 0.5'), tat: [630, g.tgt[1] + 24], anchor: 'end' },
  }),
  base: [
    { t: L('Хай диапазона', 'Range high'), d: L('Импульс делает хай. Его уровень — граница диапазона.', 'An impulse prints a high. Its level is the edge of the range.'), to: ['s', 'h'], show: ['level'] },
    { t: L('Откат', 'Pullback'), d: L('Цена откатывает. Лоу отката — точка 1.', 'Price pulls back. The pullback low is point 1.'), to: ['l1'], show: ['p1'] },
    { t: L('Расширение', 'Expansion'), d: L('Цена выходит за хай и делает новый — точка 2. Диапазон расширен.', 'Price breaks the high and makes a new one — point 2. The range has expanded.'), to: ['h2'], show: ['p2'] },
  ],
  A: [
    { t: L('Ретест сверху', 'Retest from above'), d: L('Откат возвращается к уровню расширения — точка 3.', 'The pullback comes back to the expansion level — point 3.'), to: ['p3'], show: ['p3'] },
    { t: L('Закрепление — первая стрелка', 'Hold — the first arrow'), d: L('Свечи закрываются над уровнем. Идея: продолжение вероятнее разворота. Это одна стрелка вверх — ещё не сделка.', 'Candles close above the level. The idea: continuation is more likely than a reversal. That is one arrow up — not a trade yet.'), show: ['hold'], arrows: [['up', TH]] },
    { t: L('Модель — вторая стрелка', 'Model — the second arrow'), d: L('В точке 3 появляется модель входа вверх. Две стрелки в одну сторону — сделка.', 'An entry model up forms at point 3. Two arrows the same way — a trade.'), show: ['zoneA'], arrows: [['up', TH], ['up', MD, 'wait']] },
    { t: L('Вероятная цель — точка 2', 'Likely target — point 2'), d: L('Из точки 3 дойти до точки 2 вероятнее, чем до точки 1.', 'From point 3, reaching point 2 is more likely than reaching point 1.'), to: ['tgt'], show: ['tA'], arrows: [['up', TH], ['up', MD]] },
  ],
  B: [
    { t: L('Возврат под уровень', 'Back below the level'), d: L('Закрепления нет: цена возвращается под уровень расширения — отторжение.', 'No hold: price falls back below the expansion level — a rejection.'), to: ['up'], show: ['rej'] },
    { t: L('Сетка — первая стрелка', 'Grid — the first arrow'), d: L('Диапазон от точки 1 до точки 2. Идея: разворот вероятнее, цель 0.5. Одна стрелка вниз.', 'The range from point 1 to point 2. The idea: a reversal is more likely, target 0.5. One arrow down.'), show: ['fib'], arrows: [['down', TH]] },
    { t: L('Модель — вторая стрелка', 'Model — the second arrow'), d: L('Ретест уровня снизу. Модель входа вниз даёт вторую стрелку — сделка на коррекцию.', 'Price retests the level from below. An entry model down gives the second arrow — a correction trade.'), to: ['p3'], show: ['zoneB'], hide: ['rej'], arrows: [['down', TH], ['down', MD, 'wait']] },
    { t: L('Вероятная цель — 0.5', 'Likely target — 0.5'), d: L('Коррекция в середину диапазона — самый вероятный таргет.', 'A correction to the middle of the range is the most likely target.'), to: ['tgt'], show: ['tB'], arrows: [['down', TH], ['down', MD]] },
  ],
}

// ——— T2 · trade into the middle between a strong high and a strong low ———
const fy = f => 360 - f * 320                         // 0 = strong low (y 360), 1 = strong high (y 40)
const T2 = {
  code: 'T2', kind: 'theory', name: L('Между сильными экстремумами', 'Between strong extremes'),
  idea: L('После формирования сильного хая и сильного лоя развитие движения в обе стороны низковероятно. От границ 0.25 и 0.75 высоковероятно торговать в середину диапазона.',
    'Once a strong high and a strong low have formed, a move beyond either side is unlikely. From the 0.25 and 0.75 edges, trading into the middle of the range is high-probability.'),
  note: L('Здесь позицию можно брать без модели, но экстремумы должны быть значимыми и сформированы в определённое время — оно зависит от актива.', 'Here a position can be taken without a model, but the extremes must be significant and formed at a specific time — it depends on the asset.'),
  branches: [['A', L('От 0.25 к 0.5', 'From 0.25 to 0.5')]],
  geo: { A: { s: [30, 215], a: [85, 105], b: [150, 185], sh: [210, fy(1)], c: [300, 340], d: [345, 290], sl: [392, fy(0)], e: [435, 252], f: [478, 322], tgt: [548, fy(.5)] } },
  ov: g => ({
    prior: { type: 'hline', y: g.a[1], x1: g.a[0], x2: 250, color: '#fff', faint: true },
    shL: { type: 'label', at: [g.sh[0], g.sh[1] - 10], text: L('сильный хай', 'strong high'), cls: 'tag' },
    dem: { type: 'hline', y: g.c[1], x1: g.c[0], x2: 430, color: GOLD },
    slL: { type: 'label', at: [g.sl[0], g.sl[1] + 22], text: L('сильный лой', 'strong low'), cls: 'tag' },
    fib: { type: 'fib', y0: fy(1), y1: fy(0), x1: g.sh[0] + 14, inv: true },
    bands: { type: 'band', ys: [[fy(1), fy(.75)], [fy(.25), fy(0)]], x1: g.sh[0] + 14, text: L('зона работы', 'work zone'), tat: [590, fy(.25) + 16] },
    zone: { type: 'zone', at: g.f, text: L('I1 + T2 = вход', 'I1 + T2 = entry'), tat: [g.f[0] + 26, g.f[1] + 4], anchor: 'start' },
    tgt: { type: 'ring', at: g.tgt, text: L('вероятная цель: 0.5', 'likely target: 0.5'), tat: [590, g.tgt[1] - 14], anchor: 'end' },
  }),
  base: [
    { t: L('Сильный хай', 'Strong high'), d: L('Цена снимает прошлый хай, получает отторжение и пробивает локальный спрос — хай становится сильным (инструмент I1).', 'Price takes out the prior high, is rejected and breaks local demand — the high becomes strong (tool I1).'), to: ['s', 'a', 'b', 'sh', 'c'], show: ['prior', 'shL'] },
    { t: L('Сильный лой', 'Strong low'), d: L('Внизу то же зеркально: снятие лоя, отторжение и пробой локального предложения — лой становится сильным.', 'The same, mirrored, at the bottom: the low is taken out, rejected, and local supply breaks — the low becomes strong.'), to: ['d', 'sl', 'e'], show: ['dem', 'slL'] },
    { t: L('Диапазон', 'The range'), d: L('Между сильными хаем и лоем — диапазон 0–1. Выход за любую из границ низковероятен.', 'Between the strong high and low is a 0–1 range. A break of either edge is unlikely.'), show: ['fib', 'bands'] },
  ],
  A: [
    { t: L('Цена в зоне 0–0.25', 'Price in the 0–0.25 zone'), d: L('Откат приходит в нижнюю зону. Две стрелки вверх: сильный лой держит низ, теория ведёт к середине — модель не обязательна.', 'The pullback reaches the lower zone. Two arrows up: the strong low holds the bottom, the theory points to the middle — no model needed.'), to: ['f'], show: ['zone'], arrows: [['up', L('Сильный лой', 'Strong low')], ['up', TH]] },
    { t: L('Вероятная цель — 0.5', 'Likely target — 0.5'), d: L('Торгуем в середину диапазона.', 'Trade into the middle of the range.'), to: ['tgt'], show: ['tgt'], arrows: [['up', L('Сильный лой', 'Strong low')], ['up', TH]] },
  ],
}

// ——— T3 · range in range (each expansion corrects 50% of the previous range) ———
const f3 = f => 58 + f * 272                          // 0 = last high (y 58), 1 = base (y 330)
const T3 = {
  code: 'T3', kind: 'theory', name: L('Диапазон в диапазоне', 'Range in range'),
  idea: L('Когда цена с каждым расширением корректируется на 50% предыдущего диапазона и продолжает локальное движение — это перекупленность (перепроданность), затухание текущего тренда и сигнал на коррекцию. Таргет — основание диапазона.',
    'When every expansion is followed by a 50% correction of the previous range and the local move carries on, the market is overbought (oversold): the trend is fading and a correction is due. The target is the base of the range.'),
  note: L('После реакции на середину диапазона ищем модель входа, чтобы реализовать позицию к основанию.', 'After a reaction at the middle of the range, look for an entry model to take the position to the base.'),
  branches: [['A', L('Перекупленность → к основанию', 'Overbought → to the base')]],
  geo: { A: { s: [36, 398], h1: [140, 190], l1: [178, f3(1)], h2: [222, 168], l2: [258, 249], h3: [300, 124], l3: [338, 186], h4: [384, f3(0)], m1: [424, f3(.5)], lh: [456, 128], a: [470, 166], b: [482, 150], c: [496, 178], tgt: [590, f3(1)] } },
  ov: g => ({
    base: { type: 'label', at: [g.l1[0], g.l1[1] + 22], text: L('основание', 'base'), cls: 'tag' },
    e1: { type: 'hline', y: g.h1[1], x1: g.h1[0], x2: g.h2[0] + 40, color: GOLD },
    e2: { type: 'hline', y: g.h2[1], x1: g.h2[0], x2: g.h3[0] + 40, color: GOLD },
    e3: { type: 'hline', y: g.h3[1], x1: g.h3[0], x2: g.h4[0] + 40, color: GOLD },
    c2: { type: 'label', at: [g.l2[0], g.l2[1] + 20], text: '50%', cls: 'tag' },
    c3: { type: 'label', at: [g.l3[0], g.l3[1] + 20], text: '50%', cls: 'tag' },
    trig: { type: 'hline', y: 68, x1: 20, x2: 624, color: GOLD, draw: true, text: L('триггер', 'trigger'), tx: 24, ty: 62 },
    tArrow: { type: 'arrow', at: [g.h4[0] + 30, 50], dir: 'down', color: '#f2555a' },
    fib: { type: 'fib', y0: f3(0), y1: f3(1), x1: 200 },
    tgtL: { type: 'hline', y: f3(1), x1: g.l1[0], x2: 596, color: '#fff', faint: true, text: L('высоковероятная цель — основание', 'high-probability target — the base'), tx: 590, ty: f3(1) + 20, anchor: 'end' },
    mid: { type: 'ring', at: g.m1, text: L('реакция на 0.5', 'reaction at 0.5'), tat: [g.m1[0] + 12, g.m1[1] + 28], anchor: 'middle' },
    loc: { type: 'hline', y: g.a[1], x1: g.a[0] - 6, x2: 540, color: GOLD },
    zone: { type: 'zone', at: [g.c[0], g.c[1]], text: L('T + M = вход', 'T + M = entry'), tat: [g.c[0] + 22, 150], anchor: 'start' },
    done: { type: 'ring', at: g.tgt, text: '', tat: [0, 0] },
  }),
  base: [
    { t: L('Первый диапазон', 'The first range'), d: L('Импульс, хай и откат. Лой отката — основание всей конструкции.', 'An impulse, a high and a pullback. The pullback low is the base of the whole structure.'), to: ['s', 'h1', 'l1'], show: ['base'] },
    { t: L('Расширение и 50%', 'Expansion and 50%'), d: L('Цена обновляет хай и корректируется на 50% предыдущего диапазона.', 'Price makes a new high and corrects 50% of the previous range.'), to: ['h2', 'l2'], show: ['e1', 'c2'] },
    { t: L('Снова расширение и 50%', 'Again: expansion and 50%'), d: L('То же ещё раз: новый хай и коррекция в середину предыдущего диапазона. Диапазон в диапазоне.', 'Once more: a new high and a correction into the middle of the previous range. A range in a range.'), to: ['h3', 'l3'], show: ['e2', 'c3'] },
    { t: L('Расширение в триггер — первая стрелка', 'Expansion into the trigger — the first arrow'), d: L('Очередное расширение доходит до триггера. Перекупленность, тренд затухает — идея на коррекцию. Одна стрелка вниз.', 'The next expansion reaches the trigger. Overbought, the trend is fading — the idea is a correction. One arrow down.'), to: ['h4'], show: ['e3', 'trig', 'tArrow'], arrows: [['down', TH]] },
    { t: L('Сетка: цель — основание', 'Grid: the target is the base'), d: L('Диапазон от основания до последнего хая. Высоковероятная цель — основание (1).', 'The range from the base to the last high. The high-probability target is the base (1).'), show: ['fib', 'tgtL'], arrows: [['down', TH]] },
    { t: L('Реакция на середину', 'Reaction at the middle'), d: L('Цена доходит до 0.5 и реагирует. Теперь можно рассматривать модель входа.', 'Price reaches 0.5 and reacts. Now an entry model can be considered.'), to: ['m1', 'lh'], show: ['mid'], arrows: [['down', TH]] },
    { t: L('Модель — вторая стрелка', 'Model — the second arrow'), d: L('Под триггером формируется модель вниз: пробой локального лоя. Две стрелки вниз — сделка к основанию.', 'A model down forms below the trigger: the local low breaks. Two arrows down — a trade to the base.'), to: ['a', 'b', 'c'], show: ['loc', 'zone'], arrows: [['down', TH], ['down', MD, 'wait']] },
    { t: L('Цель — основание', 'Target — the base'), d: L('Позиция реализуется к основанию диапазона.', 'The position runs to the base of the range.'), to: ['tgt'], show: ['done'], arrows: [['down', TH], ['down', MD]] },
  ],
  A: [],
}

// ——— I1 · strong high / low ———
const I1 = {
  code: 'I1', kind: 'tool', name: L('Сильный хай / лой', 'Strong high / low'),
  idea: L('Каждый экстремум — концентрация высокой ликвидности. Хай становится сильным, когда цена второй раз сталкивается с предложением, получает отторжение и инициирует шортовую сторону пробоем локального спроса. Сильный лой — зеркально.',
    'Every extreme is a concentration of liquidity. A high becomes strong when price meets supply a second time, is rejected, and starts the short side by breaking local demand. A strong low is the mirror image.'),
  branches: [['A', L('Сильный хай', 'Strong high')]],
  geo: { A: { s: [40, 370], p1: [200, 150], p2: [300, 262], p3: [392, 112], p4: [462, 300] } },
  ov: g => ({
    l1: { type: 'hline', y: g.p1[1], x1: g.p1[0], x2: 430, color: '#fff', faint: true },
    n1: { type: 'label', at: [g.p1[0] - 22, g.p1[1] + 6], text: '1', cls: 'pt' },
    c1: { type: 'label', at: [g.p1[0] - 36, g.p1[1] - 16], text: L('предложение', 'supply'), cls: 'tag' },
    dem: { type: 'hline', y: g.p2[1], x1: g.p2[0], x2: 560, color: GOLD, draw: true },
    n2: { type: 'label', at: [g.p2[0], g.p2[1] + 28], text: '2', cls: 'pt' },
    c2: { type: 'label', at: [g.p2[0] + 22, g.p2[1] + 26], text: L('локальный спрос', 'local demand'), cls: 'tag', anchor: 'start' },
    n3: { type: 'label', at: [g.p3[0] + 22, g.p3[1] + 4], text: '3', cls: 'pt' },
    n4: { type: 'label', at: [g.p4[0] + 22, g.p4[1] + 8], text: '4', cls: 'pt' },
    a4: { type: 'arrow', at: [g.p4[0] + 4, g.p4[1] + 34], dir: 'down', text: L('инициация шорта', 'short side starts'), tat: [g.p4[0] + 22, g.p4[1] + 40] },
    strong: { type: 'ring', at: g.p3, text: 'STRONG HIGH', tat: [g.p3[0], g.p3[1] - 22], big: true },
  }),
  base: [
    { t: L('Столкновение с предложением', 'Meets supply'), d: L('Импульс упирается в предложение — точка 1. Экстремум = концентрация ликвидности.', 'The impulse runs into supply — point 1. An extreme = a concentration of liquidity.'), to: ['s', 'p1'], show: ['l1', 'n1', 'c1'] },
    { t: L('Локальный спрос', 'Local demand'), d: L('Откат находит локальный спрос — точка 2.', 'The pullback finds local demand — point 2.'), to: ['p2'], show: ['dem', 'n2', 'c2'] },
    { t: L('Повторное столкновение', 'Meets supply again'), d: L('Цена снимает хай 1, второй раз сталкивается с предложением и получает отторжение — точка 3.', 'Price takes out high 1, meets supply a second time and is rejected — point 3.'), to: ['p3'], show: ['n3'] },
    { t: L('Инициация шорта', 'The short side starts'), d: L('Пробой локального спроса — точка 4. Шортовая сторона инициирована.', 'Local demand breaks — point 4. The short side has started.'), to: ['p4'], show: ['n4', 'a4'] },
    { t: L('Хай 3 — сильный', 'High 3 is strong'), d: L('С этого момента хай 3 считается сильным хаем.', 'From here on, high 3 counts as a strong high.'), show: ['strong'] },
  ],
  A: [],
}

// ——— I2 · FVG ———
const I2 = {
  code: 'I2', kind: 'tool', name: L('FVG — опорная зона', 'FVG — a support zone'),
  idea: L('FVG — зона между диапазонами, концентрация ликвидности: уровень, где цена для стороны была очень привлекательной. Цена прошла предложение 1 и сформировала второй свинг, не протестировав его, — значит, даже по высокой цене был интерес покупать. FVG = сильная инициатива стороны.',
    'An FVG is the zone between ranges — a concentration of liquidity, a level where the price was very attractive to one side. Price went through supply 1 and formed a second swing without testing it, so there was interest to buy even at a high price. FVG = strong initiative from one side.'),
  branches: [['A', L('Бычий FVG', 'Bullish FVG')]],
  geo: { A: { s: [40, 392], p1: [160, 250], p11: [228, 348], p2: [322, 82], p12: [372, 150], up: [470, 12] } },
  ov: g => ({
    l1: { type: 'hline', y: g.p1[1], x1: g.p1[0], x2: 470, color: '#fff', faint: true },
    n1: { type: 'label', at: [g.p1[0] - 22, g.p1[1] + 6], text: '1', cls: 'pt' },
    n11: { type: 'label', at: [g.p11[0] + 6, g.p11[1] + 26], text: '1.1', cls: 'pt' },
    n2: { type: 'label', at: [g.p2[0] - 24, g.p2[1] + 4], text: '2', cls: 'pt' },
    s2: { type: 'label', at: [g.p2[0] - 36, g.p2[1] - 20], text: L('столкновение с предложением', 'meets supply'), cls: 'tag' },
    l12: { type: 'hline', y: g.p12[1], x1: g.p12[0], x2: 560, color: '#fff', faint: true },
    n12: { type: 'label', at: [g.p12[0] + 10, g.p12[1] + 26], text: '1.2', cls: 'pt' },
    gap: { type: 'band', ys: [[g.p12[1], g.p1[1]]], x1: 150, x2: 624, strong: true, text: L('FVG — опорная зона', 'FVG — support zone'), tat: [612, g.p12[1] + 52], anchor: 'end' },
  }),
  base: [
    { t: L('Предложение 1', 'Supply 1'), d: L('Импульс сталкивается с предложением — точка 1.', 'The impulse meets supply — point 1.'), to: ['s', 'p1'], show: ['l1', 'n1'] },
    { t: L('Откат', 'Pullback'), d: L('Откат — точка 1.1.', 'A pullback — point 1.1.'), to: ['p11'], show: ['n11'] },
    { t: L('Второй свинг', 'Second swing'), d: L('Цена проходит предложение 1 и снова сталкивается с предложением — точка 2.', 'Price goes through supply 1 and meets supply again — point 2.'), to: ['p2'], show: ['n2', 's2'] },
    { t: L('Без теста точки 1', 'No test of point 1'), d: L('Откат 1.2 не доходит до 1: даже по такой высокой цене есть интерес покупать.', 'Pullback 1.2 never reaches 1: there is interest to buy even at this high price.'), to: ['p12'], show: ['l12', 'n12'] },
    { t: L('FVG', 'FVG'), d: L('Зона между 1 и 1.2 — FVG: сильная инициатива покупателя, опорная зона и концентрация ликвидности.', 'The zone between 1 and 1.2 is the FVG: strong buyer initiative, a support zone and a concentration of liquidity.'), to: ['up'], show: ['gap'] },
  ],
  A: [],
}

// ——— I4 · consolidation ———
const CT = 170, CB = 250, CM = (CT + CB) / 2
const I4 = {
  code: 'I4', kind: 'tool', name: L('Консолидация', 'Consolidation'),
  idea: L('Границы консолидации — концентрация высокой ликвидности, а сама консолидация — справедливая цена (fair price). Поэтому высоковероятно торговать возврат в неё или продолжение после закрепления за границей.',
    'The edges of a consolidation are concentrations of liquidity, and the consolidation itself is fair price. So it is high-probability to trade the return into it, or the continuation after price holds outside an edge.'),
  branches: [['A', L('Возврат', 'Return')], ['B', L('Продолжение', 'Continuation')]],
  geo: {
    A: { s: [30, 360], a: [110, 176], b: [150, 246], c: [195, 174], d: [240, 248], e: [285, 172], f: [330, 244], x: [372, 205], br: [412, 128], back: [446, 210], tgt: [540, CB - 2] },
    B: { s: [30, 360], a: [110, 176], b: [150, 246], c: [195, 174], d: [240, 248], e: [285, 172], f: [330, 244], x: [372, 205], br: [412, 118], rt: [448, CT - 6], tgt: [580, 30] },
  },
  ov: g => ({
    top: { type: 'hline', y: CT, x1: 100, x2: 620, color: GOLD },
    bot: { type: 'hline', y: CB, x1: 100, x2: 620, color: GOLD },
    box: { type: 'band', ys: [[CT, CB]], x1: 100, x2: 400, text: L('fair price — справедливая цена', 'fair price'), tat: [240, CB + 22], anchor: 'middle' },
    liq: { type: 'label', at: [612, CT - 8], text: L('ликвидность', 'liquidity'), cls: 'tag', anchor: 'end' },
    out: { type: 'label', at: [g.br[0], g.br[1] - 14], text: L('выход за границу', 'break of the edge'), cls: 'tag' },
    ret: { type: 'label', at: [g.back?.[0] + 14, (g.back?.[1] || 0) - 4], text: L('возврат внутрь', 'back inside'), cls: 'tag', anchor: 'start' },
    tgtA: { type: 'ring', at: g.tgt, text: L('противоположная граница', 'the opposite edge'), tat: [g.tgt[0], g.tgt[1] + 24] },
    hold: { type: 'candles', at: [(g.rt?.[0] || 0) + 8, CT - 13] },
    tgtB: { type: 'label', at: [g.tgt[0] - 8, g.tgt[1] + 24], text: L('продолжение', 'continuation'), cls: 'tag', anchor: 'end' },
  }),
  base: [
    { t: L('Консолидация', 'Consolidation'), d: L('Цена ходит между двумя границами. Внутри — справедливая цена, на границах — ликвидность.', 'Price moves between two edges. Inside is fair price; the edges hold liquidity.'), to: ['s', 'a', 'b', 'c', 'd', 'e', 'f', 'x'], show: ['top', 'bot', 'box', 'liq'] },
    { t: L('Выход за границу', 'Break of an edge'), d: L('Цена выходит за верхнюю границу и забирает ликвидность.', 'Price breaks the upper edge and takes its liquidity.'), to: ['br'], show: ['out'] },
  ],
  A: [
    { t: L('Возврат внутрь', 'Back inside'), d: L('Закрепления нет — цена возвращается в консолидацию, к справедливой цене.', 'No hold — price returns into the consolidation, to fair price.'), to: ['back'], show: ['ret'] },
    { t: L('Цель — противоположная граница', 'Target — the opposite edge'), d: L('После возврата высоковероятен ход через середину к противоположной границе.', 'After the return a move through the middle to the opposite edge is high-probability.'), to: ['tgt'], show: ['tgtA'] },
  ],
  B: [
    { t: L('Закрепление', 'Hold'), d: L('Ретест границы снаружи, свечи закрываются над ней — закрепление.', 'A retest of the edge from outside; candles close above it — a hold.'), to: ['rt'], show: ['hold'] },
    { t: L('Продолжение', 'Continuation'), d: L('После закрепления высоковероятно продолжение движения.', 'After the hold a continuation is high-probability.'), to: ['tgt'], show: ['tgtB'] },
  ],
}

// ——— I5 · round numbers ———
const I5 = {
  code: 'I5', kind: 'tool', name: L('Круглые значения', 'Round numbers'),
  idea: L('Круглые значения — например, 100 000 на BTC или 4 000 на золоте — это тоже концентрация высокой ликвидности: к ним тянутся ордера, на них цена реагирует.',
    'Round numbers — say 100,000 on BTC or 4,000 on gold — are also concentrations of liquidity: orders cluster there and price reacts to them.'),
  branches: [['A', L('Золото · 4 000', 'Gold · 4,000')]],
  geo: { A: { s: [30, 380], a: [120, 286], b: [168, 330], c: [262, 202], d: [304, 268], e: [360, 222], f: [420, 300] } },
  ov: () => ({
    r1: { type: 'hline', y: 80, x1: 20, x2: 620, color: '#fff', faint: true, text: '4 100', tx: 612, ty: 74, anchor: 'end' },
    r2: { type: 'hline', y: 200, x1: 20, x2: 620, color: GOLD, draw: true, text: '4 000', tx: 612, ty: 194, anchor: 'end' },
    r3: { type: 'hline', y: 320, x1: 20, x2: 620, color: '#fff', faint: true, text: '3 900', tx: 612, ty: 314, anchor: 'end' },
    hit: { type: 'ring', at: [262, 202], text: L('реакция на круглом уровне', 'reaction at the round level'), tat: [262, 182] },
  }),
  base: [
    { t: L('Круглые уровни', 'Round levels'), d: L('Отмечаем круглые значения инструмента: 3 900, 4 000, 4 100.', 'Mark the round numbers of the instrument: 3,900, 4,000, 4,100.'), show: ['r1', 'r2', 'r3'] },
    { t: L('Подход к 4 000', 'Approach to 4,000'), d: L('Цена идёт к круглому значению — к концентрации ликвидности.', 'Price heads to the round number — to a concentration of liquidity.'), to: ['s', 'a', 'b', 'c'] },
    { t: L('Реакция', 'Reaction'), d: L('На круглом уровне цена реагирует.', 'Price reacts at the round level.'), to: ['d', 'e', 'f'], show: ['hit'] },
  ],
  A: [],
}

// ——— I6 · Fibonacci of ranges ———
const I6 = {
  code: 'I6', kind: 'tool', name: L('Фибоначчи диапазона', 'Range Fibonacci'),
  idea: L('Сетка диапазона 0 · 0.25 · 0.5 · 0.75 · 1. Середина 0.5 — справедливая цена диапазона, 0.25 и 0.75 — границы зон. Используется в теориях T1–T3.',
    'The range grid 0 · 0.25 · 0.5 · 0.75 · 1. The middle 0.5 is the range’s fair price; 0.25 and 0.75 mark the edge zones. Used in theories T1–T3.'),
  branches: [['A', L('Сетка', 'Grid')]],
  geo: { A: { s: [30, 300], lo: [120, 330], hi: [300, 70], m: [380, 200], u: [440, 120], v: [490, 160] } },
  ov: g => ({
    lo: { type: 'label', at: [g.lo[0], g.lo[1] + 24], text: L('лой', 'low'), cls: 'tag' },
    hi: { type: 'label', at: [g.hi[0], g.hi[1] - 12], text: L('хай', 'high'), cls: 'tag' },
    fib: { type: 'fib', y0: g.hi[1], y1: g.lo[1], x1: g.lo[0] + 10 },
    mid: { type: 'ring', at: g.m, text: L('0.5 — справедливая цена', '0.5 — fair price'), tat: [g.m[0] + 16, g.m[1] + 24], anchor: 'start' },
  }),
  base: [
    { t: L('Диапазон', 'The range'), d: L('Берём диапазон от лоя до хая.', 'Take the range from the low to the high.'), to: ['s', 'lo', 'hi'], show: ['lo', 'hi'] },
    { t: L('Сетка', 'The grid'), d: L('Делим на четверти: 0 · 0.25 · 0.5 · 0.75 · 1.', 'Split it into quarters: 0 · 0.25 · 0.5 · 0.75 · 1.'), show: ['fib'] },
    { t: L('Реакция на уровне', 'Reaction at a level'), d: L('Уровни сетки — концентрация ликвидности; середина 0.5 чаще всего даёт реакцию.', 'Grid levels are concentrations of liquidity; the middle, 0.5, reacts most often.'), to: ['m', 'u', 'v'], show: ['mid'] },
  ],
  A: [],
}

// ——— entry models ———
const RED = '#f2555a', MDL = L('Модель', 'Model')
const M1 = {
  code: 'M1', kind: 'model', name: L('Реакция и закрепление', 'Reaction and hold'),
  idea: L('Реакция на противоположный саплай / деманд и закрепление выше реакции (точка 4). Модель показывает невозможность продолжить движение. Стоп — за точкой 2.',
    'A reaction at the opposite supply / demand and a hold above the reaction (point 4). The model shows the market cannot continue its move. The stop goes beyond point 2.'),
  branches: [['A', L('Лонг', 'Long')]],
  geo: { A: { s: [24, 22], a: [92, 160], b: [140, 92], c: [205, 300], p1: [252, 222], p2: [306, 364], p3: [372, 196], pb: [412, 286], p4: [454, 184], up: [590, 50] } },
  ov: g => ({
    n1: { type: 'label', at: [g.p1[0], g.p1[1] - 12], text: '1', cls: 'pt' },
    l1: { type: 'hline', y: g.p1[1], x1: g.p1[0], x2: 400, color: '#fff', faint: true },
    n2: { type: 'label', at: [g.p2[0], g.p2[1] + 26], text: '2', cls: 'pt' },
    n3: { type: 'label', at: [g.p3[0], g.p3[1] - 12], text: '3', cls: 'pt' },
    l3: { type: 'hline', y: g.p3[1], x1: g.p3[0], x2: 520, color: GOLD },
    cant: { type: 'label', at: [g.p3[0] + 16, g.p3[1] + 34], text: L('не смогли продолжить вниз', 'could not continue down'), cls: 'tag', anchor: 'start' },
    n4: { type: 'label', at: [g.p4[0] + 50, g.p4[1] + 16], text: '4', cls: 'pt' },
    hold: { type: 'candles', at: [g.p4[0] + 6, g.p3[1] - 13] },
    entry: { type: 'ring', at: g.p4, text: L('вход', 'entry'), tat: [g.p4[0] - 18, g.p4[1] - 8], anchor: 'end' },
    stop: { type: 'hline', y: g.p2[1] + 12, x1: g.p2[0] - 20, x2: 620, color: RED, text: L('стоп — за точкой 2', 'stop — beyond point 2'), tx: 612, ty: g.p2[1] + 28, anchor: 'end' },
  }),
  base: [
    { t: L('Движение', 'The move'), d: L('Цена идёт вниз.', 'Price is moving down.'), to: ['s', 'a', 'b', 'c'] },
    { t: L('Реакция — точка 1', 'Reaction — point 1'), d: L('Реакция на противоположный деманд — точка 1.', 'A reaction at the opposite demand — point 1.'), to: ['p1'], show: ['n1', 'l1'] },
    { t: L('Лой — точка 2', 'Low — point 2'), d: L('Цена ещё раз пробует продолжить и делает лой — точка 2.', 'Price tries once more to continue and makes a low — point 2.'), to: ['p2'], show: ['n2'] },
    { t: L('Выше реакции — точка 3', 'Above the reaction — point 3'), d: L('Цена уходит выше точки 1 — точка 3. Продолжить движение не получилось.', 'Price runs above point 1 — point 3. The move could not continue.'), to: ['p3'], show: ['n3', 'l3', 'cant'] },
    { t: L('Откат', 'Pullback'), d: L('Откат после точки 3.', 'A pullback after point 3.'), to: ['pb'] },
    { t: L('Закрепление — точка 4', 'Hold — point 4'), d: L('Закрепление выше реакции 3 — точка 4. Вход; стоп за точкой 2.', 'A hold above reaction 3 — point 4. Entry; the stop goes beyond point 2.'), to: ['p4'], show: ['n4', 'hold', 'entry', 'stop'], arrows: [['up', MDL]] },
    { t: L('Реализация', 'The move plays out'), d: L('Модель — одна стрелка. Вместе с теорией или инструментом в ту же сторону это сделка.', 'The model is one arrow. Together with a theory or a tool the same way, it is a trade.'), to: ['up'], arrows: [['up', MDL], ['up', L('Теория / инструмент', 'Theory / tool')]] },
  ],
  A: [],
}

const yb = f => 360 - f * 320                         // big range: 0 = low (y 360), 1 = high (y 40)
const M11 = {
  code: 'M1.1', kind: 'model', name: L('Модель 1 в середине коррекции', 'Model 1 in the middle of a correction'),
  idea: L('Получить реакцию на саплай в середине диапазона, а в середине коррекции — модель 1. Таргет — хай диапазона, стоп — за точкой 2.',
    'Get a reaction at supply in the middle of the range, then model 1 in the middle of the correction. The target is the range high; the stop goes beyond point 2.'),
  branches: [['A', L('Лонг', 'Long')]],
  geo: { A: { s: [20, 396], lo: [70, yb(0)], hi: [170, yb(1)], c1: [240, 232], r: [272, yb(.5)], p2: [330, 318], p1: [390, 182], m: [430, 250], s3: [462, 212], dip: [482, 236], p3: [504, 204], tgt: [612, 46] } },
  ov: g => ({
    big: { type: 'fib', y0: yb(1), y1: yb(0), x1: 182, x2: 360, lx: 178, inv: true, la: 'end' },
    tgt: { type: 'hline', y: yb(1), x1: g.hi[0], x2: 624, color: '#fff', faint: true, text: L('таргет — хай', 'target — the high'), tx: 612, ty: yb(1) + 18, anchor: 'end' },
    sup: { type: 'hline', y: g.r[1], x1: g.r[0], x2: 400, color: GOLD },
    supL: { type: 'label', at: [g.r[0] - 4, g.r[1] - 12], text: L('саплай в середине', 'supply at the middle'), cls: 'tag' },
    n2: { type: 'label', at: [g.p2[0] - 18, g.p2[1] + 6], text: '2', cls: 'pt' },
    n1: { type: 'label', at: [g.p1[0], g.p1[1] - 12], text: '1', cls: 'pt' },
    mid: { type: 'hline', y: (g.p1[1] + g.p2[1]) / 2, x1: g.p2[0], x2: 600, color: '#fff', faint: true, text: L('середина коррекции 2–1', 'middle of correction 2–1'), tx: 600, ty: (g.p1[1] + g.p2[1]) / 2 - 8, anchor: 'end' },
    m1: { type: 'zone', at: g.m, text: '', tat: [0, 0] },
    l3: { type: 'hline', y: g.s3[1], x1: g.s3[0], x2: 515, color: '#fff', faint: true },
    n3: { type: 'label', at: [g.s3[0], g.s3[1] - 10], text: '3', cls: 'pt' },
    entry: { type: 'ring', at: g.p3, text: L('модель 1 → вход', 'model 1 → entry'), tat: [620, g.p3[1] + 12], anchor: 'end' },
    stop: { type: 'hline', y: g.p2[1] + 14, x1: g.p2[0] - 20, x2: 600, color: RED, text: L('стоп — за точкой 2', 'stop — beyond point 2'), tx: 600, ty: g.p2[1] + 30, anchor: 'end' },
  }),
  base: [
    { t: L('Диапазон', 'The range'), d: L('Импульс формирует диапазон от лоя до хая.', 'An impulse forms a range from the low to the high.'), to: ['s', 'lo', 'hi'], show: ['big', 'tgt'] },
    { t: L('Реакция на саплай в середине', 'Reaction at supply in the middle'), d: L('Коррекция; цена реагирует на саплай в середине диапазона (0.5).', 'A correction; price reacts at supply in the middle of the range (0.5).'), to: ['c1', 'r'], show: ['sup', 'supL'] },
    { t: L('Коррекция: 2 → 1', 'The correction: 2 → 1'), d: L('Цена делает лой 2 и уходит выше саплая — точка 1. Диапазон коррекции 2–1.', 'Price makes low 2 and runs above the supply — point 1. The correction range is 2–1.'), to: ['p2', 'p1'], show: ['n2', 'n1'] },
    { t: L('Середина коррекции', 'The middle of the correction'), d: L('Откат в середину коррекции — здесь ждём модель 1.', 'A pullback to the middle of the correction — wait for model 1 here.'), to: ['m'], show: ['m1', 'mid'] },
    { t: L('Модель 1 — вход', 'Model 1 — entry'), d: L('Реакция, откат и закрепление выше реакции — точка 3. Вход, стоп за точкой 2.', 'A reaction, a pullback and a hold above the reaction — point 3. Entry; the stop goes beyond point 2.'), to: ['s3', 'dip', 'p3'], show: ['l3', 'n3', 'entry', 'stop'], arrows: [['up', MDL]] },
    { t: L('Таргет — хай', 'Target — the high'), d: L('Позиция к хаю диапазона.', 'The position runs to the range high.'), to: ['tgt'], arrows: [['up', MDL], ['up', L('Теория / инструмент', 'Theory / tool')]] },
  ],
  A: [],
}

const M2 = {
  code: 'M2', kind: 'model', name: L('Двойная реаккумуляция', 'Double reaccumulation'),
  idea: L('Получить реакцию на саплай (1), дойти до деманда, без закрепления снести его (2) и закрепиться выше 1. Стоп — за лоем 2. Модель 2.2 — то же самое через две середины.',
    'Get a reaction at supply (1), reach demand, sweep it without a hold (2) and hold above 1. The stop goes beyond low 2. Model 2.2 is the same, through two middles.'),
  branches: [['A', L('Лонг', 'Long')]],
  geo: { A: { s: [20, 24], a: [100, 172], b: [150, 112], c: [206, 284], p1: [252, 214], d: [302, 326], p3: [352, 202], p2: [390, 354], e: [440, 188], up: [586, 52] } },
  ov: g => ({
    n1: { type: 'label', at: [g.p1[0] - 8, g.p1[1] - 12], text: '1', cls: 'pt' },
    sup: { type: 'hline', y: g.p1[1], x1: g.p1[0], x2: 470, color: GOLD },
    dem: { type: 'hline', y: g.d[1], x1: g.d[0], x2: 430, color: GOLD },
    demL: { type: 'label', at: [g.d[0] - 10, g.d[1] + 24], text: L('деманд', 'demand'), cls: 'tag' },
    n3: { type: 'label', at: [g.p3[0], g.p3[1] - 12], text: '3', cls: 'pt' },
    l3: { type: 'hline', y: g.p3[1], x1: g.p3[0], x2: 560, color: '#fff', faint: true },
    n2: { type: 'label', at: [g.p2[0] + 4, g.p2[1] + 26], text: '2', cls: 'pt' },
    sw: { type: 'label', at: [g.p2[0] + 20, g.p2[1] - 4], text: L('снесли без закрепа', 'swept, no hold'), cls: 'tag', anchor: 'start' },
    hold: { type: 'candles', at: [g.e[0] + 6, g.p3[1] - 13] },
    entry: { type: 'ring', at: g.e, text: L('закрепление выше 1 → вход', 'hold above 1 → entry'), tat: [g.e[0] + 16, g.e[1] + 26], anchor: 'start' },
    stop: { type: 'hline', y: g.p2[1] + 12, x1: g.p2[0] - 20, x2: 620, color: RED, text: L('стоп — за лоем 2', 'stop — beyond low 2'), tx: 612, ty: g.p2[1] + 28, anchor: 'end' },
  }),
  base: [
    { t: L('Движение', 'The move'), d: L('Цена идёт вниз.', 'Price is moving down.'), to: ['s', 'a', 'b', 'c'] },
    { t: L('Реакция на саплай — 1', 'Reaction at supply — 1'), d: L('Первая реакция — точка 1.', 'The first reaction — point 1.'), to: ['p1'], show: ['n1', 'sup'] },
    { t: L('До деманда', 'Down to demand'), d: L('Цена доходит до деманда.', 'Price reaches demand.'), to: ['d'], show: ['dem', 'demL'] },
    { t: L('Отскок — 3', 'Bounce — 3'), d: L('Отскок выше точки 1 — точка 3.', 'A bounce above point 1 — point 3.'), to: ['p3'], show: ['n3', 'l3'] },
    { t: L('Снос деманда — 2', 'Demand swept — 2'), d: L('Цена сносит деманд без закрепления — лой 2. Вторая реаккумуляция.', 'Price sweeps demand without a hold — low 2. The second reaccumulation.'), to: ['p2'], show: ['n2', 'sw'] },
    { t: L('Закрепление выше 1 — вход', 'Hold above 1 — entry'), d: L('Цена закрепляется выше 1 и 3. Вход; стоп за лоем 2.', 'Price holds above 1 and 3. Entry; the stop goes beyond low 2.'), to: ['e'], show: ['hold', 'entry', 'stop'], arrows: [['up', MDL]] },
    { t: L('Реализация', 'The move plays out'), d: L('Модель — одна стрелка; вторую даёт теория или инструмент в ту же сторону.', 'The model is one arrow; the second comes from a theory or a tool the same way.'), to: ['up'], arrows: [['up', MDL], ['up', L('Теория / инструмент', 'Theory / tool')]] },
  ],
  A: [],
}

const y22 = f => 340 - f * 280                        // big range: 0 = low (y 340), 1 = high (y 60)
const M22 = {
  code: 'M2.2', kind: 'model', name: L('Реаккумуляция через две середины', 'Reaccumulation through two middles'),
  idea: L('Та же модель 2, только через две середины: цена уходит выше середины большого диапазона, а затем в малом диапазоне реагирует на его середину, сносит деманд без закрепления и закрепляется выше реакции. Стоп — за самым лоем.',
    'The same model 2, through two middles: price runs above the middle of the big range, then in the small range reacts at its middle, sweeps demand without a hold and holds above the reaction. The stop goes beyond the lowest low.'),
  branches: [['A', L('Лонг', 'Long')]],
  geo: { A: { s: [30, 396], hi: [150, y22(1)], lo: [330, y22(0)], h2: [400, 170], d: [440, 282], b: [470, 226], p2: [496, 296], e: [532, 214], up: [612, 96] } },
  ov: g => ({
    big: { type: 'fib', y0: y22(1), y1: y22(0), x1: 160, x2: 330, lx: 156, inv: true, la: 'end' },
    mid1: { type: 'hline', y: y22(.5), x1: 250, x2: 420, color: GOLD, text: L('середина 1', 'middle 1'), tx: 258, ty: y22(.5) - 8 },
    hiL: { type: 'label', at: [g.h2[0], g.h2[1] - 12], text: L('выше середины', 'above the middle'), cls: 'tag' },
    dem: { type: 'hline', y: g.d[1], x1: g.d[0], x2: 540, color: GOLD },
    demL: { type: 'label', at: [g.d[0] - 8, g.d[1] + 22], text: L('деманд', 'demand'), cls: 'tag', anchor: 'end' },
    mid2: { type: 'hline', y: g.b[1], x1: g.b[0], x2: 620, color: '#fff', faint: true, text: L('середина 2', 'middle 2'), tx: 612, ty: g.b[1] + 18, anchor: 'end' },
    sw: { type: 'label', at: [g.p2[0] + 8, g.p2[1] + 22], text: L('снесли без закрепа', 'swept, no hold'), cls: 'tag', anchor: 'start' },
    n2: { type: 'label', at: [g.p2[0] - 16, g.p2[1] + 20], text: '2', cls: 'pt' },
    hold: { type: 'candles', at: [g.e[0] + 6, g.b[1] - 13] },
    entry: { type: 'ring', at: g.e, text: L('вход', 'entry'), tat: [g.e[0] - 16, g.e[1] - 12], anchor: 'end' },
    stop: { type: 'hline', y: g.lo[1] + 12, x1: g.lo[0] - 20, x2: 620, color: RED, text: L('стоп — за самым лоем', 'stop — beyond the lowest low'), tx: 612, ty: g.lo[1] + 28, anchor: 'end' },
  }),
  base: [
    { t: L('Большой диапазон', 'The big range'), d: L('Импульс и коррекция формируют большой диапазон.', 'An impulse and a correction form the big range.'), to: ['s', 'hi', 'lo'], show: ['big'] },
    { t: L('Выше середины 1', 'Above middle 1'), d: L('Цена уходит выше середины большого диапазона.', 'Price runs above the middle of the big range.'), to: ['h2'], show: ['mid1', 'hiL'] },
    { t: L('Малый диапазон', 'The small range'), d: L('Откат до деманда — малый диапазон.', 'A pullback to demand — the small range.'), to: ['d'], show: ['dem', 'demL'] },
    { t: L('Реакция на середину 2', 'Reaction at middle 2'), d: L('Отскок упирается в середину малого диапазона.', 'The bounce stalls at the middle of the small range.'), to: ['b'], show: ['mid2'] },
    { t: L('Снос деманда', 'Demand swept'), d: L('Цена сносит деманд без закрепления.', 'Price sweeps demand without a hold.'), to: ['p2'], show: ['sw', 'n2'] },
    { t: L('Закрепление — вход', 'Hold — entry'), d: L('Закрепление выше середины 2. Вход; стоп за самым лоем.', 'A hold above middle 2. Entry; the stop goes beyond the lowest low.'), to: ['e'], show: ['hold', 'entry', 'stop'], hide: ['sw'], arrows: [['up', MDL]] },
    { t: L('Реализация', 'The move plays out'), d: L('Модель — одна стрелка; вторую даёт теория или инструмент в ту же сторону.', 'The model is one arrow; the second comes from a theory or a tool the same way.'), to: ['up'], arrows: [['up', MDL], ['up', L('Теория / инструмент', 'Theory / tool')]] },
  ],
  A: [],
}

const SECTIONS = [['base', L('Основы', 'Basics')], ['theory', L('Теории', 'Theories')], ['model', L('Модели входа', 'Entry models')], ['tool', L('Инструменты', 'Tools')]]
export const METHODS = [T1, T2, T3, M1, M11, M2, M22, I1, I2, I4, I5, I6]

// ——— dust ———
function rng(seed) { let s = Math.max(1, Math.floor(seed)); return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const gauss = r => (r() + r() + r() - 1.5) / 1.5
function dust(pts, { gap = 2.6, per = 5, spread = 3.4, seed = 7 } = {}) {
  const out = [], r = rng(seed)
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / gap))
    for (let k = 0; k < n; k++) { const f = k / n
      for (let j = 0; j < per; j++) { const core = j === 0
        out.push({ x: x1 + (x2 - x1) * f + gauss(r) * (core ? 1 : spread), y: y1 + (y2 - y1) * f + gauss(r) * (core ? 1 : spread), a: core ? .5 + r() * .5 : .12 + r() * .45, s: core ? 1.1 + r() * 1.1 : .5 + r() * 1.2 }) } }
  }
  return out
}
const DUR = 2.6                                     // seconds per step; drawing takes the first 65%
const FIBS = [0, .25, .5, .75, 1]

function useWidth(ref) {
  const [w, setW] = useState(640)
  useEffect(() => { const el = ref.current; if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width || 640)); ro.observe(el); return () => ro.disconnect() }, [])
  return w
}

function Scene({ th, branch, step, prog }) {
  const g = th.geo[branch], steps = [...th.base, ...th[branch]], OV = useMemo(() => th.ov(g), [th, branch])
  const box = useRef(null), cv = useRef(null), w = useWidth(box)
  const segs = useMemo(() => { let last = null; return steps.map((s, i) => { const to = (s.to || []).map(k => g[k]); const pts = to.length ? (last ? [last, ...to] : to) : []; if (to.length) last = to[to.length - 1]; return pts.length > 1 ? dust(pts, { seed: 11 + i }) : [] }) }, [th, branch])
  const fibY = (o, f) => o.y0 + (o.y1 - o.y0) * (o.inv ? 1 - f : f)
  const statics = useMemo(() => { const r = rng(5), m = { bg: Array.from({ length: 900 }, () => ({ x: r() * W, y: r() * H, a: .03 + r() * .14, s: .5 + r() * 1.1 })) }
    Object.entries(OV).forEach(([id, o], i) => {
      if (o.type === 'hline') m[id] = dust([[o.x1, o.y], [o.x2 ?? 624, o.y]], o.faint ? { gap: 5, per: 2, spread: 1.2, seed: 30 + i } : { gap: 3, per: 3, spread: 1.8, seed: 30 + i })
      if (o.type === 'fib') m[id] = FIBS.map(f => ({ f, d: dust([[o.x1, fibY(o, f)], [o.x2 ?? 596, fibY(o, f)]], { gap: 5, per: 2, spread: 1.2, seed: 50 + f * 8 }) }))
      if (o.type === 'band') m[id] = o.ys.flatMap(([a, b], j) => { const rr = rng(70 + j), x2 = o.x2 ?? 596; return Array.from({ length: Math.round((b - a) * (x2 - o.x1) / 55 * (o.strong ? 1.8 : 1)) }, () => ({ x: o.x1 + rr() * (x2 - o.x1), y: a + rr() * (b - a), a: (o.strong ? .1 : .08) + rr() * .2, s: .5 + rr() * 1.1 })) })
    }); return m }, [th, branch])
  const shownAt = id => steps.findIndex(s => (s.show || []).includes(id)), hiddenAt = id => steps.findIndex(s => (s.hide || []).includes(id))
  const op = id => { const a = shownAt(id), h = hiddenAt(id); if (a < 0 || a > step || (h >= 0 && h <= step)) return 0; return a === step ? Math.max(0, Math.min(1, prog / .35)) : 1 }
  const drawP = Math.max(0, Math.min(1, prog / .65))
  const price = segs.flatMap((d, i) => i < step ? d : i === step ? d.slice(0, Math.ceil(d.length * drawP)) : [])
  const head = price[price.length - 1]

  useEffect(() => {
    const c = cv.current, ctx = c?.getContext?.('2d'); if (!ctx || !ctx.arc) return
    const dpr = Math.min(2, window.devicePixelRatio || 1), k = w / W
    c.width = Math.round(w * dpr); c.height = Math.round(w * H / W * dpr); ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); ctx.clearRect(0, 0, W, H)
    const put = (list, color, mul = 1, sz = 1) => { ctx.fillStyle = color; for (const p of list) { ctx.globalAlpha = Math.min(1, p.a * mul); ctx.beginPath(); ctx.arc(p.x, p.y, p.s * sz, 0, 6.2832); ctx.fill() } }
    put(statics.bg, '#fff')
    for (const [id, o] of Object.entries(OV)) { const v = op(id); if (!v || !statics[id]) continue
      if (o.type === 'band') put(statics[id], '#fff', v)
      if (o.type === 'fib') statics[id].forEach(({ f, d }) => put(d, '#fff', v * (f === .5 ? .9 : .4), .8))
      if (o.type === 'hline') { const d = statics[id]; put(o.draw && shownAt(id) === step ? d.slice(0, Math.ceil(d.length * drawP)) : d, o.color, v * (o.faint ? .45 : 1.1), o.faint ? .8 : 1) } }
    put(price, '#fff')
    if (head) { ctx.globalAlpha = .16; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(head.x, head.y, 8, 0, 6.2832); ctx.fill() }
    ctx.globalAlpha = 1
  })

  const T = (o, at, cls, anchor = 'middle', style) => <text x={at[0]} y={at[1]} className={'mt-' + cls} textAnchor={anchor} style={style}>{tx(o)}</text>
  return <div ref={box} className="mt-scene" role="img" aria-label={tx(th.name)}>
    <canvas ref={cv} className="mt-cv" />
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-svg">
      {Object.entries(OV).map(([id, o]) => { const v = op(id); if (!v) return null; const s = { opacity: v }
        if (o.type === 'hline') return o.text ? <g key={id} style={s}>{T(o.text, [o.tx, o.ty], o.color === GOLD ? 'gold' : 'tag', o.anchor || 'start')}</g> : null
        if (o.type === 'fib') return <g key={id} style={s}>{FIBS.map(f => <text key={f} x={o.lx ?? 604} y={fibY(o, f) + 4} textAnchor={o.la || 'start'} className="mt-fib" style={{ fontWeight: f === .5 ? 700 : 400 }}>{f}</text>)}</g>
        if (o.type === 'band') return o.text ? <g key={id} style={s}>{T(o.text, o.tat, 'tag', o.anchor || 'end', { opacity: .8 })}</g> : null
        if (o.type === 'label') return <g key={id} style={s}>{T(o.text, o.at, o.cls, o.anchor || 'middle')}</g>
        if (o.type === 'candles') return <g key={id} style={s}>{[0, 1, 2].map(i => <rect key={i} x={o.at[0] + i * 9} y={o.at[1]} width="4.5" height="10" rx="1" fill="#fff" opacity=".85" />)}</g>
        if (o.type === 'zone') return <g key={id} style={s}><circle cx={o.at[0]} cy={o.at[1]} r="18" className="mt-pulse" />{T(o.text, o.tat, 'tag', o.anchor || 'middle')}</g>
        if (o.type === 'ring') return <g key={id} style={s}><circle cx={o.at[0]} cy={o.at[1]} r={o.big ? 14 : 10} fill="none" stroke={o.big ? GOLD : '#fff'} strokeWidth={o.big ? 1.4 : 1} strokeDasharray="1 3" />{T(o.text, o.tat, o.big ? 'gold' : 'tag', o.anchor || 'middle', o.big ? { fontWeight: 700, letterSpacing: '.08em' } : undefined)}</g>
        if (o.type === 'arrow') { const [x, y] = o.at, d = o.dir === 'down' ? 1 : -1
          return <g key={id} style={s}><path d={`M${x} ${y - 16 * d}L${x} ${y}M${x - 5} ${y - 6 * d}L${x} ${y}L${x + 5} ${y - 6 * d}`} stroke={o.color || '#fff'} strokeWidth={o.color ? 2.4 : 1.6} fill="none" strokeLinecap="round" />{o.text && T(o.text, o.tat, 'tag', 'start')}</g> }
        return null })}
    </svg>
  </div>
}

// two arrows the same way = a trade
function Arrows({ list }) {
  if (!list?.length) return null
  const solid = list.filter(a => a[2] !== 'wait'), same = solid.length >= 2 && solid.every(a => a[0] === solid[0][0])
  return <div className={'mt-arrows' + (same ? ' go ' + solid[0][0] : '')}>
    {list.map(([d, l, st], i) => <span key={i} className={'mt-ar ' + d + (st === 'wait' ? ' wait' : '')}><i>{d === 'up' ? '↑' : '↓'}</i>{tx(l)}{st === 'wait' && <small>{tx(L(' — ждём', ' — waiting'))}</small>}</span>)}
    <b>{same ? tx(L('Две стрелки в одну сторону → сделка', 'Two arrows the same way → a trade')) : tx(L(`${solid.length} из 2 стрелок — ещё не сделка`, `${solid.length} of 2 arrows — not a trade yet`))}</b>
  </div>
}

export default function Methods({ settings, setSettings } = {}) {
  const [sec, setSec] = useState('base')
  const list = METHODS.filter(m => m.kind === sec)
  const [code, setCode] = useState('T1'), th = list.find(m => m.code === code) || list[0]
  const [branch, setBranch] = useState('A'), [step, setStep] = useState(0), [prog, setProg] = useState(0), [play, setPlay] = useState(true)
  const steps = th ? [...th.base, ...th[branch]] : [], last = steps.length - 1
  const reduce = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const st = useRef({ step, prog }); st.current = { step, prog }
  const multi = (th?.branches.length || 0) > 1
  const [loop, setLoop] = useState(0)
  useEffect(() => {
    if (!play || !th) return
    let raf, timer, t0 = performance.now(), from = st.current.prog
    const tick = now => {
      const p = reduce ? 1 : from + (now - t0) / 1000 / DUR
      if (p < 1) { setProg(p); raf = requestAnimationFrame(tick); return }
      const s = st.current
      if (s.step < last) { setStep(s.step + 1); setProg(0); from = 0; t0 = now + (reduce ? 1200 : 0) }
      else { setProg(1); timer = setTimeout(() => { if (multi) setBranch(b => { const i = th.branches.findIndex(x => x[0] === b); return th.branches[(i + 1) % th.branches.length][0] }); setStep(0); setProg(0); setLoop(n => n + 1) }, 2600); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); clearTimeout(timer) }
  }, [play, branch, last, reduce, th, loop])
  const pick = m => { setCode(m.code); setBranch('A'); setStep(0); setProg(0); setPlay(true) }
  const go = (b, s) => { setBranch(b); setStep(s); setProg(1); setPlay(false) }
  const tabs = <div className="mt-sec"><div className="seg">{SECTIONS.map(([k, l]) => <button key={k} className={sec === k ? 'on' : ''} onClick={() => { setSec(k); const f = METHODS.find(m => m.kind === k); if (f) pick(f) }}>{tx(l)}</button>)}</div></div>
  if (sec === 'base') return <div className="methods"><div className="card mt-head" style={{ paddingBottom: 6 }}>{tabs}</div><Lessons settings={settings} setSettings={setSettings} /></div>
  return <div className="methods">
    <div className="card mt-head">
      {tabs}
      <div className="mt-rule">{tx(L('Сделка = две стрелки в одну сторону. Теория — вероятностная идея, это одна стрелка; вторую даёт модель входа (или инструмент, где это указано).', 'A trade = two arrows the same way. A theory is a probabilistic idea — one arrow; the second comes from an entry model (or a tool, where stated).'))}</div>
      {th && <><div className="mt-tabs">{list.map(m => <button key={m.code} className={'pick' + (m.code === th.code ? ' on' : '')} onClick={() => pick(m)}>{m.code} · {tx(m.name)}</button>)}</div>
        {sec === 'model' && <p className="mt-idea mt-note">{tx(L('Модели 1–2 — это невозможность продолжить движение. Модель — одна стрелка; сделка — когда она совпадает с теорией или инструментом.', 'Models 1–2 show the market cannot continue its move. A model is one arrow; a trade is when it lines up with a theory or a tool.'))}</p>}
        {sec === 'tool' && <p className="mt-idea mt-note">{tx(L('Все инструменты — концентрация высокой ликвидности.', 'Every tool is a concentration of high liquidity.'))}</p>}
        <p className="mt-idea">{tx(th.idea)}</p>{th.note && <p className="mt-idea mt-note">{tx(th.note)}</p>}</>}
    </div>
    {!th ? <div className="card empty mt">{tx(sec === 'model' ? L('Модели входа M1–M3 появятся здесь — пришли первую.', 'Entry models M1–M3 will appear here — send the first one.') : L('Пока пусто.', 'Nothing here yet.'))}</div> :
    <div className="mt-grid">
      <div className="card mt-stage">
        <div className="mt-bar">
          {multi ? <div className="seg">{th.branches.map(([k, l]) => <button key={k} className={branch === k ? 'on' : ''} onClick={() => { setBranch(k); setStep(0); setProg(0); setPlay(true) }}>{tx(l)}</button>)}</div> : <span className="note">{tx(th.branches[0][1])}</span>}
          <div className="mt-ctl">
            <button className="btn sm" aria-label="Previous step" disabled={step === 0} onClick={() => go(branch, step - 1)}>‹</button>
            <button className="btn sm" onClick={() => { if (!play && step === last && prog >= 1) { setStep(0); setProg(0) } setPlay(p => !p) }}>{play ? tx(L('Пауза', 'Pause')) : '▶'}</button>
            <button className="btn sm" aria-label="Next step" disabled={step === last} onClick={() => go(branch, step + 1)}>›</button></div>
        </div>
        <Scene key={th.code} th={th} branch={branch} step={step} prog={prog} />
        <div className="mt-cap"><b>{step + 1}. {tx(steps[step]?.t)}</b><span>{tx(steps[step]?.d)}</span></div>
        <Arrows list={steps[step]?.arrows} />
      </div>
      <div className="card mt-steps">
        {th.branches.map(([k, l]) => <div key={k}>
          {multi && <div className="mt-sh">{tx(l)}</div>}
          {[...th.base, ...th[k]].map((s, i) => (k === th.branches[0][0] || i >= th.base.length) && <button key={i} className={'mt-step' + (branch === k && i === step ? ' on' : branch === k && i < step ? ' done' : '')} onClick={() => go(k, i)}>
            <i>{i + 1}</i><span><b>{tx(s.t)}</b><small>{tx(s.d)}</small></span></button>)}
        </div>)}
      </div>
    </div>}
  </div>
}
