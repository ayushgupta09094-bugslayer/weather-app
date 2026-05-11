"use strict";

const APP_CONFIG = window.WEATHERLY_CONFIG || {};
const OPENWEATHER_API_KEY = APP_CONFIG.OPENWEATHER_API_KEY || "YOUR_OPENWEATHER_API_KEY";
const API_BASE = "https://api.openweathermap.org/data/2.5";
const ICON_BASE = "https://openweathermap.org/img/wn";
const DEFAULT_CITY = "Lucknow";
const STORAGE_KEYS = {
  unit: "weatherly_unit",
  savedCities: "weatherly_saved_cities",
  theme: "weatherly_theme"
};

const state = {
  unit: localStorage.getItem(STORAGE_KEYS.unit) || "metric",
  currentCity: DEFAULT_CITY,
  currentCoords: null,
  lastWeather: null,
  lastForecast: null,
  savedCities: loadSavedCities(),
  isLoading: false
};

const elements = {
  body: document.body,
  searchForm: document.getElementById("searchForm"),
  cityInput: document.getElementById("cityInput"),
  searchBtn: document.getElementById("searchBtn"),
  locationBtn: document.getElementById("locationBtn"),
  unitToggle: document.getElementById("unitToggle"),
  favoriteBtn: document.getElementById("favoriteBtn"),
  themeToggle: document.getElementById("themeToggle"),
  statusCard: document.getElementById("statusCard"),
  locationName: document.getElementById("locationName"),
  localTime: document.getElementById("localTime"),
  weatherIcon: document.getElementById("weatherIcon"),
  temperature: document.getElementById("temperature"),
  condition: document.getElementById("condition"),
  description: document.getElementById("description"),
  feelsLike: document.getElementById("feelsLike"),
  highLow: document.getElementById("highLow"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  visibility: document.getElementById("visibility"),
  pressure: document.getElementById("pressure"),
  sunrise: document.getElementById("sunrise"),
  sunset: document.getElementById("sunset"),
  hourlyForecast: document.getElementById("hourlyForecast"),
  dailyForecast: document.getElementById("dailyForecast"),
  savedCities: document.getElementById("savedCities"),
  scrollHourly: document.getElementById("scrollHourly")
};

window.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  applyStoredTheme();
  updateUnitButton();
  renderSavedCities();
  bindEvents();

  if (!hasValidApiKey()) {
    showStatus("Add your OpenWeather API key in src/js/config.js to enable live weather data.", "error");
    return;
  }

  loadWeatherByCity(DEFAULT_CITY, { silent: true });
}

function bindEvents() {
  elements.searchForm.addEventListener("submit", event => {
    event.preventDefault();
    const city = normalizeCity(elements.cityInput.value);
    if (!city) {
      showStatus("Please enter a city name first.", "error");
      return;
    }
    loadWeatherByCity(city);
  });

  elements.cityInput.addEventListener("input", () => {
    const value = elements.cityInput.value.trim();
    elements.searchBtn.disabled = value.length === 0;
  });

  elements.locationBtn.addEventListener("click", getUserLocation);

  elements.unitToggle.addEventListener("click", () => {
    state.unit = state.unit === "metric" ? "imperial" : "metric";
    localStorage.setItem(STORAGE_KEYS.unit, state.unit);
    updateUnitButton();

    if (state.currentCoords) {
      loadWeatherByCoords(state.currentCoords.lat, state.currentCoords.lon, { silent: true });
    } else {
      loadWeatherByCity(state.currentCity, { silent: true });
    }
  });

  elements.favoriteBtn.addEventListener("click", toggleFavoriteCity);

  elements.themeToggle.addEventListener("click", () => {
    const isLight = elements.body.classList.toggle("light-mode");
    localStorage.setItem(STORAGE_KEYS.theme, isLight ? "light" : "dark");
    elements.themeToggle.querySelector("span").textContent = isLight ? "☀" : "☾";
  });

  elements.scrollHourly.addEventListener("click", () => {
    elements.hourlyForecast.scrollBy({ left: 340, behavior: "smooth" });
  });
}

