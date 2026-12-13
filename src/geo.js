// Distância e área para alertas por localização. Usa o GPS do celular (mesmo jeito do tempo).
import * as Location from 'expo-location';
import { withSystemDialog } from './systemDialog';

const R = 6371; // raio da Terra em km

// Distância em km entre dois pontos (fórmula de Haversine).
export function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// true se o ponto está dentro do raio da zona do alerta.
export function inZone(point, zone) {
  if (!point || !zone) return false;
  return distanceKm(point.lat, point.lon, zone.lat, zone.lon) <= zone.radiusKm;
}

// Posição atual do celular, ou null se não tiver permissão ou GPS.
export async function getDevicePoint() {
  try {
    const perm = await withSystemDialog(() => Location.requestForegroundPermissionsAsync());
    if (perm.status !== 'granted') return null;
    let pos = await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 });
    if (!pos) pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
    if (!pos) return null;
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  } catch (e) {
    return null;
  }
}

// Onde a pessoa está, sem pedir permissão (só se ela já deu): ponto e cidade, guardados por 30 min.
// Usado para mostrar os anúncios da cidade dela. Sem permissão, devolve null (vê os anúncios sem área).
let pontoCache = null;
export async function pontoSemPedir() {
  if (pontoCache && Date.now() - pontoCache.at < 30 * 60 * 1000) return pontoCache;
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm || perm.status !== 'granted') return null;
    const pos = await Location.getLastKnownPositionAsync({ maxAge: 60 * 60 * 1000 });
    if (!pos) return null;
    const p = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    const r = await Location.reverseGeocodeAsync({ latitude: p.lat, longitude: p.lon }).catch(() => null);
    const a = r && r[0];
    pontoCache = { ...p, cidade: (a && (a.city || a.subregion)) || '', at: Date.now() };
    return pontoCache;
  } catch (e) {
    return null;
  }
}
// Parâmetros de área para os anúncios (?lat=&lng=&cidade=), ou ''.
export async function areaQuery() {
  const p = await pontoSemPedir();
  return p ? `&lat=${p.lat}&lng=${p.lon}&cidade=${encodeURIComponent(p.cidade || '')}` : '';
}

// Endereço aproximado do ponto (rua, número, bairro, cidade) para o alerta de segurança.
export async function addressOf(p) {
  try {
    const r = await Location.reverseGeocodeAsync({ latitude: p.lat, longitude: p.lon });
    const a = r && r[0];
    if (!a) return null;
    return [[a.street, a.streetNumber].filter(Boolean).join(', '), a.district || a.subregion, [a.city, a.region].filter(Boolean).join(' - ')].filter(Boolean).join(' · ') || null;
  } catch (e) {
    return null;
  }
}

// Endereço digitado → ponto no mapa (para o destino da corrida). Procura perto de onde a pessoa está:
// se o endereço não tem cidade, o primeiro resultado longe demais (mais de 60 km) é descartado.
export async function pontoDoEndereco(texto, perto = null) {
  try {
    const r = await Location.geocodeAsync(String(texto || '').trim());
    const ok = (r || []).filter((x) => !perto || distanceKm(perto.lat, perto.lon, x.latitude, x.longitude) <= 60);
    return ok.length ? { lat: ok[0].latitude, lng: ok[0].longitude } : null;
  } catch (e) {
    return null;
  }
}
