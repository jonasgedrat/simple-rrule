import { describe, it, expect } from 'vitest'

import { expandRRuleFromString } from '../src/expandRrule'

describe('expandRruleYear', () => {
  it.each([
    ['BYMONTH=6;BYMONTHDAY=10', '10'],
    ['BYMONTH=6', '21'],
  ])('expands %s in the first year and respects the range end', (rule, day) => {
    const { events } = expandRRuleFromString(
      `DTSTART:20240121T093000Z\nRRULE:FREQ=YEARLY;${rule}`,
      new Date('2024-01-01T00:00:00Z'),
      new Date('2026-04-01T00:00:00Z')
    )

    expect(events.map((event) => event.date.toISOString())).toEqual([
      `2024-06-${day}T09:30:00.000Z`,
      `2025-06-${day}T09:30:00.000Z`,
    ])
  })

  it('clamps the original DTSTART day independently for each February', () => {
    const { events } = expandRRuleFromString(
      'DTSTART:20230131T093000Z\nRRULE:FREQ=YEARLY;BYMONTH=2',
      new Date('2023-01-01T00:00:00Z'),
      new Date('2025-01-01T00:00:00Z')
    )

    expect(events.map((event) => event.date.toISOString())).toEqual([
      '2023-02-28T09:30:00.000Z',
      '2024-02-29T09:30:00.000Z',
    ])
  })

  it('returns no events when the first requested month is after the range', () => {
    const { events } = expandRRuleFromString(
      'DTSTART:20240121T093000Z\nRRULE:FREQ=YEARLY;BYMONTH=6;BYMONTHDAY=25',
      new Date('2024-01-01T00:00:00Z'),
      new Date('2024-05-31T23:59:59Z')
    )

    expect(events).toEqual([])
  })

  it.each([
    ['BYMONTH=6;BYMONTHDAY=10', '10'],
    ['BYMONTH=6', '21'],
  ])('keeps COUNT=1 for %s when June has already passed', (rule, day) => {
    const { events } = expandRRuleFromString(
      `DTSTART:20240721T093000Z\nRRULE:FREQ=YEARLY;${rule};COUNT=1`,
      new Date('2024-01-01T00:00:00Z'),
      new Date('2027-01-01T00:00:00Z')
    )

    expect(events).toEqual([
      { date: new Date(`2025-06-${day}T09:30:00Z`), index: 1 },
    ])
  })

  it(`expand rRule Year`, () => {
    const rRule =
      'DTSTART:20221215T100000Z\nRRULE:FREQ=YEARLY;INTERVAL=1;COUNT=5;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2022-12-16T10:00:00.000Z'),
      new Date('2030-05-31T10:00:00.000Z')
    )

    expect(r).not.toBeUndefined()
    if (r) {
      expect(r.events.length).toEqual(4)
      expect(r.events[0].date.toISOString()).toEqual('2023-12-15T10:00:00.000Z')
      expect(r.events[1].date.toISOString()).toEqual('2024-12-15T10:00:00.000Z')
      expect(r.events[2].date.toISOString()).toEqual('2025-12-15T10:00:00.000Z')
      expect(r.events[3].date.toISOString()).toEqual('2026-12-15T10:00:00.000Z')
    }
  })

  it(`expand rRule Year byMonth and byMonthDay`, () => {
    const rRule =
      'DTSTART:20221215T100000Z\nRRULE:FREQ=YEARLY;BYMONTHDAY=27;BYMONTH=12;COUNT=5;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2022-12-16T10:00:00.000Z'),
      new Date('2030-05-31T10:00:00.000Z')
    )

    expect(r).not.toBeUndefined()
    if (r) {
      expect(r.events.length).toEqual(5)

      expect(r.events[0].date.toISOString()).toEqual('2022-12-27T10:00:00.000Z')
      expect(r.events[1].date.toISOString()).toEqual('2023-12-27T10:00:00.000Z')
      expect(r.events[2].date.toISOString()).toEqual('2024-12-27T10:00:00.000Z')
      expect(r.events[3].date.toISOString()).toEqual('2025-12-27T10:00:00.000Z')
      expect(r.events[4].date.toISOString()).toEqual('2026-12-27T10:00:00.000Z')
    }
  })

  it(`expand rRule Year byMonth and byMonthDay in range`, () => {
    const rRule =
      'DTSTART:20221215T100000Z\nRRULE:FREQ=YEARLY;BYMONTHDAY=27;BYMONTH=1;COUNT=6;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2024-01-28T10:00:00.000Z'),
      new Date('2030-05-31T10:00:00.000Z')
    )
    const r2 = expandRRuleFromString(
      rRule,
      new Date('2025-01-10T10:00:00.000Z'),
      new Date('2030-05-31T10:00:00.000Z')
    )
    //   2022-01-27T10:00:00.000Z,1
    //   2023-01-27T10:00:00.000Z,2
    //   2024-01-27T10:00:00.000Z,3
    //   2025-01-27T10:00:00.000Z,4
    //   2026-01-27T10:00:00.000Z,5
    //   2027-01-27T10:00:00.000Z,6
    //   2028-01-27T10:00:00.000Z,7
    //   2029-01-27T10:00:00.000Z,8

    expect(r).not.toBeUndefined()
    if (r) {
      expect(r.events.length).toEqual(3)
      expect(r.events[0].index).toEqual(4)
      expect(r.events[0].date.getDate()).toEqual(27)
      expect(r2.events[0].date.getDate()).toEqual(27)
      expect(r.events[0].date.getMonth()).toEqual(0)
      expect(r2.events[0].date.getMonth()).toEqual(0)

      expect(r.events[0].date.toISOString()).toEqual('2025-01-27T10:00:00.000Z')
      const index = 5
      const d1 = r.events.find((x) => x.index === index)
      const d2 = r2.events.find((x) => x.index === index)
      expect(d1?.date).toEqual(d2?.date)
    }
  })

  it(`expand rRule Year byMonth and byMonthDay  until`, () => {
    const rRule =
      'DTSTART:20221215T123456Z\nRRULE:FREQ=YEARLY;BYMONTHDAY=20;BYMONTH=1;UNTIL=20240115T100000Z;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2022-01-28T10:00:00.000Z'),
      new Date('2030-05-31T10:00:00.000Z')
    )

    expect(r).not.toBeUndefined()
    if (r) {
      expect(r.events.length).toEqual(1)
      expect(r.events[0].index).toEqual(2)

      expect(r.events[0].date.toISOString()).toEqual('2023-01-20T12:34:56.000Z')
    }
  })

  it(`expand rRule Year byMonth bySetPos`, () => {
    const rRule =
      'DTSTART:20221215T100000Z\nRRULE:FREQ=YEARLY;BYDAY=MO;BYMONTH=1;BYSETPOS=2;COUNT=5;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2022-01-28T10:00:00.000Z'),
      new Date('2030-05-31T10:00:00.000Z')
    )

    //   { date: 2023-01-09T10:00:00.000Z, index: 1 },
    //   { date: 2024-01-08T10:00:00.000Z, index: 2 },
    //   { date: 2025-01-13T10:00:00.000Z, index: 3 },
    //   { date: 2026-01-12T10:00:00.000Z, index: 4 },
    //   { date: 2027-01-11T10:00:00.000Z, index: 5 }

    expect(r).not.toBeUndefined()
    if (r) {
      expect(r.events.length).toEqual(5)
      expect(r.events[0].index).toEqual(1)
      expect(r.events[4].index).toEqual(5)

      expect(r.events[0].date.toISOString()).toEqual('2023-01-09T10:00:00.000Z')
      expect(r.events[1].date.toISOString()).toEqual('2024-01-08T10:00:00.000Z')
      expect(r.events[2].date.toISOString()).toEqual('2025-01-13T10:00:00.000Z')
      expect(r.events[3].date.toISOString()).toEqual('2026-01-12T10:00:00.000Z')
      expect(r.events[4].date.toISOString()).toEqual('2027-01-11T10:00:00.000Z')
    }
  })

  it(`expand rRule Year byMonth bySetPos in range`, () => {
    const rRule =
      'DTSTART:20221215T100000Z\nRRULE:FREQ=YEARLY;BYDAY=MO;BYMONTH=1;BYSETPOS=2;COUNT=6;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2023-02-28T10:00:00.000Z'),
      new Date('2038-05-31T10:00:00.000Z')
    )
    const r2 = expandRRuleFromString(
      rRule,
      new Date('2026-01-01T10:00:00.000Z'),
      new Date('2038-05-31T10:00:00.000Z')
    )

    //   { date: 2023-01-09T10:00:00.000Z, index: 1 },
    //   { date: 2024-01-08T10:00:00.000Z, index: 2 },
    //   { date: 2025-01-13T10:00:00.000Z, index: 3 },
    //   { date: 2026-01-12T10:00:00.000Z, index: 4 },
    //   { date: 2027-01-11T10:00:00.000Z, index: 5 },
    //   { date: 2028-01-10T10:00:00.000Z, index: 6 }

    expect(r).not.toBeUndefined()
    if (r) {
      expect(r.events.length).toEqual(5)

      expect(r.events[0].date.toISOString()).toEqual('2024-01-08T10:00:00.000Z')
      expect(r.events[1].date.toISOString()).toEqual('2025-01-13T10:00:00.000Z')

      const index = 5
      const d1 = r.events.find((x) => x.index === index)
      const d2 = r2.events.find((x) => x.index === index)
      expect(d1?.date).toEqual(d2?.date)
    }
  })

  it('YEARLY: BYMONTHDAY=31 com BYMONTH=4 (abril nao tem dia 31) deve cair em abril clampado, nao em maio', () => {
    const rRule =
      'DTSTART:20220115T100000Z\nRRULE:FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=31;BYMONTH=4;COUNT=4;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2022-01-15T10:00:00.000Z'),
      new Date('2026-12-31T10:00:00.000Z')
    )

    expect(r.events.map((e) => e.date.toISOString())).toEqual([
      '2022-04-30T10:00:00.000Z',
      '2023-04-30T10:00:00.000Z',
      '2024-04-30T10:00:00.000Z',
      '2025-04-30T10:00:00.000Z',
    ])
  })

  it('YEARLY: DTSTART em fevereiro (28 dias) + BYMONTH=1 (jan) + BYMONTHDAY=31 deve cair em 31/jan, nao 28/jan', () => {
    const rRule =
      'DTSTART:20230205T100000Z\nRRULE:FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=31;BYMONTH=1;COUNT=5;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2023-02-05T10:00:00.000Z'),
      new Date('2028-12-31T10:00:00.000Z')
    )

    expect(r.events.map((e) => e.date.toISOString())).toEqual([
      '2024-01-31T10:00:00.000Z',
      '2025-01-31T10:00:00.000Z',
      '2026-01-31T10:00:00.000Z',
      '2027-01-31T10:00:00.000Z',
    ])
  })

  it('YEARLY: DTSTART em abril (30 dias) + BYMONTH=3 (mar) + BYMONTHDAY=31 nao deve grudar no dia 30', () => {
    const rRule =
      'DTSTART:20230410T100000Z\nRRULE:FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=31;BYMONTH=3;COUNT=4;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2023-04-10T10:00:00.000Z'),
      new Date('2027-12-31T10:00:00.000Z')
    )

    expect(r.events.map((e) => e.date.toISOString())).toEqual([
      '2024-03-31T10:00:00.000Z',
      '2025-03-31T10:00:00.000Z',
      '2026-03-31T10:00:00.000Z',
    ])
  })

  it('YEARLY: DTSTART em fevereiro (ano bissexto, 29 dias) + BYMONTH=12 + BYMONTHDAY=31 deve cair em 31/dez', () => {
    const rRule =
      'DTSTART:20240215T100000Z\nRRULE:FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=31;BYMONTH=12;COUNT=4;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2024-02-15T10:00:00.000Z'),
      new Date('2028-12-31T10:00:00.000Z')
    )

    expect(r.events.map((e) => e.date.toISOString())).toEqual([
      '2024-12-31T10:00:00.000Z',
      '2025-12-31T10:00:00.000Z',
      '2026-12-31T10:00:00.000Z',
      '2027-12-31T10:00:00.000Z',
    ])
  })

  it('YEARLY: DTSTART em fevereiro + BYMONTH=2 + BYMONTHDAY=29 (ano comum clampado para 28, bissexto 29)', () => {
    const rRule =
      'DTSTART:20230201T100000Z\nRRULE:FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=29;BYMONTH=2;COUNT=5;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2023-02-01T10:00:00.000Z'),
      new Date('2028-12-31T10:00:00.000Z')
    )

    expect(r.events.map((e) => e.date.toISOString())).toEqual([
      '2023-02-28T10:00:00.000Z',
      '2024-02-29T10:00:00.000Z',
      '2025-02-28T10:00:00.000Z',
      '2026-02-28T10:00:00.000Z',
      '2027-02-28T10:00:00.000Z',
    ])
  })

  it('YEARLY: DTSTART em junho (30 dias) + BYMONTH=1 + BYMONTHDAY=31 nao deve ficar no dia 30', () => {
    const rRule =
      'DTSTART:20230615T100000Z\nRRULE:FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=31;BYMONTH=1;COUNT=4;WKST=SU'

    const r = expandRRuleFromString(
      rRule,
      new Date('2023-06-15T10:00:00.000Z'),
      new Date('2027-12-31T10:00:00.000Z')
    )

    expect(r.events.map((e) => e.date.toISOString())).toEqual([
      '2024-01-31T10:00:00.000Z',
      '2025-01-31T10:00:00.000Z',
      '2026-01-31T10:00:00.000Z',
    ])
  })
})