async function loadWeatherByCity(city, options = {}) {
  if (!hasValidApiKey()) {
    showStatus("Missing API key. Open src/js/config.js and add your OpenWeather API key.", "error");
    return;
  }

  try {
    setLoading(true, `Loading weather for ${city}...`, options.silent);
    const current = await fetchJson(`${API_BASE}/weather?q=${encodeURIComponent(city)}&appid=${OPENWEATHER_API_KEY}&units=${state.unit}`);
    state.currentCity = `${current.name}, ${current.sys.country}`;
    state.currentCoords = { lat: current.coord.lat, lon: current.coord.lon };
    const forecast = await fetchForecast(state.currentCoords.lat, state.currentCoords.lon);
    updateWeather(current, forecast);
    elements.cityInput.value = "";
    hideStatus();
  } catch (error) {
    handleError(error, city);
  } finally {
    setLoading(false);
  }
}

async function loadWeatherByCoords(lat, lon, options = {}) {
  if (!hasValidApiKey()) {
    showStatus("Missing API key. Open src/js/config.js and add your OpenWeather API key.", "error");
    return;
  }

  try {
    setLoading(true, "Loading weather for your location...", options.silent);
    const [current, forecast] = await Promise.all([
      fetchJson(`${API_BASE}/weather?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}&units=${state.unit}`),
      fetchForecast(lat, lon)
    ]);
    state.currentCity = `${current.name}, ${current.sys.country}`;
    state.currentCoords = { lat, lon };
    updateWeather(current, forecast);
    hideStatus();
  } catch (error) {
    handleError(error, "your location");
  } finally {
    setLoading(false);
  }
}

function fetchForecast(lat, lon) {
  return fetchJson(`${API_BASE}/forecast?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}&units=${state.unit}`);
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    const data = await response.json();

    if (!response.ok) {
      const message = data?.message || "Unable to fetch weather data.";
      throw new Error(message.charAt(0).toUpperCase() + message.slice(1));
    }

    return data;
  } finally {
    clearTimeout(timeoutId);
  }
}

function updateWeather(current, forecast) {
  state.lastWeather = current;
  state.lastForecast = forecast;

  const weather = current.weather?.[0] || {};
  const unitSymbol = getUnitSymbol();
  const windUnit = state.unit === "metric" ? "km/h" : "mph";
  const windValue = state.unit === "metric" ? current.wind.speed * 3.6 : current.wind.speed;
  const visibilityKm = current.visibility ? (current.visibility / 1000).toFixed(1) : "--";
  const todayRange = getTodayRange(forecast);

  elements.locationName.textContent = `${current.name}, ${current.sys.country}`;
  elements.localTime.textContent = formatDateTime(current.dt, current.timezone);
  elements.temperature.textContent = `${Math.round(current.main.temp)}${unitSymbol}`;
  elements.condition.textContent = weather.main || "Weather";
  elements.description.textContent = weather.description || "Live conditions";
  elements.feelsLike.textContent = `${Math.round(current.main.feels_like)}${unitSymbol}`;
  elements.highLow.textContent = todayRange
    ? `${Math.round(todayRange.max)}${unitSymbol} / ${Math.round(todayRange.min)}${unitSymbol}`
    : `${Math.round(current.main.temp_max)}${unitSymbol} / ${Math.round(current.main.temp_min)}${unitSymbol}`;
  elements.humidity.textContent = `${current.main.humidity}%`;
  elements.wind.textContent = `${Math.round(windValue)} ${windUnit}`;
  elements.visibility.textContent = `${visibilityKm} km`;
  elements.pressure.textContent = `${current.main.pressure} hPa`;
  elements.sunrise.textContent = formatTime(current.sys.sunrise, current.timezone);
  elements.sunset.textContent = formatTime(current.sys.sunset, current.timezone);
  elements.weatherIcon.src = `${ICON_BASE}/${weather.icon || "01d"}@4x.png`;
  elements.weatherIcon.alt = weather.description || "Weather icon";

  setWeatherBackground(weather.main);
  renderHourlyForecast(forecast);
  renderDailyForecast(forecast);
  updateFavoriteButton();
}

