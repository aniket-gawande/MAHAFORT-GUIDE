import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import toast from 'react-hot-toast';
import {
  FaPlay,
  FaPause,
  FaChevronLeft,
  FaChevronRight,
  FaVolumeUp,
  FaDirections,
  FaExternalLinkAlt,
  FaMapMarkerAlt,
  FaComments,
  FaShareAlt,
  FaExpandArrowsAlt,
  FaBookOpen,
  FaCompass,
  FaLayerGroup,
} from 'react-icons/fa';
import Navbar from '../components/Navbar';
import DirectionsModal from '../components/DirectionsModal';
import TranslationStatusBanner from '../components/TranslationStatusBanner';
import useTranslatedContent from '../hooks/useTranslatedContent';
import {
  ALL_CAMPAIGNS,
  ATLAS_FORTS,
  CAMPAIGN_CHAPTERS,
  buildCurvedArc,
  getChapterStops,
  getLocalizedStop,
  getTransitionMeta,
} from '../data/swarajyaCampaign';
import { getLangMeta, normalizeLang } from '../i18n';
import './SwarajyaMap.css';

const AUTO_PLAY_MS = 8200;
const CURVATURES = [0.2, -0.2, 0.14, -0.22];
const ARC_SEGMENTS = 110;

const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

const sampleArcPoints = (points, progress) => {
  if (!points.length) return [];
  if (progress <= 0) return [points[0]];
  if (progress >= 1) return points;

  const exact = progress * (points.length - 1);
  const whole = Math.floor(exact);
  const frac = exact - whole;
  const sliced = points.slice(0, whole + 1);

  if (whole < points.length - 1 && frac > 0) {
    const [lat1, lng1] = points[whole];
    const [lat2, lng2] = points[whole + 1];
    sliced.push([lat1 + (lat2 - lat1) * frac, lng1 + (lng2 - lng1) * frac]);
  }
  return sliced;
};

