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

function MapQr({ qr, url, size = 64, label }) {
  if (!qr) return null;
  return <Link src={url} aria-label={label}>
    <Svg width={size} height={size} viewBox={`0 0 ${qr.size} ${qr.size}`} style={{ backgroundColor: '#FFFFFF' }}>
      <Rect width={qr.size} height={qr.size} fill="#FFFFFF"/>
      <Path d={qr.path} fill="#161616"/>
    </Svg>
  </Link>;
}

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
        <Link src="tel:112" style={{ ...styles.link, fontSize: 8 }}>Emergency 112</Link>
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
        <MapQr qr={assets.qr} url={assets.url} size={60} label="Open fort in MahaFort Sentinel" />
        <Text style={{ ...styles.muted, fontSize: 7, textAlign: 'center', marginTop: 3 }}>{assets.local ? 'Local preview link' : 'Open Sentinel online'}</Text>
      </View>}
    </View>;
  }

  function GuideRows({ title, rows, compact = false }) {
    if (!rows.length) return null;
    const row = ({ label, note }, index) => <View key={index} wrap={false} style={{ ...styles.rule, paddingVertical: 4, ...(compact ? { flex: 1 } : {}) }}>
      {label && <Copy style={{ fontWeight: 700 }}>{label}</Copy>}
      {note && <Copy style={styles.muted}>{note}</Copy>}
    </View>;
    const groups = compact ? Array.from({ length: Math.ceil(rows.length / 2) }, (_, i) => rows.slice(i * 2, i * 2 + 2))
      : rows.map(value => [value]);
    const renderGroup = (values, index) => <View key={index} wrap={false} style={compact ? styles.row : undefined}>{values.map(row)}</View>;
    return <View style={styles.card}>
      <View wrap={false}>
        <Text style={styles.heading}>{title}</Text>
        {renderGroup(groups[0], 0)}
      </View>
      {groups.slice(1).map((values, index) => renderGroup(values, index + 1))}
    </View>;
  }

  function Directions({ fort }) {
    const { access, transit, nearestCity } = fort.guide;
    return <>
      <View wrap={false} style={{ ...styles.card, backgroundColor: theme.soft, borderLeftWidth: 3, borderLeftColor: theme.gold }}>
        <Text style={styles.heading}>Getting there</Text>
        <View style={{ ...styles.row, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Copy style={styles.label}>{access.type.toUpperCase()}</Copy>
            <Copy style={{ fontSize: 14, fontWeight: 700 }}>{access.label}</Copy>
            {access.coords && <Copy style={styles.muted}>{'Coordinates ' + access.coords}</Copy>}
            {nearestCity && <Copy style={styles.muted}>{'Nearby city ' + nearestCity}</Copy>}
            <Link src={access.url} style={{ ...styles.link, marginTop: 5, fontWeight: 700 }}>
              {access.roadTarget ? 'Get directions in Google Maps' : 'Find the fort in Google Maps'}
            </Link>
          </View>
          <View style={{ alignItems: 'center', width: 78 }}>
            <MapQr qr={assets.directionsQr?.[fort.id]} url={access.url} label="Open the fort approach in Google Maps" />
            <Text style={{ ...styles.muted, fontSize: 7, marginTop: 3 }}>Scan for Maps</Text>
          </View>
        </View>
        <Copy style={{ ...styles.muted, marginTop: 7 }}>{access.boat || (access.roadTarget
          ? 'Check the mapped approach and last vehicle stop before departing. Continue using the recorded route notes.'
          : 'Fort location reference. Confirm the entrance and road access locally.')}</Copy>
        <Text style={{ ...styles.muted, marginTop: 3 }}>Maps links require a connection. The written guide is available offline.</Text>
      </View>
      <GuideRows title="Transport and approach" rows={transit} />
    </>;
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
      <Text style={styles.heading}>Sentinel risk assessment{snapshot.dayNumber ? ' / Day ' + snapshot.dayNumber : ''}</Text>
      <View style={{ ...styles.row, alignItems: 'center', marginBottom: 9 }}>
        <RiskGauge score={result.score} theme={theme} color={accent}/>
        <View style={{ flex: 1 }}>
          {snapshot.simulated && <Text style={styles.label}>REHEARSAL / SIMULATED DATA</Text>}
          <Copy style={{ color: accent, fontWeight: 700, fontSize: 14 }}>{result.status}</Copy>
          <Copy style={styles.muted}>{[snapshot.plan.date || 'Date unavailable', snapshot.plan.time ? snapshot.plan.time + ' IST' : 'Start time unavailable', result.confidence].join(' / ')}</Copy>
          <Text style={styles.muted}>Higher scores mean greater estimated risk.</Text>
        </View>
      </View>
      <Copy style={{ ...styles.muted, marginBottom: 6 }}>{[
        snapshot.routeName,
        snapshot.plan.hours ? snapshot.plan.hours + ' h including return' : 'Round-trip duration unavailable',
        snapshot.plan.experience || 'Experience unspecified',
      ].filter(Boolean).join(' / ')}</Copy>
      {(result.factors || []).map(factor => <View key={factor.name} style={{ marginBottom: 7 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
          <Text>{factor.name}</Text><Text>{factor.value == null ? 'Unavailable' : factor.value + '/100'}</Text>
        </View>
        {factor.value != null && <View style={{ backgroundColor: theme.border, height: 4, borderRadius: 2 }}><View style={{ width: factor.value + '%', height: 4, borderRadius: 2, backgroundColor: theme.gold }} /></View>}
      </View>)}
      {!!result.gaps?.length && <Copy style={styles.muted}>{'Missing: ' + result.gaps.join(', ')}</Copy>}
      {!!snapshot.departureForecast && <Copy style={styles.muted}>{snapshot.departureForecast}</Copy>}
      {!!snapshot.windowNote && <Copy style={styles.muted}>{snapshot.windowNote}</Copy>}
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
          <Copy style={styles.muted}>{[
            data.forts.length > 1 ? 'First stop: ' + cover.name : cover.district,
            data.forts.length === 1 && cover.altitude, data.forts.length === 1 && cover.difficulty,
            data.preparedFor && 'Prepared for ' + data.preparedFor,
          ].filter(Boolean).join(' · ')}</Copy>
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
        <Copy style={{ marginTop: 8 }}>{`Recorded hours: ${fort.hours || 'Check locally'} · Entry: ${fort.entry}`}</Copy>
        {fort.guide.bestTime && <Copy style={styles.muted}>{'Catalogue visiting season: ' + fort.guide.bestTime}</Copy>}
      </View>
      <Directions fort={fort} />
      <View wrap={false} style={styles.card}>
        <Text style={styles.heading}>{fort.route || 'Route reference'}</Text>
        <Copy style={{ marginBottom: 4 }}>{[fort.distance, fort.duration, fort.elevationGain].filter(Boolean).join(' · ')}</Copy>
        {(fort.guide.access.namedStop || fort.village) && <Copy style={styles.muted}>{[fort.guide.access.namedStop && 'Approach: ' + fort.guide.access.namedStop, fort.village && baseLabel(fort)].filter(Boolean).join(' · ')}</Copy>}
        {!!fort.guide.routeNote && <Copy style={{ marginTop: 6 }}>{fort.guide.routeNote}</Copy>}
        {!!fort.guide.routeFacilities.length && <Copy style={{ ...styles.muted, marginTop: 5 }}>{'Recorded along the route: ' + fort.guide.routeFacilities.join(' / ')}</Copy>}
        {(fort.elevation || fort.geometry) && <RouteGraphic fort={fort} theme={theme}/>}
      </View>
      <GuideRows title="Other recorded routes" rows={fort.guide.alternatives} compact />
      <GuideRows title="Facilities and supplies" compact rows={[
        ...fort.guide.facilities,
        ...(fort.guide.essentials.length ? [{ label: 'Fort-specific preparation', note: fort.guide.essentials.join(' / ') }] : []),
        ...(fort.guide.food.length ? [{ label: 'Local food noted in the guide', note: fort.guide.food.join(' / ') }] : []),
      ]} />
      <GuideRows title="Catalogue safety notes" rows={fort.guide.safety} />
      {options.sentinel && fort.exportReports?.length ? fort.exportReports.map((snapshot, index) =>
        <React.Fragment key={index}>
          <Assessment snapshot={snapshot} />
          {snapshot.result.advisories.map((entry, entryIndex) => <View key={entryIndex} style={styles.card} wrap={false}>
            <Copy style={styles.label}>{entry.level + (entry.affectedSection ? ' / ' + entry.affectedSection : '')}</Copy>
            <Copy>{String(entry.description || '')}</Copy>
            <Copy style={styles.muted}>{[entry.source, entry.observedAt && 'Observed ' + timestamp(entry.observedAt), entry.reviewedAt && 'Reviewed ' + timestamp(entry.reviewedAt)].filter(Boolean).join(' / ')}</Copy>
          </View>)}
        </React.Fragment>) : <View wrap={false} style={styles.card}>
        <Text style={styles.heading}>Conditions and access</Text>
        <Text style={styles.muted}>Confirm opening hours, transport, facilities, trail access and weather before travelling. Printed information is a catalogue snapshot.</Text>
      </View>}
      {options.bahirji && fort.exportReports?.filter(snapshot => snapshot.exportBrief).map((snapshot, index) => <View key={index} style={styles.card}>
        <Text minPresenceAhead={24} style={styles.heading}>Bahirji route brief / Day {snapshot.dayNumber}</Text>
        <Text style={{ ...styles.muted, marginBottom: 5 }}>Generated from the itinerary, catalogue and Sentinel findings.</Text>
        {snapshot.exportBrief.split('\n').map((line, lineIndex) => <Copy key={lineIndex} style={{ fontSize: 9, marginBottom: 4 }}>{line}</Copy>)}
      </View>)}
      <GuideRows title="History and landmarks" rows={[
        ...(fort.history ? [{ note: fort.history }] : []),
        ...fort.guide.landmarks,
      ]} />
    </Frame>)}
    <Frame section="ITINERARY & FIELD CHECKLIST">
      <Text style={styles.title}>Expedition plan</Text>
      {data.days.map(day => <View key={day.number} style={{ ...styles.card, borderLeftWidth: 2, borderLeftColor: theme.gold }}>
        <Text minPresenceAhead={35} style={styles.heading}>{`Day ${day.number}${day.date ? ' / ' + day.date : ''}`}</Text>
        <Text wrap={false} style={styles.label}>{day.start ? `START ${day.start} IST` : 'DEPARTURE TIME UNSET'}</Text>
        {day.forts.map((fort, i) => <View wrap={false} key={i} style={{ marginTop: 4 }}>
          <Copy style={{ fontWeight: 700 }}>{fort.name}</Copy>
          <Copy style={styles.muted}>{[fort.route, fort.trailhead, fort.distance, fort.duration].filter(Boolean).join(' · ')}</Copy>
          <Link src={fort.guide.access.url} style={{ ...styles.link, fontSize: 9 }}>Map for this stop</Link>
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
    </Frame>
  </Document>;
}