function renderHourlyForecast(forecast) {
  const unitSymbol = getUnitSymbol();
  elements.hourlyForecast.innerHTML = "";

  forecast.list.slice(0, 12).forEach(item => {
    const card = document.createElement("article");
    card.className = "hour-card";
    const weather = item.weather?.[0] || {};
    card.innerHTML = `
      <p>${formatHour(item.dt, forecast.city.timezone)}</p>
      <img src="${ICON_BASE}/${weather.icon || "01d"}@2x.png" alt="${weather.description || "Weather"}" loading="lazy">
      <strong>${Math.round(item.main.temp)}${unitSymbol}</strong>
      <span>${weather.description || "Forecast"}</span>
    `;
    elements.hourlyForecast.appendChild(card);
  });
}

function renderDailyForecast(forecast) {
  const unitSymbol = getUnitSymbol();
  const dailyData = groupForecastByDay(forecast);
  elements.dailyForecast.innerHTML = "";

  dailyData.slice(0, 5).forEach(day => {
    const row = document.createElement("div");
    row.className = "day-row";
    row.innerHTML = `
      <div>
        <strong>${day.label}</strong>
        <small>${day.description}</small>
      </div>
      <img src="${ICON_BASE}/${day.icon}@2x.png" alt="${day.description}" loading="lazy">
      <strong>${Math.round(day.max)}${unitSymbol} / ${Math.round(day.min)}${unitSymbol}</strong>
    `;
    elements.dailyForecast.appendChild(row);
  });
}

function groupForecastByDay(forecast) {
  const days = new Map();

  forecast.list.forEach(item => {
    const dateKey = getLocalDateKey(item.dt, forecast.city.timezone);
    const weather = item.weather?.[0] || {};

    if (!days.has(dateKey)) {
      days.set(dateKey, {
        dateKey,
        label: formatDay(item.dt, forecast.city.timezone),
        min: item.main.temp_min,
        max: item.main.temp_max,
        icon: weather.icon || "01d",
        description: weather.description || "Forecast",
        items: []
      });
    }

    const day = days.get(dateKey);
    day.min = Math.min(day.min, item.main.temp_min);
    day.max = Math.max(day.max, item.main.temp_max);
    day.items.push(item);

    const hour = new Date((item.dt + forecast.city.timezone) * 1000).getUTCHours();
    if (hour >= 11 && hour <= 14) {
      day.icon = weather.icon || day.icon;
      day.description = weather.description || day.description;
    }
  });

  return Array.from(days.values());
}

function getTodayRange(forecast) {
  const todayKey = getLocalDateKey(forecast.list[0].dt, forecast.city.timezone);
  const todayItems = forecast.list.filter(item => getLocalDateKey(item.dt, forecast.city.timezone) === todayKey);

  if (!todayItems.length) return null;

  return todayItems.reduce((range, item) => ({
    min: Math.min(range.min, item.main.temp_min),
    max: Math.max(range.max, item.main.temp_max)
  }), { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY });
}