const createTravelerIcon = (variant = 'saffron', tagText = '') => {
  const wrap = document.createElement('div');
  wrap.className = `sm-traveler ${variant === 'cyan' ? 'sm-traveler-cyan' : ''}`;
  const halo = document.createElement('div');
  halo.className = 'sm-traveler-halo';
  const core = document.createElement('div');
  core.className = 'sm-traveler-core';
  wrap.appendChild(halo);
  wrap.appendChild(core);
  if (tagText) {
    const tag = document.createElement('div');
    tag.className = 'sm-traveler-tag';
    tag.textContent = tagText;
    wrap.appendChild(tag);
  }
  return L.divIcon({
    html: wrap,
    className: 'sm-pin-wrap',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
};

const computeOffsetCenter = (map, targetLatLng, zoom, { padLeft, padRight, padTop, padBottom }) => {
  const projected = map.project(targetLatLng, zoom);
  const shiftX = (padRight - padLeft) / 2;
  const shiftY = (padBottom - padTop) / 2;
  return map.unproject([projected.x + shiftX, projected.y + shiftY], zoom);
};

const createBeaconIcon = (stop, state, showTag) => {
  const wrap = document.createElement('div');
  wrap.className = `sm-pin ${state === 'active' ? 'sm-pin-active' : state === 'visited' ? 'sm-pin-visited' : ''}`;

  if (state === 'active') {
    const ring1 = document.createElement('div');
    ring1.className = 'sm-pin-ring';
    const ring2 = document.createElement('div');
    ring2.className = 'sm-pin-ring sm-pin-ring-2';
    wrap.appendChild(ring1);
    wrap.appendChild(ring2);
  }

  const dot = document.createElement('div');
  dot.className = 'sm-pin-dot';
  wrap.appendChild(dot);

  if (showTag) {
    const tag = document.createElement('div');
    tag.className = 'sm-pin-tag';
    tag.textContent = `${stop.year} · ${stop.fortName.replace(' Fort', '')}`;
    wrap.appendChild(tag);
  }

  return L.divIcon({
    html: wrap,
    className: 'sm-pin-wrap',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
};

const createAtlasIcon = (isSelected) => {
  const dot = document.createElement('div');
  dot.className = `sm-atlas-dot ${isSelected ? 'active' : ''}`;
  return L.divIcon({
    html: dot,
    className: 'sm-pin-wrap',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
};

const createOriginIcon = () => {
  const dot = document.createElement('div');
  dot.className = 'sm-origin-pin';
  return L.divIcon({
    html: dot,
    className: 'sm-pin-wrap',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
};

const buildTooltipNode = (stop, subtitle) => {
  const box = document.createElement('div');
  const title = document.createElement('div');
  title.textContent = `${stop.year} · ${stop.fortName}`;
  title.style.fontWeight = '800';
  title.style.color = stop.isAtlas ? '#a7f3d0' : '#ffd27d';
  const sub = document.createElement('div');
  sub.textContent = subtitle || stop.title;
  sub.style.color = '#e5ddd3';
  sub.style.fontSize = '11px';
  sub.style.marginTop = '1px';
  box.appendChild(title);
  box.appendChild(sub);
  return box;
};

const validChapterId = (raw) =>
  CAMPAIGN_CHAPTERS.some((ch) => ch.id === raw) ? raw : 'all';

const CHAPTER_LABEL_KEYS = {
  all: 'swarajya.chapterAll',
  core: 'swarajya.chapterCore',
  rise: 'swarajya.chapterRise',
  sieges: 'swarajya.chapterSieges',
  peshwa: 'swarajya.chapterPeshwa',
};

const SwarajyaMap = () => {
  const { t, i18n } = useTranslation();
  const langCode = normalizeLang(i18n.resolvedLanguage || i18n.language);
  const langMeta = getLangMeta(langCode);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialChapter = useMemo(() => {
    const rawChapter = searchParams.get('chapter');
    if (rawChapter) return validChapterId(rawChapter);
    const stopParam = searchParams.get('stop');
    if (stopParam && ALL_CAMPAIGNS.some((s) => s.id === stopParam)) return 'all';
    return 'all';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initialStops = useMemo(() => getChapterStops(initialChapter), [initialChapter]);
  const initialStopParam = searchParams.get('stop');
  const initialIdx = Math.max(
    0,
    initialStops.findIndex((s) => s.id === initialStopParam)
  );

  const [chapterId, setChapterId] = useState(initialChapter);
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const [selectedAtlasId, setSelectedAtlasId] = useState(null);
  const [showAtlas, setShowAtlas] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [playCycleKey, setPlayCycleKey] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [showDirections, setShowDirections] = useState(false);
  const [cardCollapsed, setCardCollapsed] = useState(false);
  const [overviewMode, setOverviewMode] = useState(false);
  const [transitLabel, setTransitLabel] = useState('');
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 960
  );

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayRef = useRef(null);
  const atlasLayerRef = useRef(null);
  const prevIdxRef = useRef(initialIdx);
  const prevChapterRef = useRef(initialChapter);
  const animRef = useRef({ rafId: 0, startTimer: 0 });
  const isMobileRef = useRef(isMobile);
  const cardCollapsedRef = useRef(cardCollapsed);
  const overviewModeRef = useRef(overviewMode);
  const reframeMountedRef = useRef(false);
  const selectStepRef = useRef(null);
  const trackFillRef = useRef(null);
  const trackThumbRef = useRef(null);
  const trackInputRef = useRef(null);
  const milestonesRef = useRef(null);
  const scrubPosRef = useRef(initialIdx);
  const scrubLayerRef = useRef(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [hoverInfo, setHoverInfo] = useState(null);

  isMobileRef.current = isMobile;
  cardCollapsedRef.current = cardCollapsed;
  overviewModeRef.current = overviewMode;

  const stops = useMemo(() => getChapterStops(chapterId), [chapterId]);
  const selectedAtlasStop = useMemo(
    () => (selectedAtlasId ? ATLAS_FORTS.find((f) => f.id === selectedAtlasId) || null : null),
    [selectedAtlasId]
  );

  const safeActiveIdx = Math.min(activeIdx, Math.max(0, stops.length - 1));
  const rawCampaignStop = stops[safeActiveIdx] || ALL_CAMPAIGNS[0];
  const rawActiveStop = selectedAtlasStop || rawCampaignStop;

  // Instant hand-authored translations for Core 5; cached Gemini translation for extended & atlas stops
  const prelocalizedStop = useMemo(
    () => getLocalizedStop(rawActiveStop, langCode),
    [rawActiveStop, langCode]
  );
  const needsDynamicTranslation = !rawActiveStop.translations?.[langCode] && langCode !== 'en';
  const translatablePayload = useMemo(() => {
    if (!needsDynamicTranslation || !rawActiveStop) return null;
    return {
      dateLabel: rawActiveStop.dateLabel || '',
      eraLabel: rawActiveStop.eraLabel || '',
      title: rawActiveStop.title || '',
      fortName: rawActiveStop.fortName || '',
      district: rawActiveStop.district || '',
      story: rawActiveStop.story || '',
      tacticalHighlight: rawActiveStop.tacticalHighlight || '',
      keyFigures: (rawActiveStop.keyFigures || []).slice(),
      narrationText: rawActiveStop.narrationText || '',
    };
  }, [needsDynamicTranslation, rawActiveStop]);

  const tr = useTranslatedContent(
    needsDynamicTranslation ? `campaign:${rawActiveStop.id}` : '',
    translatablePayload,
    langCode
  );

  const activeStop = useMemo(() => {
    if (!needsDynamicTranslation || !tr.translatedData || tr.showOriginal) return prelocalizedStop;
    return {
      ...prelocalizedStop,
      ...tr.translatedData,
    };
  }, [needsDynamicTranslation, prelocalizedStop, tr.translatedData, tr.showOriginal]);

  const transitionMeta = useMemo(() => {
    if (selectedAtlasStop) return null;
    const meta = getTransitionMeta(safeActiveIdx, stops);
    if (!meta || safeActiveIdx <= 0) return null;
    const prevLocalized = getLocalizedStop(stops[safeActiveIdx - 1], langCode);
    return {
      ...meta,
      fromName: prevLocalized.fortName.replace(' Fort', ''),
    };
  }, [selectedAtlasStop, safeActiveIdx, stops, langCode]);

  const maxStep = Math.max(1, stops.length - 1);
  const totalUniqueForts = ALL_CAMPAIGNS.length + ATLAS_FORTS.length;

  const updateTrackVisual = useCallback(
    (floatPos) => {
      const clamped = Math.max(0, Math.min(maxStep, floatPos));
      scrubPosRef.current = clamped;
      const pct = stops.length <= 1 ? 100 : (clamped / maxStep) * 100;
      if (trackFillRef.current) trackFillRef.current.style.width = `${pct}%`;
      if (trackThumbRef.current) trackThumbRef.current.style.left = `${pct}%`;
      if (trackInputRef.current && document.activeElement !== trackInputRef.current) {
        trackInputRef.current.value = String(clamped);
      }
    },
    [maxStep, stops.length]
  );

  const stopNarration = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const selectStep = useCallback(
    (nextIdx) => {
      const clamped = Math.max(0, Math.min(stops.length - 1, nextIdx));
      setSelectedAtlasId(null);
      setActiveIdx(clamped);
      setOverviewMode(false);
      setPlayCycleKey((k) => k + 1);
      stopNarration();
      const target = stops[clamped];
      if (target) {
        setSearchParams({ chapter: chapterId, stop: target.id }, { replace: true });
      }
    },
    [stops, chapterId, stopNarration, setSearchParams]
  );
  selectStepRef.current = selectStep;

  const handleSelectChapter = useCallback(
    (nextChapter) => {
      if (nextChapter === chapterId && !selectedAtlasId) return;
      setPlaying(false);
      stopNarration();
      setSelectedAtlasId(null);
      setOverviewMode(false);
      setChapterId(nextChapter);
      setActiveIdx(0);
      setPlayCycleKey((k) => k + 1);
      const nextStops = getChapterStops(nextChapter);
      if (nextStops[0]) {
        setSearchParams({ chapter: nextChapter, stop: nextStops[0].id }, { replace: true });
      }
    },
    [chapterId, selectedAtlasId, stopNarration, setSearchParams]
  );

  const handleSelectAtlasFort = useCallback(
    (atlasFort) => {
      setPlaying(false);
      stopNarration();
      setCardCollapsed(false);
      setOverviewMode(false);
      setSelectedAtlasId(atlasFort.id);
      const map = mapRef.current;
      if (map) {
        const pad = {
          padLeft: isMobileRef.current ? 44 : 445,
          padTop: isMobileRef.current ? 56 : 84,
          padRight: isMobileRef.current ? 44 : 116,
          padBottom: isMobileRef.current ? 44 : 184,
        };
        const center = computeOffsetCenter(map, atlasFort.coords, 9.2, pad);
        map.flyTo(center, 9.2, { animate: true, duration: 0.75 });
      }
    },
    [stopNarration]
  );

  const handleTogglePlay = useCallback(() => {
    setSelectedAtlasId(null);
    setOverviewMode(false);
    if (!playing && safeActiveIdx === stops.length - 1) {
      selectStep(0);
    }
    setPlayCycleKey((k) => k + 1);
    setPlaying((p) => !p);
  }, [playing, safeActiveIdx, stops.length, selectStep]);

  const handleToggleOverview = useCallback(() => {
    setPlaying(false);
    setOverviewMode((prev) => !prev);
  }, []);

  // Auto-scroll active milestone pill into center of scrollable dock
  useEffect(() => {
    const container = milestonesRef.current;
    if (!container || stops.length <= 6) return;
    const activeBtn = container.querySelector('.sm-milestone.active');
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }, [safeActiveIdx, chapterId, stops.length]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => () => stopNarration(), [stopNarration]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (showDirections) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        selectStep(safeActiveIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        selectStep(safeActiveIdx - 1);
      } else if (e.key === ' ' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleOverview();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeActiveIdx, showDirections, selectStep, handleTogglePlay, handleToggleOverview]);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        if (prev >= stops.length - 1) {
          setPlaying(false);
          return prev;
        }
        const next = prev + 1;
        setSelectedAtlasId(null);
        setPlayCycleKey((k) => k + 1);
        stopNarration();
        setSearchParams({ chapter: chapterId, stop: stops[next].id }, { replace: true });
        return next;
      });
    }, AUTO_PLAY_MS);
    return () => window.clearInterval(timer);
  }, [playing, stops, chapterId, stopNarration, setSearchParams]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      center: ALL_CAMPAIGNS[0].coords,
      zoom: 7.4,
      zoomSnap: 0,
      zoomDelta: 0.5,
      zoomControl: false,
      worldCopyJump: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      className: 'sm-map-tiles',
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    const atlasLayer = L.layerGroup().addTo(map);
    const overlay = L.layerGroup().addTo(map);
    mapRef.current = map;
    atlasLayerRef.current = atlasLayer;
    overlayRef.current = overlay;

    const refresh = () => map.invalidateSize();
    const rafId = window.requestAnimationFrame(refresh);
    const timerId = window.setTimeout(refresh, 200);

    let observer = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      observer = new ResizeObserver(refresh);
      observer.observe(mapContainerRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (observer) observer.disconnect();
      map.remove();
      mapRef.current = null;
      atlasLayerRef.current = null;
      overlayRef.current = null;
    };
  }, []);

  // Render secondary Atlas Layer (remaining undocumented-year forts so 88/88 forts are explorable)
  useEffect(() => {
    const atlasLayer = atlasLayerRef.current;
    if (!atlasLayer) return;
    atlasLayer.clearLayers();
    if (!showAtlas) return;

    ATLAS_FORTS.forEach((fortStop) => {
      const isSelected = fortStop.id === selectedAtlasId;
      L.marker(fortStop.coords, {
        icon: createAtlasIcon(isSelected),
        zIndexOffset: isSelected ? 900 : 20,
      })
        .bindTooltip(buildTooltipNode(fortStop, `${fortStop.district} · ${fortStop.type}`), {
          direction: 'top',
          offset: [0, -8],
          className: 'sm-tooltip',
        })
        .on('click', () => handleSelectAtlasFort(fortStop))
        .addTo(atlasLayer);
    });
  }, [showAtlas, selectedAtlasId, handleSelectAtlasFort]);

  // Draw curved Bezier campaign arcs with continuous camera-tracking dot travel.
  // Locked strictly to [activeIdx, chapterId] so URL sync never cancels active animation!
  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    if (!map || !overlay) return undefined;

    const activeStops = getChapterStops(chapterId);
    const idxClamped = Math.min(activeIdx, Math.max(0, activeStops.length - 1));
    const currentStop = activeStops[idxClamped];
    if (!currentStop) return undefined;

    const cancelActiveAnimation = () => {
      if (animRef.current.startTimer) window.clearTimeout(animRef.current.startTimer);
      if (animRef.current.rafId) window.cancelAnimationFrame(animRef.current.rafId);
      animRef.current = { rafId: 0, startTimer: 0 };
    };
    cancelActiveAnimation();
    overlay.clearLayers();
    setTransitLabel('');

    const chapterChanged = prevChapterRef.current !== chapterId;
    const prevIdx = chapterChanged ? idxClamped : prevIdxRef.current;
    prevChapterRef.current = chapterId;
    prevIdxRef.current = idxClamped;

    const isMoving = !chapterChanged && idxClamped !== prevIdx;
    const movingForward = idxClamped > prevIdx;
    const staticUntilIdx = isMoving && movingForward ? prevIdx : idxClamped;
    const showAllTags = activeStops.length <= 8;

    const getPadding = () => ({
      padLeft: isMobileRef.current ? 44 : cardCollapsedRef.current ? 60 : 445,
      padTop: isMobileRef.current ? 56 : 84,
      padRight: isMobileRef.current ? 44 : 116,
      padBottom: isMobileRef.current ? 44 : 188,
    });

    // 1. Faint dashed preview of the chapter's curved arcs
    for (let i = 0; i < activeStops.length - 1; i += 1) {
      const pts = buildCurvedArc(
        activeStops[i].coords,
        activeStops[i + 1].coords,
        CURVATURES[i % CURVATURES.length],
        activeStops.length > 15 ? 48 : ARC_SEGMENTS
      );
      L.polyline(pts, {
        color: '#64748b',
        weight: activeStops.length > 15 ? 1.4 : 2,
        opacity: activeStops.length > 15 ? 0.22 : 0.32,
        dashArray: '4 9',
        interactive: false,
      }).addTo(overlay);
    }

    // 2. Draw completed campaign segments
    for (let i = 0; i < staticUntilIdx; i += 1) {
      const pts = buildCurvedArc(
        activeStops[i].coords,
        activeStops[i + 1].coords,
        CURVATURES[i % CURVATURES.length],
        activeStops.length > 15 ? 48 : ARC_SEGMENTS
      );
      L.polyline(pts, {
        color: '#FFD27D',
        weight: 6.5,
        opacity: 0.14,
        lineCap: 'round',
        interactive: false,
      }).addTo(overlay);
      L.polyline(pts, {
        color: '#FF9933',
        weight: activeStops.length > 15 ? 2.4 : 3.2,
        opacity: 0.88,
        dashArray: '9 7',
        className: 'sm-route-flow',
        lineCap: 'round',
        interactive: false,
      }).addTo(overlay);
    }

    const markerMap = new Map();
    const renderPins = (highlightIdx) => {
      markerMap.forEach((m) => overlay.removeLayer(m));
      markerMap.clear();

      activeStops.forEach((stop, idx) => {
        const state = idx === highlightIdx ? 'active' : idx < highlightIdx ? 'visited' : 'upcoming';
        const marker = L.marker(stop.coords, {
          icon: createBeaconIcon(stop, state, showAllTags || state === 'active'),
          zIndexOffset: state === 'active' ? 1000 : state === 'visited' ? 400 : 100,
        }).on('click', () => {
          setPlaying(false);
          selectStepRef.current?.(idx);
        });

        if (state !== 'active') {
          marker.bindTooltip(buildTooltipNode(stop), {
            direction: 'top',
            offset: [0, -14],
            className: 'sm-tooltip',
          });
        }
        marker.addTo(overlay);
        markerMap.set(idx, marker);
      });
    };

    renderPins(isMoving ? prevIdx : idxClamped);

    const animateContinuousTravel = (
      points,
      { color, glowColor, durationMs, variant, tagText, followCamera = true, revealLine = true, startZoom, cruiseZoom, endZoom, onProgress, onDone }
    ) => {
      const glow = revealLine
        ? L.polyline([points[0]], {
            color: glowColor,
            weight: 10,
            opacity: 0.3,
            lineCap: 'round',
            interactive: false,
          }).addTo(overlay)
        : null;
      const line = revealLine
        ? L.polyline([points[0]], {
            color,
            weight: 4.2,
            opacity: 0.98,
            lineCap: 'round',
            interactive: false,
          }).addTo(overlay)
        : null;
      const traveler = L.marker(points[0], {
        icon: createTravelerIcon(variant, tagText),
        zIndexOffset: 1600,
        interactive: false,
      }).addTo(overlay);

      const startedAt = performance.now();
      const padding = getPadding();
      const zStart = startZoom ?? map.getZoom();
      const zCruise = cruiseZoom ?? Math.max(7.2, Math.min(8.2, zStart - 0.5));
      const zEnd = endZoom ?? 8.5;

      const tick = (now) => {
        const rawT = Math.min(1, (now - startedAt) / durationMs);
        const eased = easeInOutSine(rawT);
        const partial = sampleArcPoints(points, eased);
        const tip = partial[partial.length - 1];

        if (glow && line) {
          glow.setLatLngs(partial);
          line.setLatLngs(partial);
        }
        traveler.setLatLng(tip);
        if (onProgress) onProgress(eased);

        if (followCamera) {
          const zoomBlend =
            eased < 0.5
              ? zStart + (zCruise - zStart) * (eased * 2)
              : zCruise + (zEnd - zCruise) * ((eased - 0.5) * 2);
          const center = computeOffsetCenter(map, tip, zoomBlend, padding);
          map.setView(center, zoomBlend, { animate: false });
        }

        if (rawT < 1) {
          animRef.current.rafId = window.requestAnimationFrame(tick);
        } else {
          overlay.removeLayer(traveler);
          animRef.current.rafId = 0;
          if (onDone) onDone();
        }
      };
      animRef.current.rafId = window.requestAnimationFrame(tick);
    };

    const showEscapeArc = (animate) => {
      if (!currentStop.originContext) return;
      const escapePts = buildCurvedArc(
        currentStop.originContext.coords,
        currentStop.coords,
        -0.28,
        ARC_SEGMENTS
      );
      L.marker(currentStop.originContext.coords, { icon: createOriginIcon() })
        .bindTooltip(currentStop.originContext.label, {
          direction: 'top',
          offset: [0, -10],
          className: 'sm-tooltip',
        })
        .addTo(overlay);

      if (animate) {
        setTransitLabel('Panhala → Pavan Khind → Vishalgad');
        animateContinuousTravel(escapePts, {
          color: '#38bdf8',
          glowColor: '#38bdf8',
          durationMs: 2400,
          variant: 'cyan',
          tagText: '1660 Escape',
          followCamera: true,
          revealLine: true,
          startZoom: map.getZoom(),
          cruiseZoom: 8.8,
          endZoom: 9.1,
          onDone: () => setTransitLabel(''),
        });
      } else {
        L.polyline(escapePts, {
          color: '#38bdf8',
          weight: 8,
          opacity: 0.18,
          interactive: false,
        }).addTo(overlay);
        L.polyline(escapePts, {
          color: '#38bdf8',
          weight: 3.5,
          opacity: 0.95,
          dashArray: '7 7',
          className: 'sm-escape-flow',
          interactive: false,
        }).addTo(overlay);
      }
    };

    if (overviewModeRef.current && !isMoving) {
      const { padLeft, padTop, padRight, padBottom } = getPadding();
      const allPts = showAtlas
        ? [...activeStops.map((s) => s.coords), ...ATLAS_FORTS.map((f) => f.coords)]
        : activeStops.map((s) => s.coords);
      map.flyToBounds(L.latLngBounds(allPts), {
        paddingTopLeft: [padLeft, padTop],
        paddingBottomRight: [padRight, padBottom],
        maxZoom: 8,
        animate: true,
        duration: 0.9,
      });
      showEscapeArc(false);
    } else if (isMoving && movingForward) {
      const hopCount = idxClamped - prevIdx;
      if (hopCount > 4) {
        // Long jump across the 39-fort timeline: single graceful direct arc so the camera never stutters
        const fromStop = activeStops[prevIdx];
        const toShort = currentStop.fortName.replace(' Fort', '');
        setTransitLabel(`${fromStop.year} → ${currentStop.year} · ${toShort}`);
        const pts = buildCurvedArc(fromStop.coords, currentStop.coords, 0.2, ARC_SEGMENTS);
        animateContinuousTravel(pts, {
          color: '#FF9933',
          glowColor: '#FFD27D',
          durationMs: 2100,
          variant: 'saffron',
          tagText: `→ ${toShort} (${currentStop.year})`,
          followCamera: true,
          revealLine: false,
          startZoom: Math.min(8.4, Math.max(7.2, map.getZoom())),
          cruiseZoom: 7.35,
          endZoom: 8.6,
          onProgress: (eased) => updateTrackVisual(prevIdx + (idxClamped - prevIdx) * eased),
          onDone: () => {
            updateTrackVisual(idxClamped);
            renderPins(idxClamped);
            if (currentStop.originContext) showEscapeArc(true);
            else setTransitLabel('');
          },
        });
      } else {
        const perHopMs = hopCount === 1 ? 3000 : 1400;
        const runNextHop = (segIdx) => {
          if (segIdx >= idxClamped) {
            renderPins(idxClamped);
            if (currentStop.originContext) showEscapeArc(true);
            else setTransitLabel('');
            return;
          }

          const fromStop = activeStops[segIdx];
          const toStop = activeStops[segIdx + 1];
          const toShort = toStop.fortName.replace(' Fort', '');
          setTransitLabel(`${fromStop.year} → ${toStop.year} · ${toShort}`);

          const pts = buildCurvedArc(
            fromStop.coords,
            toStop.coords,
            CURVATURES[segIdx % CURVATURES.length],
            ARC_SEGMENTS
          );

          animateContinuousTravel(pts, {
            color: '#FF9933',
            glowColor: '#FFD27D',
            durationMs: perHopMs,
            variant: 'saffron',
            tagText: `→ ${toShort} (${toStop.year})`,
            followCamera: true,
            revealLine: true,
            startZoom: Math.min(8.6, Math.max(7.5, map.getZoom())),
            cruiseZoom: 7.8,
            endZoom: segIdx + 1 === idxClamped ? 8.6 : 8.1,
            onProgress: (eased) => updateTrackVisual(segIdx + eased),
            onDone: () => {
              updateTrackVisual(segIdx + 1);
              renderPins(segIdx + 1);
              runNextHop(segIdx + 1);
            },
          });
        };
        runNextHop(prevIdx);
      }
    } else if (isMoving && !movingForward) {
      const hopCount = prevIdx - idxClamped;
      const pts = [];
      if (hopCount > 4) {
        pts.push(...buildCurvedArc(activeStops[prevIdx].coords, currentStop.coords, -0.2, ARC_SEGMENTS));
      } else {
        for (let s = prevIdx; s > idxClamped; s -= 1) {
          const segPts = buildCurvedArc(
            activeStops[s - 1].coords,
            activeStops[s].coords,
            CURVATURES[(s - 1) % CURVATURES.length],
            ARC_SEGMENTS
          ).reverse();
          pts.push(...(pts.length ? segPts.slice(1) : segPts));
        }
      }
      const destShort = currentStop.fortName.replace(' Fort', '');
      setTransitLabel(`Returning to ${currentStop.year} · ${destShort}`);

      animateContinuousTravel(pts, {
        color: '#FF9933',
        glowColor: '#FFD27D',
        durationMs: Math.min(2400, 1200 * Math.min(hopCount, 2)),
        variant: 'saffron',
        tagText: `← ${destShort} (${currentStop.year})`,
        followCamera: true,
        revealLine: false,
        startZoom: Math.min(8.6, Math.max(7.4, map.getZoom())),
        cruiseZoom: 7.6,
        endZoom: 8.6,
        onProgress: (eased) => updateTrackVisual(prevIdx + (idxClamped - prevIdx) * eased),
        onDone: () => {
          updateTrackVisual(idxClamped);
          renderPins(idxClamped);
          if (currentStop.originContext) showEscapeArc(true);
          else setTransitLabel('');
        },
      });
    } else {
      updateTrackVisual(idxClamped);
      const padding = getPadding();
      const targetZoom = chapterChanged ? 8.1 : 8.5;
      const targetCenter = computeOffsetCenter(map, currentStop.coords, targetZoom, padding);
      map.setView(targetCenter, targetZoom, { animate: chapterChanged, duration: chapterChanged ? 0.65 : 0 });
      if (currentStop.originContext) {
        showEscapeArc(false);
      }
    }

    return cancelActiveAnimation;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, chapterId, updateTrackVisual]);

  useEffect(() => {
    if (!reframeMountedRef.current) {
      reframeMountedRef.current = true;
      return;
    }
    if (animRef.current.startTimer || animRef.current.rafId) return;
    const map = mapRef.current;
    if (!map) return;

    const padLeft = isMobile ? 44 : cardCollapsed ? 60 : 445;
    const padTop = isMobile ? 56 : 84;
    const padRight = isMobile ? 44 : 116;
    const padBottom = isMobile ? 44 : 188;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (overviewMode) {
      const allPts = showAtlas
        ? [...stops.map((s) => s.coords), ...ATLAS_FORTS.map((f) => f.coords)]
        : stops.map((s) => s.coords);
      map.flyToBounds(L.latLngBounds(allPts), {
        paddingTopLeft: [padLeft, padTop],
        paddingBottomRight: [padRight, padBottom],
        maxZoom: 8,
        animate: !reduceMotion,
        duration: reduceMotion ? 0 : 0.85,
      });
    } else {
      const focusPts = [activeStop.coords];
      if (activeStop.originContext) focusPts.push(activeStop.originContext.coords);
      map.flyToBounds(L.latLngBounds(focusPts).pad(activeStop.originContext ? 0.2 : 0.75), {
        paddingTopLeft: [padLeft, padTop],
        paddingBottomRight: [padRight, padBottom],
        maxZoom: activeStop.originContext ? 10 : 9,
        animate: !reduceMotion,
        duration: reduceMotion ? 0 : 0.75,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overviewMode, cardCollapsed, isMobile, showAtlas]);

  const handleToggleNarration = () => {
    if (speaking) {
      stopNarration();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error(t('swarajya.speechUnsupported'));
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(activeStop.narrationText);
      utterance.lang = langMeta.speechLang;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const exactVoice = voices.find((v) => v.lang?.toLowerCase() === langMeta.speechLang.toLowerCase());
      const prefixVoice = voices.find((v) => v.lang?.toLowerCase().startsWith(langCode));
      const chosenVoice = exactVoice || prefixVoice || null;
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      } else if (langCode !== 'en' && voices.length > 0) {
        toast(t('swarajya.speechMissingVoice', { lang: langMeta.label }));
      }
      utterance.rate = 0.96;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => {
        setSpeaking(false);
        toast.error(t('swarajya.speechFailed'));
      };
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeaking(false);
      toast.error(t('swarajya.speechFailed'));
    }
  };

  const handleShareStop = async () => {
    const shareUrl = selectedAtlasStop
      ? `${window.location.origin}${activeStop.routePath}`
      : `${window.location.origin}/swarajya-map?chapter=${encodeURIComponent(chapterId)}&stop=${encodeURIComponent(activeStop.id)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success(t('swarajya.shareCopied', { fort: activeStop.fortName, year: activeStop.year }));
      } else {
        toast.success(`${activeStop.year} · ${activeStop.fortName}`);
      }
    } catch {
      toast.error(t('swarajya.shareFailed'));
    }
  };

  const storyCard = (
    <aside
      className={`sm-card ${cardCollapsed ? 'collapsed' : ''}`}
      aria-label={t('swarajya.brand')}
    >
      <div className="sm-card-header">
        <div>
          <div className="sm-eyebrow">{t('swarajya.eyebrow')}</div>
          <h1 className="sm-card-brand">{t('swarajya.brand')}</h1>
        </div>
        <div className="sm-header-btns">
          <span className="sm-pilot-badge">{t('swarajya.totalFortsBadge', { count: totalUniqueForts })}</span>
          <button
            type="button"
            className="sm-icon-btn"
            onClick={handleShareStop}
            aria-label={t('swarajya.shareAria')}
            title={t('swarajya.shareTitle')}
          >
            <FaShareAlt size={12} />
          </button>
          <button
            type="button"
            data-collapse="true"
            className="sm-icon-btn"
            onClick={() => setCardCollapsed(true)}
            aria-label={t('swarajya.hidePanel')}
            title={t('swarajya.hidePanel')}
          >
            <FaChevronLeft size={12} />
          </button>
        </div>
      </div>

      {/* Chapter selector pills */}
      <div className="sm-chapters" role="tablist" aria-label={t('swarajya.chaptersAria')}>
        {CAMPAIGN_CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            role="tab"
            aria-selected={!selectedAtlasStop && chapterId === ch.id}
            className={`sm-chapter-pill ${!selectedAtlasStop && chapterId === ch.id ? 'active' : ''}`}
            onClick={() => handleSelectChapter(ch.id)}
            title={ch.yearSpan}
          >
            <span>{t(CHAPTER_LABEL_KEYS[ch.id])}</span>
            <span className="sm-chapter-count">{ch.count}</span>
          </button>
        ))}
      </div>

      <div className="sm-card-scroll">
        <div className="sm-hero">
          <img
            key={activeStop.id}
            src={activeStop.image}
            alt={activeStop.fortName}
            className="sm-hero-img"
          />
          <div className="sm-hero-scrim" />
          <span key={`wm-${activeStop.id}`} className="sm-watermark-year" aria-hidden="true">
            {selectedAtlasStop ? '' : activeStop.year}
          </span>
          <div className="sm-hero-overlay">
            <div>
              <div className={`sm-year-num ${selectedAtlasStop ? 'sm-year-atlas' : ''}`}>
                {selectedAtlasStop ? activeStop.fortName.replace(' Fort', '') : activeStop.year}
              </div>
              <div className="sm-date-text">{activeStop.dateLabel}</div>
            </div>
            <span className={`sm-type-pill ${selectedAtlasStop ? 'sm-type-atlas' : ''}`}>
              {selectedAtlasStop
                ? t('swarajya.atlasBadge')
                : t(`fortType.${activeStop.type}`, { defaultValue: activeStop.type })}
            </span>
          </div>
        </div>

        <div key={`body-${activeStop.id}-${langCode}`} className="sm-story-body">
          {selectedAtlasStop && (
            <button
              type="button"
              className="sm-back-campaign"
              onClick={() => {
                setSelectedAtlasId(null);
                const map = mapRef.current;
                if (map) {
                  const pad = {
                    padLeft: isMobileRef.current ? 44 : 445,
                    padTop: isMobileRef.current ? 56 : 84,
                    padRight: isMobileRef.current ? 44 : 116,
                    padBottom: isMobileRef.current ? 44 : 188,
                  };
                  const center = computeOffsetCenter(map, rawCampaignStop.coords, 8.5, pad);
                  map.flyTo(center, 8.5, { animate: true, duration: 0.65 });
                }
              }}
            >
              <FaChevronLeft size={10} /> {t('swarajya.backToCampaign')}
            </button>
          )}

          {needsDynamicTranslation && (
            <TranslationStatusBanner
              lang={tr.lang}
              loading={tr.loading}
              isTranslated={tr.isTranslated}
              fallback={tr.fallback}
              showOriginal={tr.showOriginal}
              onToggleOriginal={() => tr.setShowOriginal((prev) => !prev)}
              onRetry={tr.retry}
            />
          )}

          {transitionMeta && (
            <div className="sm-delta-chip sm-stagger sm-stagger-1">
              <FaCompass size={11} />
              <span>
                {t('swarajya.deltaText', {
                  years: `${transitionMeta.yearsElapsed} yr${transitionMeta.yearsElapsed === 1 ? '' : 's'}`,
                  km: transitionMeta.distanceKm,
                  direction: t(`dir.${transitionMeta.direction}`, { defaultValue: transitionMeta.direction }),
                  from: transitionMeta.fromName,
                })}
              </span>
            </div>
          )}

          <div className="sm-stagger sm-stagger-1">
            <div className="sm-era-label">{activeStop.eraLabel}</div>
            <h2 className="sm-story-title">{activeStop.title}</h2>
            <div className="sm-location">
              <FaMapMarkerAlt style={{ color: selectedAtlasStop ? '#34d399' : '#ff9933', flexShrink: 0 }} />
              <span>
                {activeStop.fortName} · {activeStop.district}, Maharashtra
              </span>
            </div>
          </div>

          <p className="sm-story-copy sm-stagger sm-stagger-2">{activeStop.story}</p>

          <div className="sm-tactic-card sm-stagger sm-stagger-3">
            <div className="sm-tactic-label">{t('swarajya.strategicSignificance')}</div>
            <p className="sm-tactic-copy">{activeStop.tacticalHighlight}</p>
          </div>

          <div className="sm-stagger sm-stagger-4">
            <div className="sm-figures-label">{t('swarajya.keyFigures')}</div>
            <div className="sm-figures">
              {activeStop.keyFigures.map((person) => (
                <span key={person} className="sm-figure-pill">
                  {person}
                </span>
              ))}
            </div>
          </div>

          <div className="sm-actions sm-stagger sm-stagger-5">
            <button
              type="button"
              onClick={handleToggleNarration}
              className={`sm-btn sm-btn-glass sm-btn-voice ${speaking ? 'speaking' : ''}`}
            >
              {speaking ? (
                <span className="sm-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <FaVolumeUp size={13} />
              )}
              <span>{speaking ? t('swarajya.stopAudio') : t('swarajya.listenStory')}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDirections(true)}
              className="sm-btn sm-btn-primary"
            >
              <FaDirections size={14} />
              <span>{t('swarajya.directions')}</span>
            </button>
            <Link to={activeStop.routePath} className="sm-btn sm-btn-glass">
              <FaExternalLinkAlt size={11} />
              <span>{t('swarajya.exploreFort')}</span>
            </Link>
            <Link
              to={`/bahirji?q=${encodeURIComponent(activeStop.bahirjiPrompt)}`}
              className="sm-btn sm-btn-bahirji"
            >
              <FaComments size={13} />
              <span>{t('swarajya.askBahirji')}</span>
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );

  const clearScrubPreview = useCallback(() => {
    const map = mapRef.current;
    if (map && scrubLayerRef.current) {
      map.removeLayer(scrubLayerRef.current);
      scrubLayerRef.current = null;
    }
  }, []);

  const renderScrubPreview = useCallback(
    (floatPos) => {
      const map = mapRef.current;
      if (!map || stops.length < 2) return;
      if (!scrubLayerRef.current) {
        scrubLayerRef.current = L.layerGroup().addTo(map);
      }
      const group = scrubLayerRef.current;
      group.clearLayers();

      const segIdx = Math.min(maxStep - 1, Math.floor(floatPos));
      const localT = floatPos >= maxStep ? 1 : Math.max(0, floatPos - segIdx);
      const fromStop = stops[segIdx];
      const toStop = stops[segIdx + 1];
      const pts = buildCurvedArc(
        fromStop.coords,
        toStop.coords,
        CURVATURES[segIdx % CURVATURES.length],
        ARC_SEGMENTS
      );
      const partial = sampleArcPoints(pts, localT);
      const tip = partial[partial.length - 1];
      const interpYear = Math.round(fromStop.year + (toStop.year - fromStop.year) * localT);

      L.polyline(partial, {
        color: '#FFD27D',
        weight: 9,
        opacity: 0.25,
        lineCap: 'round',
        interactive: false,
      }).addTo(group);
      L.polyline(partial, {
        color: '#FF9933',
        weight: 4,
        opacity: 0.96,
        lineCap: 'round',
        interactive: false,
      }).addTo(group);
      L.marker(tip, {
        icon: createTravelerIcon('saffron', `${interpYear}`),
        zIndexOffset: 1700,
        interactive: false,
      }).addTo(group);

      const pad = {
        padLeft: isMobileRef.current ? 44 : cardCollapsedRef.current ? 60 : 445,
        padTop: isMobileRef.current ? 56 : 84,
        padRight: isMobileRef.current ? 44 : 116,
        padBottom: isMobileRef.current ? 44 : 188,
      };
      const center = computeOffsetCenter(map, tip, 7.9, pad);
      map.setView(center, 7.9, { animate: false });
    },
    [maxStep, stops]
  );

  const handleScrubInput = (e) => {
    const val = Number(e.target.value);
    setPlaying(false);
    setSelectedAtlasId(null);
    setScrubbing(true);
    if (animRef.current.startTimer) window.clearTimeout(animRef.current.startTimer);
    if (animRef.current.rafId) window.cancelAnimationFrame(animRef.current.rafId);
    animRef.current = { rafId: 0, startTimer: 0 };
    updateTrackVisual(val);
    renderScrubPreview(val);
  };

  const handleScrubCommit = () => {
    if (!scrubbing) return;
    setScrubbing(false);
    clearScrubPreview();
    const targetIdx = Math.round(scrubPosRef.current);
    if (targetIdx === safeActiveIdx) {
      updateTrackVisual(targetIdx);
      const map = mapRef.current;
      if (map) {
        const pad = {
          padLeft: isMobileRef.current ? 44 : cardCollapsedRef.current ? 60 : 445,
          padTop: isMobileRef.current ? 56 : 84,
          padRight: isMobileRef.current ? 44 : 116,
          padBottom: isMobileRef.current ? 44 : 188,
        };
        const center = computeOffsetCenter(map, stops[targetIdx].coords, 8.5, pad);
        map.setView(center, 8.5, { animate: true, duration: 0.45 });
      }
    } else {
      selectStep(targetIdx);
    }
  };

  const handleTrackerMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * maxStep);
    const stop = stops[idx];
    if (stop) {
      setHoverInfo({ pct: ratio * 100, label: `${stop.year} · ${stop.fortName.replace(' Fort', '')}` });
    }
  };

  const isScrollableMilestones = stops.length > 6;

  const timelineDock = (
    <div className={`sm-dock-wrap ${cardCollapsed ? 'expanded' : ''}`}>
      <div className="sm-dock" role="region" aria-label="Swarajya campaign timeline">
        <div className="sm-dock-top">
          <div className="sm-dock-controls">
            <button
              type="button"
              className="sm-ctrl-btn sm-play-btn"
              onClick={handleTogglePlay}
              aria-label={playing ? 'Pause timeline playback' : 'Play timeline'}
            >
              {playing ? <FaPause size={11} /> : <FaPlay size={11} />}
              <span>{playing ? t('swarajya.pause') : t('swarajya.play')}</span>
              {playing && <span key={playCycleKey} className="sm-play-progress" aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="sm-ctrl-btn"
              onClick={() => {
                setPlaying(false);
                selectStep(safeActiveIdx - 1);
              }}
              disabled={safeActiveIdx === 0}
              aria-label={t('swarajya.prevStop')}
            >
              <FaChevronLeft size={12} />
            </button>
            <button
              type="button"
              className="sm-ctrl-btn"
              onClick={() => {
                setPlaying(false);
                selectStep(safeActiveIdx + 1);
              }}
              disabled={safeActiveIdx === stops.length - 1}
              aria-label={t('swarajya.nextStop')}
            >
              <FaChevronRight size={12} />
            </button>
          </div>

          <div className="sm-dock-meta">
            <span className="sm-kbd-hint" aria-hidden="true">
              <span className="sm-kbd">←</span>
              <span className="sm-kbd">→</span>
              <span>{t('swarajya.hintStep')}</span>
              <span className="sm-kbd">Space</span>
              <span>{t('swarajya.hintPlay')}</span>
              <span className="sm-kbd">F</span>
              <span>{t('swarajya.hintOverview')}</span>
            </span>
            <span className="sm-counter">
              {selectedAtlasStop
                ? t('swarajya.atlasBadge')
                : `${safeActiveIdx + 1}/${stops.length} · ${rawCampaignStop.year}`}
            </span>
          </div>
        </div>

        <div
          className={`sm-tracker ${scrubbing ? 'scrubbing' : ''}`}
          onMouseMove={handleTrackerMouseMove}
          onMouseLeave={() => setHoverInfo(null)}
        >
          {hoverInfo && !scrubbing && (
            <div className="sm-tracker-preview" style={{ left: `${hoverInfo.pct}%` }}>
              {hoverInfo.label}
            </div>
          )}
          <div className="sm-tracker-rail">
            <div
              ref={trackFillRef}
              className="sm-tracker-fill"
              style={{ width: `${(safeActiveIdx / maxStep) * 100}%` }}
            />
            {stops.length <= 20 && (
              <div className="sm-tracker-ticks" aria-hidden="true">
                {stops.map((stop, idx) => (
                  <span
                    key={stop.id}
                    className={`sm-tracker-tick ${idx <= safeActiveIdx ? 'passed' : ''}`}
                    style={{ left: `${(idx / maxStep) * 100}%` }}
                  />
                ))}
              </div>
            )}
            <div
              ref={trackThumbRef}
              className="sm-tracker-thumb"
              style={{ left: `${(safeActiveIdx / maxStep) * 100}%` }}
            />
          </div>
          <input
            ref={trackInputRef}
            type="range"
            min={0}
            max={maxStep}
            step={0.005}
            defaultValue={safeActiveIdx}
            onChange={handleScrubInput}
            onPointerUp={handleScrubCommit}
            onMouseUp={handleScrubCommit}
            onTouchEnd={handleScrubCommit}
            onKeyUp={handleScrubCommit}
            className="sm-scrubber-hit"
            aria-label="Scrub historical campaign timeline"
          />
        </div>

        <div
          ref={milestonesRef}
          className={`sm-milestones ${isScrollableMilestones ? 'sm-milestones-scroll' : ''}`}
          style={!isScrollableMilestones ? { gridTemplateColumns: `repeat(${stops.length}, 1fr)` } : undefined}
        >
          {stops.map((stop, idx) => {
            const loc = getLocalizedStop(stop, langCode);
            const isActive = !selectedAtlasStop && idx === safeActiveIdx;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  selectStep(idx);
                }}
                className={`sm-milestone ${isActive ? 'active' : !selectedAtlasStop && idx < safeActiveIdx ? 'reached' : ''}`}
                aria-current={isActive ? 'step' : undefined}
                title={`${loc.year} · ${loc.fortName}`}
              >
                {loc.year}
                <span className="sm-milestone-sub">{loc.fortName.replace(' Fort', '')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="sm-page">
      <Navbar />
      <main>
        <section className="sm-stage" aria-label="Interactive Swarajya campaign map">
          <div ref={mapContainerRef} className="sm-map-canvas" />
          <div className="sm-vignette" aria-hidden="true" />

          <div className="sm-map-chrome">
            {transitLabel && (
              <div className="sm-transit-pill" role="status" aria-live="polite">
                <span className="sm-transit-dot" aria-hidden="true" />
                <span>{transitLabel}</span>
              </div>
            )}
            <button
              type="button"
              className={`sm-chrome-chip ${showAtlas ? 'active' : ''}`}
              onClick={() => setShowAtlas((prev) => !prev)}
              aria-pressed={showAtlas}
              title={t('swarajya.atlasTooltipHint', { count: ATLAS_FORTS.length })}
            >
              <FaLayerGroup size={11} />
              <span>{t('swarajya.atlasChip', { count: ATLAS_FORTS.length })}</span>
            </button>
            <button
              type="button"
              className={`sm-chrome-chip ${overviewMode ? 'active' : ''}`}
              onClick={handleToggleOverview}
              aria-pressed={overviewMode}
            >
              <FaExpandArrowsAlt size={11} />
              <span>{overviewMode ? t('swarajya.focusStop') : t('swarajya.fullArc')}</span>
            </button>
            <div className="sm-legend" aria-hidden="true">
              <span className="sm-legend-item">
                <span className="sm-legend-line" /> {t('swarajya.legendArc')}
              </span>
              {showAtlas && (
                <span className="sm-legend-item">
                  <span className="sm-legend-dot-atlas" /> {t('swarajya.atlasBadge')}
                </span>
              )}
              {activeStop.originContext && (
                <span className="sm-legend-item">
                  <span className="sm-legend-line sm-legend-line-cyan" /> {t('swarajya.legendEscape')}
                </span>
              )}
            </div>
          </div>

          {!isMobile && cardCollapsed && (
            <button
              type="button"
              className="sm-reopen-btn"
              onClick={() => setCardCollapsed(false)}
            >
              <FaBookOpen size={13} style={{ color: '#ff9933' }} />
              <span>
                {t('swarajya.showStory', { year: activeStop.year, fort: activeStop.fortName.replace(' Fort', '') })}
              </span>
            </button>
          )}

          {!isMobile && storyCard}
          {!isMobile && timelineDock}
        </section>

        {isMobile && timelineDock}
        {isMobile && storyCard}
      </main>

      <DirectionsModal
        isOpen={showDirections}
        onClose={() => setShowDirections(false)}
        fort={activeStop.fort}
      />
    </div>
  );
};

export default SwarajyaMap;
