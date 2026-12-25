// Tenues — météo par jour (Open-Meteo, gratuit et sans clé). La ville est choisie dans l'app et
// reste dans les données privées (clé dress_city) : elle n'est jamais écrite dans le code.
(function (root) {
  'use strict';
  var KEY = 'dress_city', CACHE = 'dress_forecast', mem = null;
  function city() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function setCity(c) { localStorage.setItem(KEY, JSON.stringify(c)); mem = null; try { sessionStorage.removeItem(CACHE); } catch (e) {} }
  function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('météo ' + r.status); return r.json(); }); }
  function search(q) {
    return get('https://geocoding-api.open-meteo.com/v1/search?count=5&language=fr&name=' + encodeURIComponent(q)).then(function (d) {
      return (d.results || []).map(function (r) {
        // Coordonnées arrondies à ~1 km : largement assez pour la météo.
        return { name: r.name, area: [r.admin1, r.country].filter(Boolean).join(', '), lat: +r.latitude.toFixed(2), lon: +r.longitude.toFixed(2) };
      });
    });
  }
  function describe(code) {
    if (code >= 95) return 'Orage'; if (code >= 85 || (code >= 71 && code <= 77)) return 'Neige';
    if (code >= 80) return 'Averses'; if (code >= 61) return 'Pluie'; if (code >= 51) return 'Bruine';
    if (code >= 45) return 'Brouillard'; if (code === 3) return 'Couvert'; if (code === 2) return 'Nuageux'; return 'Soleil';
  }
  function parse(d) {
    var out = {}, x = d.daily;
    x.time.forEach(function (t, i) {
      if (x.temperature_2m_max[i] == null) return;
      var hi = x.apparent_temperature_max[i], lo = x.apparent_temperature_min[i], mm = x.precipitation_sum[i] || 0, p = x.precipitation_probability_max[i];
      out[t] = { max: Math.round(x.temperature_2m_max[i]), min: Math.round(x.temperature_2m_min[i]),
        feel: hi * 0.65 + lo * 0.35, // ressenti en journée : plus proche du maximum que de la nuit
        rain: mm >= 1 && (p == null || p >= 40), text: describe(x.weather_code[i]) };
    });
    return out;
  }
  // Rend { 'AAAA-MM-JJ': {max,min,feel,rain,text} } ; gardé une heure.
  function forecast() {
    var c = city(); if (!c) return Promise.resolve(null);
    if (!mem) { try { mem = JSON.parse(sessionStorage.getItem(CACHE)); } catch (e) {} }
    if (mem && Date.now() - mem.at < 3600000) return Promise.resolve(mem.days);
    return get('https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,precipitation_probability_max&timezone=auto&forecast_days=16')
      .then(function (d) { mem = { at: Date.now(), days: parse(d) }; try { sessionStorage.setItem(CACHE, JSON.stringify(mem)); } catch (e) {} return mem.days; });
  }
  root.DressWeather = { city: city, setCity: setCity, search: search, forecast: forecast, parse: parse };
})(typeof window !== 'undefined' ? window : globalThis);