function getUserLocation() {
  if (!navigator.geolocation) {
    showStatus("Geolocation is not supported in this browser. Showing Lucknow instead.", "error");
    loadWeatherByCity(DEFAULT_CITY, { silent: true });
    return;
  }

  setLoading(true, "Requesting your location...");
  navigator.geolocation.getCurrentPosition(
    position => {
      const { latitude, longitude } = position.coords;
      loadWeatherByCoords(latitude, longitude);
    },
    () => {
      setLoading(false);
      showStatus("Location permission was denied. You can still search any city manually.", "error");
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
  );
}

function toggleFavoriteCity() {
  if (!state.currentCity) return;

  const normalized = state.currentCity.toLowerCase();
  const exists = state.savedCities.some(city => city.toLowerCase() === normalized);

  if (exists) {
    state.savedCities = state.savedCities.filter(city => city.toLowerCase() !== normalized);
    showStatus(`${state.currentCity} removed from quick cities.`);
  } else {
    state.savedCities = [state.currentCity, ...state.savedCities].slice(0, 8);
    showStatus(`${state.currentCity} added to quick cities.`);
  }

  localStorage.setItem(STORAGE_KEYS.savedCities, JSON.stringify(state.savedCities));
  renderSavedCities();
  updateFavoriteButton();
}

function renderSavedCities() {
  elements.savedCities.innerHTML = "";

  if (!state.savedCities.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "Save a city to show shortcuts here.";
    elements.savedCities.appendChild(empty);
    return;
  }

  state.savedCities.forEach(city => {
    const chip = document.createElement("button");
    chip.className = "city-chip";
    chip.type = "button";
    chip.textContent = city;
    chip.addEventListener("click", () => loadWeatherByCity(city.split(",")[0]));
    elements.savedCities.appendChild(chip);
  });
}

function updateFavoriteButton() {
  const exists = state.savedCities.some(city => city.toLowerCase() === state.currentCity.toLowerCase());
  elements.favoriteBtn.textContent = exists ? "★ Saved" : "☆ Save city";
}

function setLoading(isLoading, message = "Loading weather...", silent = false) {
  state.isLoading = isLoading;
  elements.searchBtn.disabled = isLoading;
  elements.locationBtn.disabled = isLoading;
  elements.unitToggle.disabled = isLoading;
  elements.favoriteBtn.disabled = isLoading;

  document.querySelectorAll(".glass-card").forEach(card => {
    card.classList.toggle("loading-skeleton", isLoading);
  });

  if (isLoading && !silent) showStatus(message);
}

function showStatus(message, type = "info") {
  elements.statusCard.textContent = message;
  elements.statusCard.className = `status-card ${type === "error" ? "error" : ""}`.trim();
}

function hideStatus() {
  elements.statusCard.classList.add("hidden");
}

function handleError(error, target) {
  const message = error.name === "AbortError"
    ? "The request took too long. Please check your internet connection and try again."
    : error.message || "Something went wrong while loading the weather.";

  showStatus(`Could not load weather for ${target}. ${message}`, "error");
}

function setWeatherBackground(condition = "default") {
  const weatherClasses = [
    "clear", "clouds", "rain", "drizzle", "thunderstorm", "snow", "mist",
    "haze", "fog", "smoke", "dust", "sand", "ash", "squall", "tornado"
  ];
  elements.body.classList.remove(...weatherClasses);
  elements.body.classList.add(condition.toLowerCase());
}

function updateUnitButton() {
  elements.unitToggle.textContent = state.unit === "metric" ? "Show °F" : "Show °C";
}

function applyStoredTheme() {
  const theme = localStorage.getItem(STORAGE_KEYS.theme);
  if (theme === "light") {
    elements.body.classList.add("light-mode");
    elements.themeToggle.querySelector("span").textContent = "☀";
  }
}

function loadSavedCities() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.savedCities));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function hasValidApiKey() {
  return Boolean(OPENWEATHER_API_KEY && OPENWEATHER_API_KEY !== "YOUR_OPENWEATHER_API_KEY");
}

function normalizeCity(city) {
  return city.trim().replace(/\s+/g, " ");
}

function getUnitSymbol() {
  return state.unit === "metric" ? "°C" : "°F";
}

function formatDateTime(timestamp, timezoneOffset) {
  const date = new Date((timestamp + timezoneOffset) * 1000);
  return date.toLocaleString("en-IN", {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  });
}

function formatTime(timestamp, timezoneOffset) {
  const date = new Date((timestamp + timezoneOffset) * 1000);
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  });
}

function formatHour(timestamp, timezoneOffset) {
  const date = new Date((timestamp + timezoneOffset) * 1000);
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  });
}

function formatDay(timestamp, timezoneOffset) {
  const date = new Date((timestamp + timezoneOffset) * 1000);
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  });
}

function getLocalDateKey(timestamp, timezoneOffset) {
  const date = new Date((timestamp + timezoneOffset) * 1000);
  return date.toISOString().slice(0, 10);
}
