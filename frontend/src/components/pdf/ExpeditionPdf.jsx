import React from 'react';
import { Document, Page, View, Text, Image, Link, Svg, Path, Rect } from '@react-pdf/renderer';
import { themes } from './pdfThemes';
import { BudgetShare, budgetColors, Contour, Copy, Crest, RiskGauge, RouteGraphic, serif } from './PdfPrimitives';
import { money } from '../../utils/expedition/buildExpeditionPayload';

const seasonNames = { winter: 'Winter', monsoon: 'Monsoon', summer: 'Summer' };
const timestamp = value => value && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST'
  : '';
const links = { weather: 'https://open-meteo.com/', alerts: 'https://sachet.ndma.gov.in/' };

export default function ExpeditionPdf({ data, options, assets }) {
  const theme = themes[options.theme] || themes.obsidian;
  const styles = {
    page: { paddingTop: 62, paddingHorizontal: 28, paddingBottom: 47, backgroundColor: theme.canvas, color: theme.ink, fontFamily: 'Expedition Sans', fontSize: 10, lineHeight: 1.42 },
    heading: { fontFamily: serif, fontSize: 17, marginBottom: 8 },
    title: { fontFamily: serif, fontSize: 30, lineHeight: 1.12, marginBottom: 6 },
    label: { color: theme.gold, fontSize: 8, letterSpacing: 1.25, fontWeight: 700, marginBottom: 5 },
    muted: { color: theme.muted, fontSize: 9 },
    card: { backgroundColor: theme.card, borderRadius: 8, borderWidth: 0.7, borderColor: theme.border, padding: 12, marginBottom: 10 },
    row: { flexDirection: 'row', gap: 8 },
    link: { color: theme.gold, textDecoration: 'underline' },
    emergency: { borderLeftWidth: 3, borderLeftColor: theme.red, backgroundColor: theme.soft },
    rule: { borderBottomWidth: 0.65, borderBottomColor: theme.border },
  };
  const cover = data.forts[0];
  const coverDistance = data.forts.length === 1 ? cover.distance : data.forts.length + ' forts';
  const routeNames = day => day.forts.map(fort => fort.route ? fort.name + ' / ' + fort.route : fort.name).join(' · ');
  const baseLabel = fort => fort.village ? 'Base village: ' + fort.village : 'Confirm the base village locally.';

  function Frame({ section, children }) {
    return <Page size="A4" style={styles.page}>
      <View fixed style={{ position: 'absolute', left: 28, right: 28, top: 27, paddingBottom: 8, ...styles.rule, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <Crest color={theme.gold} />
        <Text style={{ flex: 1, color: theme.gold, fontSize: 8, fontWeight: 700 }}>MAHAFORT GUIDE / {section}</Text>
        <Text style={styles.muted}>{data.code} / {data.date || data.generatedAt.slice(0, 10)}</Text>
      </View>
      {children}
      <View fixed style={{ position: 'absolute', left: 28, right: 28, top: 803, paddingTop: 7, borderTopWidth: 0.65, borderTopColor: theme.border, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.muted}>MahaFort Guide / Expedition dossier</Text>
        <Text style={styles.muted} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </Page>;
  }

  function Emergency({ qr = false }) {
    return <View wrap={false} style={{ ...styles.card, ...styles.emergency, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <View style={{ flex: 1 }}>
        <Text style={{ ...styles.label, color: theme.red }}>EMERGENCY / INDIA</Text>
        <Link src="tel:112" style={{ ...styles.link, fontSize: 15, fontWeight: 700, marginBottom: 5, lineHeight: 1.25 }}>112 • National emergency response</Link>
        <Copy style={styles.muted}>{baseLabel(cover)}</Copy>
        <Text style={styles.muted}>{qr ? 'The emergency number is readable offline. Calling needs phone service.' : 'Confirm official access and current conditions. Allow daylight for the return. Carry out all waste.'}</Text>
      </View>
      {qr && assets.qr && <View style={{ width: 120, alignItems: 'center' }}>
        <Link src={assets.url} aria-label="Open fort in MahaFort Sentinel">
          <Svg width={60} height={60} viewBox={`0 0 ${assets.qr.size} ${assets.qr.size}`} style={{ backgroundColor: '#FFFFFF' }}>
            <Rect width={assets.qr.size} height={assets.qr.size} fill="#FFFFFF"/>
            <Path d={assets.qr.path} fill="#161616"/>
          </Svg>
        </Link>
        <Text style={{ ...styles.muted, fontSize: 7, textAlign: 'center', marginTop: 3 }}>{assets.local ? 'Local preview link' : 'Open Sentinel online'}</Text>
      </View>}
    </View>;
  }

  function Assessment({ snapshot }) {
    const result = snapshot.result;
    const accent = result.restriction || result.score > 60 ? theme.red : result.score != null && result.score <= 30 ? theme.green : theme.gold;
    const sources = [
      timestamp(result.forecastAt) && (snapshot.simulated ? 'Rehearsal weather ' : 'Open-Meteo fetched ') + timestamp(result.forecastAt),
      timestamp(snapshot.advisoryAt) && 'Community advisories checked ' + timestamp(snapshot.advisoryAt),
      timestamp(snapshot.officialCheckedAt) && 'SACHET checked ' + timestamp(snapshot.officialCheckedAt),
    ].filter(Boolean).join(' / ');
    return <View wrap={false} style={styles.card}>
      <Text style={styles.heading}>Sentinel risk assessment</Text>
      <View style={{ ...styles.row, alignItems: 'center', marginBottom: 9 }}>
        <RiskGauge score={result.score} theme={theme} color={accent}/>
        <View style={{ flex: 1 }}>
          {snapshot.simulated && <Text style={styles.label}>REHEARSAL / SIMULATED DATA</Text>}
          <Copy style={{ color: accent, fontWeight: 700, fontSize: 14 }}>{result.status}</Copy>
          <Copy style={styles.muted}>{`${snapshot.plan.date || 'Date unavailable'} / ${snapshot.plan.time || 'Time unavailable'} IST · ${result.confidence}`}</Copy>
          <Text style={styles.muted}>Higher scores mean greater estimated risk.</Text>
        </View>
      </View>
      {(result.factors || []).map(factor => <View key={factor.name} style={{ marginBottom: 7 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
          <Text>{factor.name}</Text><Text>{factor.value == null ? 'Unavailable' : factor.value + '/100'}</Text>
        </View>
        {factor.value != null && <View style={{ backgroundColor: theme.border, height: 4, borderRadius: 2 }}><View style={{ width: factor.value + '%', height: 4, borderRadius: 2, backgroundColor: theme.gold }} /></View>}
      </View>)}
      {!!result.gaps?.length && <Copy style={styles.muted}>{'Missing: ' + result.gaps.join(', ')}</Copy>}
      {!!sources && <Copy style={{ ...styles.muted, marginTop: 5 }}>{sources}</Copy>}
      <Text style={{ fontSize: 8, marginTop: 5 }}><Link src={links.weather} style={styles.link}>Open-Meteo</Link><Text>  /  </Text><Link src={links.alerts} style={styles.link}>Official SACHET portal</Link></Text>
    </View>;
  }

  return <Document title={data.title + ' | Expedition dossier'} author="MahaFort Guide" language="en-IN">
    <Frame section="EXPEDITION DOSSIER">
      <View wrap={false} style={{ ...styles.card, padding: 0, overflow: 'hidden' }}>
        {assets.hero ? <Image src={assets.hero} style={{ width: '100%', height: 215, objectFit: 'cover' }} /> : <Contour theme={theme}/>}
        <View style={{ padding: 16, backgroundColor: theme.soft }}>
          <Text style={styles.label}>{assets.hero ? 'FIELD DOSSIER / CATALOGUE ILLUSTRATION' : 'FIELD DOSSIER'}</Text>
          <Copy style={styles.title}>{data.title}</Copy>
          <Copy style={styles.muted}>{[cover.district, cover.altitude, cover.difficulty, data.preparedFor && 'Prepared for ' + data.preparedFor].filter(Boolean).join(' · ')}</Copy>
        </View>
      </View>
      <View wrap={false} style={{ ...styles.row, marginBottom: 10 }}>
        {[
          ['SEASON', seasonNames[data.season] || data.season, 'Planning season'],
          ['GROUP', String(data.group), data.group === 1 ? 'Trekker' : 'Trekkers'],
          ['ROUTE / DAYS', coverDistance, data.days.length + (data.days.length === 1 ? ' day' : ' days') + ' planned'],
          ['BUDGET ESTIMATE', options.budget ? money(data.budget.total) : 'Omitted', options.budget ? money(data.budget.perPerson) + ' per person' : 'Optional section'],
        ].map(([label, value, detail]) => <View key={label} style={{ ...styles.card, flex: 1, padding: 9, marginBottom: 0 }}>
          <Text style={{ ...styles.label, letterSpacing: .65 }}>{label}</Text>
          <Copy style={{ fontWeight: 700, fontSize: 13 }}>{value}</Copy>
          <Text style={styles.muted}>{detail}</Text>
        </View>)}
      </View>
      <View wrap={false} style={styles.card}>
        <Text style={styles.heading}>Route snapshot</Text>
        {data.days.slice(0, 3).map(day => <Copy key={day.number} style={{ marginBottom: 4 }}>{`Day ${day.number} · ${day.start || 'Start not set'} · ${routeNames(day).slice(0, 160)}`}</Copy>)}
        {data.days.length > 3 && <Text style={styles.muted}>See the itinerary for remaining days.</Text>}
      </View>
      <Emergency qr />
      <Text style={styles.muted}>Prepared {timestamp(data.generatedAt)}. This dossier is a reference snapshot.</Text>
    </Frame>
    {data.forts.map((fort, i) => <Frame key={fort.id} section="FORT INTELLIGENCE">
      <View wrap={false} style={styles.card}>
        <Text style={styles.label}>{'FORT ' + String(i + 1).padStart(2, '0') + ' / ' + data.forts.length}</Text>
        <Copy style={styles.title}>{fort.name}</Copy>
        <Copy style={styles.muted}>{[fort.district, fort.altitude, fort.difficulty, fort.rating && 'Catalogue rating ' + fort.rating + '/5'].filter(Boolean).join(' · ')}</Copy>
        <Copy style={{ marginTop: 8 }}>{`Visiting hours: ${fort.hours || 'Check locally'} · Entry: ${fort.entry}`}</Copy>
        {fort.history && <Copy style={{ marginTop: 8 }}>{fort.history}</Copy>}
      </View>
      <View wrap={false} style={options.bahirji && fort.brief ? styles.row : undefined}>
      <View style={{ ...styles.card, flex: 1 }}>
        <Text style={styles.heading}>{fort.route || 'Route reference'}</Text>
        <Copy style={{ marginBottom: 4 }}>{[fort.distance, fort.duration, fort.elevationGain].filter(Boolean).join(' · ')}</Copy>
        <Copy style={styles.muted}>{[fort.trailhead && 'Trailhead: ' + fort.trailhead, baseLabel(fort)].filter(Boolean).join(' · ')}</Copy>
        {(fort.elevation || fort.geometry) && <RouteGraphic fort={fort} theme={theme}/>}
        {!fort.elevation && !fort.geometry && <Text style={{ ...styles.muted, marginTop: 5 }}>Measured elevation and verified route geometry are unavailable.</Text>}
      </View>
      {options.bahirji && fort.brief && <View style={{ ...styles.card, flex: 1 }}>
        <Text style={styles.heading}>Bahirji route brief</Text>
        <Text style={{ ...styles.muted, marginBottom: 5 }}>Explanation of the attached Sentinel snapshot.</Text>
        {fort.brief.split('\n').map((line, index) => <Copy key={index} style={{ fontSize: 9, marginBottom: 4 }}>{line}</Copy>)}
      </View>}
      </View>
      {options.sentinel && fort.assessment ? <Assessment snapshot={fort.assessment}/> : <View wrap={false} style={styles.card}>
        <Text style={styles.heading}>Conditions and access</Text>
        <Text style={styles.muted}>{fort.assessment ? 'The assessment was omitted for this export.' : 'No Sentinel assessment was attached to this fort.'} Check current official access, weather and advisories before travel.</Text>
      </View>}
      {options.sentinel && fort.assessment?.result.advisories?.map((entry, index) => <View key={index} style={styles.card}>
        <Copy style={styles.label}>{entry.level + (entry.source ? ' / ' + entry.source : '')}</Copy>
        <Copy>{String(entry.description || '')}</Copy>
      </View>)}
    </Frame>)}
    <Frame section="ITINERARY & FIELD CHECKLIST">
      <Text style={styles.title}>Expedition plan</Text>
      {data.days.map(day => <View key={day.number} style={{ ...styles.card, borderLeftWidth: 2, borderLeftColor: theme.gold }}>
        <Text minPresenceAhead={35} style={styles.heading}>{`Day ${day.number}${day.date ? ' / ' + day.date : ''}`}</Text>
        <Text wrap={false} style={styles.label}>{day.start ? `START ${day.start} IST` : 'DEPARTURE TIME UNSET'}</Text>
        {day.forts.map((fort, i) => <View wrap={false} key={i} style={{ marginTop: 4 }}>
          <Copy style={{ fontWeight: 700 }}>{fort.name}</Copy>
          <Copy style={styles.muted}>{[fort.route, fort.trailhead, fort.distance, fort.duration].filter(Boolean).join(' · ')}</Copy>
        </View>)}
        {day.sunset && <Text style={{ ...styles.muted, marginTop: 7 }}>{day.simulatedSunset ? 'Simulated sunset' : 'Forecast sunset'} {day.sunset} IST. Allow time to return before dark.</Text>}
        {day.notes && <Copy style={{ ...styles.muted, marginTop: 6 }}>{day.notes}</Copy>}
      </View>)}
      {options.budget && <View style={styles.card}>
        <Text minPresenceAhead={40} style={styles.heading}>Estimated budget</Text>
        {[
          ['Item', 'Per person', 'Days', 'Group total'],
          ...data.budget.lines.map(line => [line.label, money(line.perPerson), line.days, money(line.total)]),
        ].map(([label, rate, days, total], i) => <View wrap={false} key={i} style={{ ...styles.rule, flexDirection: 'row', paddingVertical: 3, gap: 6, fontSize: 9 }}>
          <Copy style={{ flex: 1, fontWeight: i ? 400 : 700, color: i ? theme.ink : theme.gold }}>{label}</Copy>
          <Text style={{ width: 72, textAlign: 'right' }}>{rate}</Text>
          <Text style={{ width: 36, textAlign: 'right' }}>{days}</Text>
          <Text style={{ width: 83, textAlign: 'right' }}>{total}</Text>
        </View>)}
        <View wrap={false} style={{ marginTop: 8 }}>
          <Text>Per-person subtotal: {money(data.budget.perPerson)}</Text>
          <Text style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>{money(data.budget.perPerson)} × {data.group} = {money(data.budget.total)} group total</Text>
          <BudgetShare lines={data.budget.lines} total={data.budget.total}/>
          <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap', marginTop: 4 }}>{[...new Set(data.budget.lines.map(line => line.id))].map(id => {
            return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><View style={{ height: 6, width: 6, backgroundColor: budgetColors[id] }}/><Text style={{ ...styles.muted, fontSize: 7 }}>{id}</Text></View>;
          })}</View>
          <Copy style={styles.muted}>{'Each row is per person × days charged × group size. Estimates only.' + (data.budget.unknownFees.length ? ' Unconfirmed entry fees excluded: ' + data.budget.unknownFees.join(', ').slice(0, 180) + '.' : '')}</Copy>
        </View>
      </View>}
      {options.checklist && <View wrap={false} style={styles.card}>
        <Text style={styles.heading}>Packing checklist</Text>
        <View style={styles.row}>
          {[data.checklist.slice(0, Math.ceil(data.checklist.length / 2)), data.checklist.slice(Math.ceil(data.checklist.length / 2))].map((rows, index) =>
            <View key={index} style={{ flex: 1 }}>
              {rows.map((item, i) => <React.Fragment key={item.label}>
                {(i === 0 || rows[i - 1].category !== item.category) && <Text style={{ ...styles.label, marginTop: 2, marginBottom: 2 }}>{item.category}</Text>}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                  <View style={{ width: 7, height: 7, borderWidth: 0.7, borderColor: theme.muted, backgroundColor: item.packed ? theme.gold : undefined }}/>
                  <Copy style={{ flex: 1, fontSize: 8 }}>{item.label}</Copy>
                  {item.isMissingFromSentinel && <Text style={{ fontSize: 6, color: theme.gold, backgroundColor: theme.soft, padding: 2 }}>REQUIRED</Text>}
                </View>
              </React.Fragment>)}
            </View>
          )}
        </View>
      </View>}
      <Emergency/>
    </Frame>
  </Document>;
}
