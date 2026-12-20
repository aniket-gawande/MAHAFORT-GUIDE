import React from 'react';
import { Svg, Path, Rect, Circle, Text, View } from '@react-pdf/renderer';

export const serif = 'Expedition Serif';
export function Copy({ children, ...props }) {
  if (typeof children !== 'string') return <Text {...props}>{children}</Text>;
  const parts = children.replace(/\p{Extended_Pictographic}|\p{Regional_Indicator}|[\uFE0E\uFE0F\u20E3]/gu, '').split(/([\u0900-\u097F]+(?:[\u200c\u200d][\u0900-\u097f]+)*)/g);
  return <Text {...props}>{parts.map((part, i) => i % 2
    ? <Text key={i} style={{ fontFamily: 'Expedition Marathi', fontWeight: 400 }}>{part}</Text> : part)}</Text>;
}

export function Crest({ color }) {
  return <Svg width={18} height={18} viewBox="0 0 20 20">
    <Circle cx={10} cy={10} r={9} fill="none" stroke={color} strokeWidth={1} />
    <Path d="M5 14V7h2v2h2V7h2v2h2V7h2v7H5Z" fill="none" stroke={color} strokeWidth={1.1}/>
    <Path d="M9 14v-3h2v3" stroke={color} strokeWidth={1} fill="none" />
  </Svg>;
}

export function Contour({ theme }) {
  return <Svg width="100%" height={216} viewBox="0 0 540 216" preserveAspectRatio="xMidYMid slice">
    <Rect width={540} height={216} fill={theme.soft}/>
    {Array.from({ length: 17 }, (_, i) => <Path key={i}
      d={`M -10 ${20 + 13*i} C 120 ${165 + 8*i}, 170 ${-115 + 11*i}, 290 ${35 + 13*i} S 440 ${140 + 6*i}, 550 ${-35 + 12*i}`}
      fill="none" stroke={i % 4 === 0 ? theme.gold : theme.border} strokeWidth={i % 4 === 0 ? 0.85 : 0.55}/>)}
    <Path d="M42 174 133 77 160 110 206 62 283 174Z" fill={theme.soft} stroke={theme.gold} strokeWidth={1.35}/>
    <Path d="M111 174 152 132 178 144 206 112 252 174Z" fill="none" stroke={theme.gold} strokeWidth={0.7}/>
  </Svg>;
}

export function RiskGauge({ score, color, theme }) {
  const circumference = 2 * Math.PI * 34;
  return <View style={{ width: 80, height: 80, position: 'relative', justifyContent: 'center', alignItems: 'center' }}>
    <Svg width={80} height={80} style={{ position: 'absolute', top: 0, left: 0 }}>
      <Circle cx={40} cy={40} r={34} strokeWidth={5} stroke={theme.border} fill="none"/>
      {Number.isFinite(score) && score > 0 && <Circle cx={40} cy={40} r={34} transform="rotate(-90 40 40)" strokeWidth={5}
        stroke={color} strokeLinecap="round" strokeDasharray={`${circumference * score / 100},${circumference}`} fill="none"/>}
    </Svg>
    <View style={{ height: 29 }}><Text style={{ fontFamily: serif, fontSize: 24, color }}>{score ?? '—'}</Text></View>
    <Text style={{ fontSize: 7, color: theme.muted }}>{score == null ? 'Unavailable' : '/ 100 risk'}</Text>
  </View>;
}

function seriesPath(points, width, height) {
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
  const loX = Math.min(...xs), loY = Math.min(...ys);
  const spanX = Math.max(...xs) - loX || 1, spanY = Math.max(...ys) - loY || 1;
  return points.map(([x, y], i) => `${i ? 'L' : 'M'} ${6 + (x-loX)*width/spanX} ${height + 6 - (y-loY)*height/spanY}`).join(' ');
}

export function RouteGraphic({ fort, theme }) {
  if (fort.elevation) {
    const series = fort.elevation.map(p => [p.distanceKm, p.elevationM]);
    const line = seriesPath(series, 222, 82);
    return <View><Svg width="100%" height={103} viewBox="0 0 234 103">
      <Path d={line + ' L228 95 L6 95 Z'} fill={theme.soft} />
      <Path d={line} fill="none" stroke={theme.gold} strokeWidth={2}/>
    </Svg><Text style={{ color: theme.muted, fontSize: 8 }}>{series[0][1]} m start / {series.at(-1)[1]} m end · recorded samples</Text></View>;
  }
  if (!fort.geometry) return null;
  const source = fort.geometry.lines;
  const line = seriesPath(source.flat(), 222, 82).split(/(?=L |M )/).map(s => s.trim());
  let start = 0;
  return <View><Svg width="100%" height={103} viewBox="0 0 234 103">
    <Rect width={234} height={103} fill={theme.soft}/>
    {source.map((points, i) => {
      const path = line.slice(start, start + points.length).join(' ').replace(/^L/, 'M');
      start += points.length;
      return <Path key={i} d={path} fill="none" stroke={theme.gold} strokeWidth={2}/>;
    })}
  </Svg><Copy style={{ color: theme.muted, fontSize: 8 }}>{'Route schematic · ' + fort.geometry.source}</Copy></View>;
}

export const budgetColors = { transport: '#D99242', food: '#E5B764', guide: '#659389', reserve: '#7A8799', entry: '#BD765E' };
export function BudgetShare({ lines, total }) {
  if (!total) return null;
  let x = 0;
  return <Svg width="100%" height={10} viewBox="0 0 500 10" preserveAspectRatio="none">
    {lines.map((line, i) => {
      const width = line.total * 500 / total;
      const segment = <Rect key={i} x={x} y={0} width={width} height={10} fill={budgetColors[line.id]} />;
      x += width;
      return segment;
    })}
  </Svg>;
}
